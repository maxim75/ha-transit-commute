"""Constants for the Transit Commute integration."""

from datetime import timedelta

DOMAIN = "transit_commute"
PORTAL_URL = "https://opendata.transport.nsw.gov.au/"

SUBENTRY_JOURNEY = "journey"
SUBENTRY_STOP_BOARD = "stop_board"

# Polling and timing
WINDOW_LEAD = timedelta(minutes=15)
JOURNEY_INTERVAL = timedelta(seconds=60)
BOARD_INTERVAL = timedelta(seconds=60)
ALERTS_INTERVAL = timedelta(minutes=5)
CAPABILITY_INTERVAL = timedelta(hours=24)
BOARD_WATCH = timedelta(minutes=2)
USUAL_OPTION_TTL = timedelta(minutes=5)
STALE_AFTER = timedelta(minutes=5)

# Vehicle tracking and route outlines
VEHICLE_INTERVAL = timedelta(seconds=20)
TRACKING_HORIZON = timedelta(minutes=30)
DEPARTED_GRACE = timedelta(minutes=3)
ARRIVED_GRACE = timedelta(minutes=2)
BOARDED_MAX_OVERRUN = timedelta(minutes=45)
BOARDED_RADIUS_M = 150
BOARDED_UPDATES = 2
APPROACHING_STOPS = 2
TIMETABLE_INTERVAL = timedelta(days=7)
TIMETABLE_CHECK_INTERVAL = timedelta(hours=24)
TIMETABLE_SETUP_DELAY = timedelta(seconds=60)  # lets quick sub-entry edits (reloads) settle
TIMETABLE_RETRY_DELAYS = (timedelta(minutes=15), timedelta(minutes=30), timedelta(minutes=60))
DISK_HEADROOM = 2
SHAPE_MAX_POINTS = 200
ROUTE_MATCH_RADIUS_M = 300
ORIGIN_MATCH_M = 150
MAX_ROUTE_VEHICLES = 20
TIMETABLE_STORE_VERSION = 1
BUNDLE_PAUSE = timedelta(seconds=2)

# Journey options and thresholds
MAX_OPTIONS = 3
LATE_MINUTES = 3
DEFAULT_MIN_TRANSFER_MIN = 3
DEFAULT_WALK_MIN = 5

# Walking and location
WALK_DETOUR = 1.3
WALK_SPEED_M_PER_MIN = 80.0  # 4.8 km/h
GPS_ACCURACY_MAX_M = 100
LOCATION_WALK_MAX_M = 3000
NEARBY_RADIUS_M = 800

# Schedule defaults
DEFAULT_DAYS = ("mon", "tue", "wed", "thu", "fri")
DEFAULT_OUTBOUND_WINDOW = ("07:00:00", "09:30:00")
DEFAULT_RETURN_WINDOW = ("16:30:00", "19:00:00")

# Alert classification
LOW_PRIORITIES = frozenset({"veryLow", "low"})
FACILITY_PATTERN = r"\b(lifts?|escalators?|toilets?|parking|car ?park)\b"  # case-insensitive

ATTRIBUTION = "Data: Transport for NSW, CC BY 4.0"
