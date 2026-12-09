"""Runtime data for Transit Commute config entries."""

from __future__ import annotations

from dataclasses import dataclass

from homeassistant.config_entries import ConfigEntry

from .models import Capability
from .providers import Provider


@dataclass
class TransitCommuteData:
    """Objects shared by everything set up from one config entry."""

    provider: Provider
    capabilities: frozenset[Capability]


type TransitCommuteConfigEntry = ConfigEntry[TransitCommuteData]
