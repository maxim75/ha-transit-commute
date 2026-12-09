"""Stored route outlines and stop orders of the lines saved journeys use."""

from __future__ import annotations

import asyncio
import logging
import os
import shutil
import tempfile
from collections.abc import Callable, Iterable
from datetime import datetime, timedelta
from pathlib import Path
from typing import TYPE_CHECKING, Any

from homeassistant.core import CALLBACK_TYPE, HassJob, HomeAssistant, callback
from homeassistant.helpers import issue_registry as ir
from homeassistant.helpers.event import async_call_later
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util

from .const import (
    BUNDLE_PAUSE,
    DISK_HEADROOM,
    DOMAIN,
    TIMETABLE_INTERVAL,
    TIMETABLE_RETRY_DELAYS,
    TIMETABLE_STORE_VERSION,
)
from .journey_config import JourneyConfig
from .models import BundleVersion, Capability, LineRef, RouteOutline, StopPoint
from .providers import Provider, ProviderError, ProviderTooLargeError

if TYPE_CHECKING:
    from .runtime import TransitCommuteConfigEntry

_LOGGER = logging.getLogger(__name__)


def _free_bytes(path: str) -> int:
    """Return the free disk space at path."""
    return shutil.disk_usage(path).free


TMP_DIR = ".transit_commute_tmp"


def _tmp_prefix(entry_id: str) -> str:
    """Prefix of the entry's download dirs; per entry, so a sweep spares other entries."""
    return f"transit_commute_{entry_id}_"


def _storage_key(entry_id: str) -> str:
    return f"{DOMAIN}.{entry_id}.routes"


async def async_remove_store(hass: HomeAssistant, entry_id: str) -> None:
    """Delete the entry's timetable storage file."""
    await Store(hass, TIMETABLE_STORE_VERSION, _storage_key(entry_id)).async_remove()


def _outline_to_json(outline: RouteOutline, bundle: str) -> dict[str, Any]:
    return {
        "line_ids": sorted(outline.line_ids),
        "bundle": bundle,
        "shapes": {k: [list(p) for p in v] for k, v in outline.shapes.items()},
        "trip_shapes": dict(outline.trip_shapes),
        "shape_stops": {
            k: [[s.id, s.name, s.latitude, s.longitude] for s in v]
            for k, v in outline.shape_stops.items()
        },
    }


def _outline_from_json(route_id: str, data: dict[str, Any]) -> RouteOutline:
    line_ids = data["line_ids"]
    if not isinstance(line_ids, list) or not all(isinstance(x, str) for x in line_ids):
        raise ValueError("line_ids")
    if not isinstance(data["bundle"], str):
        raise ValueError("bundle")
    return RouteOutline(
        route_id=route_id,
        line_ids=frozenset(line_ids),
        shapes={k: tuple((p[0], p[1]) for p in v) for k, v in data["shapes"].items()},
        trip_shapes=dict(data["trip_shapes"]),
        shape_stops={
            k: tuple(StopPoint(s[0], s[1], s[2], s[3]) for s in v)
            for k, v in data["shape_stops"].items()
        },
    )


def _valid_bundle(record: Any) -> bool:
    """Whether a stored bundle record has its lines and an aware fetch time."""
    if not isinstance(record, dict):
        return False
    lines, fetched = record.get("lines"), record.get("fetched")
    if not isinstance(lines, list) or not all(isinstance(x, str) for x in lines):
        return False
    if not isinstance(fetched, str):
        return False
    try:
        parsed = dt_util.parse_datetime(fetched)
    except ValueError:
        return False
    return parsed is not None and parsed.tzinfo is not None


class TimetableStore:
    """Downloads timetable bundles when due and keeps the saved lines' outlines."""

    def __init__(
        self,
        hass: HomeAssistant,
        entry: TransitCommuteConfigEntry,
        provider: Provider,
        configs: Callable[[], Iterable[JourneyConfig]],
        capabilities: Callable[[], frozenset[Capability]],
    ) -> None:
        """Set up an empty store."""
        self._hass = hass
        self._entry_id = entry.entry_id
        self._provider = provider
        self._configs = configs
        self._capabilities = capabilities
        self._store: Store[dict[str, Any]] = Store(
            hass, TIMETABLE_STORE_VERSION, _storage_key(entry.entry_id)
        )
        self._bundles: dict[str, dict[str, Any]] = {}
        self._routes: dict[str, dict[str, Any]] = {}
        self._outlines: dict[str, RouteOutline] = {}
        self._lock = asyncio.Lock()

    async def async_load(self) -> None:
        """Load the stored bundles and routes."""
        data = await self._store.async_load()
        try:
            bundles = dict(data["bundles"]) if data else {}
            routes = dict(data["routes"]) if data else {}
            outlines = {rid: _outline_from_json(rid, r) for rid, r in routes.items()}
        except KeyError, TypeError, IndexError, ValueError:
            _LOGGER.warning("Ignoring malformed stored timetable data")
            bundles, routes, outlines = {}, {}, {}
        for bundle in [b for b, record in bundles.items() if not _valid_bundle(record)]:
            # Dropping the record makes the bundle due again.
            _LOGGER.warning("Ignoring invalid stored timetable bundle %s", bundle)
            del bundles[bundle]
        self._bundles, self._routes, self._outlines = bundles, routes, outlines

    async def _async_save(self) -> None:
        await self._store.async_save({"bundles": self._bundles, "routes": self._routes})

    async def async_remove(self) -> None:
        """Delete the storage file."""
        await async_remove_store(self._hass, self._entry_id)

    async def async_sweep_temp(self) -> None:
        """Remove download dirs this entry left behind (a crash or a reload mid-download)."""
        parent = Path(self._hass.config.path(TMP_DIR))
        prefix = _tmp_prefix(self._entry_id)

        def sweep() -> None:
            if not parent.is_dir():
                return
            for path in parent.glob(f"{prefix}*"):
                if path.is_dir():
                    shutil.rmtree(path, ignore_errors=True)

        await self._hass.async_add_executor_job(sweep)

    def _wanted(self) -> dict[str, set[LineRef]]:
        """Return the wanted refs grouped by bundle."""
        wanted: dict[str, set[LineRef]] = {}
        for config in self._configs():
            for ref in config.wanted_refs():
                if (bundle := self._provider.schedule_bundle(ref)) is not None:
                    wanted.setdefault(bundle, set()).add(ref)
        return wanted

    def due_bundles(self, now: datetime) -> dict[str, frozenset[LineRef]]:
        """Return the bundles to download now, with their wanted refs."""
        due: dict[str, frozenset[LineRef]] = {}
        for bundle, refs in self._wanted().items():
            if self._is_due(bundle, refs, now):
                due[bundle] = frozenset(refs)
        return due

    def _is_due(self, bundle: str, refs: set[LineRef], now: datetime) -> bool:
        record = self._bundles.get(bundle)
        if record is None:
            return True
        if not {ref.line_id for ref in refs} <= set(record["lines"]):
            return True
        return now - dt_util.parse_datetime(record["fetched"]) >= TIMETABLE_INTERVAL  # type: ignore[operator]

    async def async_refresh(self, *, force: bool = False) -> bool:
        """Download the due bundles (every wanted one when forced).

        Return whether a bundle failed in a way worth retrying soon: a
        provider error other than too large (rate limits included).
        """
        if Capability.ROUTE_SHAPES not in self._capabilities():
            return False
        retry = False
        async with self._lock:
            now = dt_util.utcnow()
            wanted = self._wanted()
            todo = {b: r for b, r in wanted.items() if force or self._is_due(b, r, now)}
            too_large = False
            succeeded = False
            changed = False
            for index, (bundle, refs) in enumerate(todo.items()):
                if index:
                    await asyncio.sleep(BUNDLE_PAUSE.total_seconds())
                try:
                    changed |= await self._async_download(bundle, refs, force=force, now=now)
                    succeeded = True
                except ProviderTooLargeError:
                    too_large = True
                    _LOGGER.warning("Timetable bundle %s is too large for the free disk", bundle)
                    ir.async_create_issue(
                        self._hass,
                        DOMAIN,
                        f"timetable_disk_space_{self._entry_id}",
                        is_fixable=False,
                        severity=ir.IssueSeverity.WARNING,
                        translation_key="timetable_disk_space",
                        translation_placeholders={"bundle": bundle},
                    )
                except ProviderError as err:
                    retry = True
                    _LOGGER.warning("Could not refresh timetable bundle %s: %s", bundle, err)
                except OSError as err:
                    _LOGGER.warning("Could not refresh timetable bundle %s: %s", bundle, err)
            if succeeded and not too_large:
                ir.async_delete_issue(self._hass, DOMAIN, f"timetable_disk_space_{self._entry_id}")
            changed |= self._prune()
            if changed:
                await self._async_save()
        return retry

    async def _async_download(
        self, bundle: str, refs: set[LineRef], *, force: bool, now: datetime
    ) -> bool:
        """Download one bundle and store its outlines; return whether anything changed."""
        line_ids = sorted({ref.line_id for ref in refs})
        record = self._bundles.get(bundle)
        new_lines = record is None or not set(line_ids) <= set(record["lines"])
        version = (
            None
            if force or new_lines or record is None
            else BundleVersion(record.get("etag"), record.get("last_modified"))
        )

        parent = self._hass.config.path(TMP_DIR)
        prefix = _tmp_prefix(self._entry_id)

        def make_tmpdir() -> tuple[str, int]:
            # Under the config dir: /tmp may be a small RAM disk, and the
            # free space that matters is where the bundle is written.
            os.makedirs(parent, exist_ok=True)
            path = tempfile.mkdtemp(prefix=prefix, dir=parent)
            try:
                return path, _free_bytes(path) // DISK_HEADROOM
            except BaseException:
                shutil.rmtree(path, ignore_errors=True)
                raise

        tmpdir, max_bytes = await self._hass.async_add_executor_job(make_tmpdir)
        try:
            dest = Path(tmpdir) / "bundle.zip"
            fetched = await self._provider.async_fetch_bundle(
                bundle, dest, version=version, max_bytes=max_bytes
            )
            if fetched is None:
                if record is None:
                    return False
                record["fetched"] = now.isoformat()
                return True
            outlines = await self._provider.async_read_outlines(dest, sorted(refs, key=str))
        finally:
            await self._hass.async_add_executor_job(
                lambda: shutil.rmtree(tmpdir, ignore_errors=True)
            )
        for rid in [r for r, d in self._routes.items() if d["bundle"] == bundle]:
            if self._outlines[rid].line_ids & set(line_ids):
                del self._routes[rid]
                del self._outlines[rid]
        for outline in outlines:
            self._routes[outline.route_id] = _outline_to_json(outline, bundle)
            self._outlines[outline.route_id] = outline
        self._bundles[bundle] = {
            "etag": fetched.etag,
            "last_modified": fetched.last_modified,
            "fetched": now.isoformat(),
            "lines": line_ids,
        }
        return True

    def _prune(self) -> bool:
        """Drop unwanted routes and bundle records; return whether any went."""
        wanted = self._wanted()
        line_ids = {ref.line_id for refs in wanted.values() for ref in refs}
        stale_routes = [r for r, o in self._outlines.items() if not o.line_ids & line_ids]
        stale_bundles = [b for b in self._bundles if b not in wanted]
        for rid in stale_routes:
            del self._routes[rid]
            del self._outlines[rid]
        for bundle in stale_bundles:
            del self._bundles[bundle]
        trimmed = False
        for bundle, record in self._bundles.items():
            keep = {ref.line_id for ref in wanted[bundle]}
            lines = [line for line in record["lines"] if line in keep]
            if lines != record["lines"]:
                record["lines"] = lines
                trimmed = True
        return bool(stale_routes or stale_bundles or trimmed)

    async def async_prune(self) -> None:
        """Drop routes and bundles no journey wants any more."""
        async with self._lock:
            if self._prune():
                await self._async_save()

    def outlines_for(self, line_id: str) -> list[RouteOutline]:
        """Return the stored outlines of a line."""
        return [o for o in self._outlines.values() if line_id in o.line_ids]

    def outline_for_trip(self, trip_id: str) -> tuple[RouteOutline, str] | None:
        """Return the outline and shape id of a trip, if known."""
        for outline in self._outlines.values():
            if (shape_id := outline.trip_shapes.get(trip_id)) is not None:
                return outline, shape_id
        return None


class TimetableRefresher:
    """Runs the store's due check: debounced, retried after failures, one forced run at a time."""

    def __init__(
        self, hass: HomeAssistant, entry: TransitCommuteConfigEntry, store: TimetableStore
    ) -> None:
        """Set up; any pending check is cancelled when the entry unloads."""
        self._hass = hass
        self._entry = entry
        self._store = store
        self._retries = 0
        self._forced = False
        self._cancel: CALLBACK_TYPE | None = None
        self._job = HassJob(
            self._async_timer_fired, "transit_commute timetable check", cancel_on_shutdown=True
        )
        entry.async_on_unload(self._cancel_pending)

    @callback
    def _cancel_pending(self) -> None:
        if self._cancel is not None:
            self._cancel()
            self._cancel = None

    @callback
    def schedule_check(self, delay: timedelta) -> None:
        """Run the due check after `delay`, replacing any check already pending."""
        self._cancel_pending()
        self._cancel = async_call_later(self._hass, delay, self._job)

    @callback
    def _async_timer_fired(self, _now: datetime) -> None:
        self._cancel = None
        self.check_due()

    @callback
    def check_due(self) -> None:
        """Download in the background if a bundle is due."""
        if self._store.due_bundles(dt_util.utcnow()):
            self._entry.async_create_background_task(
                self._hass, self._async_run(force=False), "transit_commute timetables"
            )

    @callback
    def request_forced(self) -> bool:
        """Start a forced refresh in the background unless one is queued or running."""
        if self._forced:
            return False
        self._forced = True
        self._entry.async_create_background_task(
            self._hass, self._async_forced(), "transit_commute timetables"
        )
        return True

    async def _async_forced(self) -> None:
        try:
            await self._async_run(force=True)
        finally:
            self._forced = False

    async def _async_run(self, *, force: bool) -> None:
        if not await self._store.async_refresh(force=force):
            self._retries = 0
            return
        if self._retries < len(TIMETABLE_RETRY_DELAYS):
            delay = TIMETABLE_RETRY_DELAYS[self._retries]
            self._retries += 1
            _LOGGER.debug("Retrying the timetable download in %s", delay)
            self.schedule_check(delay)
        # Otherwise the daily check tries again.
