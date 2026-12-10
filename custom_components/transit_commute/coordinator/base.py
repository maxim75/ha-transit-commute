"""Base coordinator: maps provider errors and backs off when rate limited."""

from __future__ import annotations

import logging
from datetime import datetime, timedelta

from homeassistant.core import HomeAssistant
from homeassistant.exceptions import ConfigEntryAuthFailed
from homeassistant.helpers.update_coordinator import DataUpdateCoordinator, UpdateFailed
from homeassistant.util import dt as dt_util

from ..const import STALE_AFTER
from ..providers import Provider, ProviderAuthError, ProviderError, ProviderRateLimitError
from ..runtime import TransitCommuteConfigEntry

_LOGGER = logging.getLogger(__package__)

RATE_LIMIT_DEFAULT = timedelta(seconds=60)


class ProviderCoordinator[DataT](DataUpdateCoordinator[DataT]):
    """Maps provider errors and backs off when rate limited."""

    def __init__(
        self,
        hass: HomeAssistant,
        entry: TransitCommuteConfigEntry,
        provider: Provider,
        *,
        name: str,
        interval: timedelta,
    ) -> None:
        super().__init__(hass, _LOGGER, config_entry=entry, name=name, update_interval=interval)
        self.provider = provider
        self._interval = interval
        self._last_success: datetime | None = None
        self._backoff_until: datetime | None = None

    @property
    def last_success(self) -> datetime | None:
        """When the last update succeeded."""
        return self._last_success

    def backing_off(self) -> bool:
        """Whether the provider asked us to wait, and that wait has not ended."""
        return self._backoff_until is not None and dt_util.utcnow() < self._backoff_until

    def _recently_succeeded(self) -> bool:
        """Whether the last success is within STALE_AFTER."""
        return (
            self._last_success is not None and dt_util.utcnow() - self._last_success <= STALE_AFTER
        )

    async def _async_fetch(self) -> DataT:
        """Return fresh data; provider errors propagate."""
        raise NotImplementedError

    def _stale_data(self) -> DataT | None:
        """Data to keep returning after a transient failure, if any."""
        return None

    def _stale_or_fail(self, failure: UpdateFailed, err: ProviderError) -> DataT:
        """Return the stale data if allowed, else raise the failure."""
        if (stale := self._stale_data()) is not None:
            _LOGGER.debug("%s: keeping the last data after error: %s", self.name, err)
            return stale
        raise failure from err

    async def _async_update_data(self) -> DataT:
        try:
            data = await self._async_fetch()
        except ProviderAuthError as err:
            raise ConfigEntryAuthFailed(str(err)) from err
        except ProviderRateLimitError as err:
            retry = timedelta(seconds=err.retry_after) if err.retry_after else RATE_LIMIT_DEFAULT
            self.update_interval = max(retry, self._interval)
            self._backoff_until = dt_util.utcnow() + retry
            return self._stale_or_fail(UpdateFailed(f"Rate limited: {err}"), err)
        except ProviderError as err:
            return self._stale_or_fail(UpdateFailed(str(err)), err)
        self._last_success = dt_util.utcnow()
        self._backoff_until = None
        self.update_interval = self._interval
        return data
