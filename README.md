# Transit Commute

A Home Assistant integration that watches your commute on Transport for NSW (TfNSW) and tells you when to leave. It plans live trips with the TfNSW Trip Planner, works out a leave-by time from your walk to the stop, and raises disruption, delay and connection-risk signals. Polling only runs inside your commute windows, so it stays within the free API quota.

## Installation (HACS custom repository)

1. In HACS, open the three-dot menu, then **Custom repositories**.
2. Add this repository's URL with the category **Integration**.
3. Install **Transit Commute**, then restart Home Assistant.
4. Go to **Settings > Devices & services > Add integration** and choose **Transit Commute**.

Requires Home Assistant 2026.10.0 or newer.

## Getting a Transport for NSW API key

1. Register at the [Open Data Hub](https://opendata.transport.nsw.gov.au/) and create an application.
2. Add these products to the application and copy its API key into the integration:

| Product | What it enables |
|---|---|
| Trip Planner APIs | Required. Journeys, leave-by times, delays, stop boards, alerts. |
| Public Transport - Realtime Vehicle Positions | Live vehicle tracking, stops away and the live map. |
| Public Transport - Timetables - For Realtime | Route outlines on the map. |

Missing optional products never fail setup. The integration shows a repair notice, disables only the feature that needs them, and re-checks once a day.

## Adding a journey, a return trip and a stop board

On the integration's page, use **Add journey** or **Add stop board**.

- **Journey**: choose the origin and the destination. Type part of a name (for example `Town H`) or search near a home zone; results cover train, metro, light rail, ferry and bus stops, each labelled with the transport that serves it (`Town Hall Station, Sydney · Train, Metro, Bus`). Not the one you want? Change the name on the results page and submit to search again. The integration plans one trip and offers the lines it found; untick any you do not use. Then set the walk time, active days and window (for example 07:00 to 09:30), an optional owner (a person entity, used to estimate your walk) and an optional start zone. Windows must end after they start.
- **Return trip**: tick "add return trip" while adding a journey. It creates the reverse journey with its own name, walk time and window, linked to the first one.
- **Stop board**: pick a stop and optionally filter by line. A board polls only while a dashboard card is showing it, or while an active journey starts at that stop.

To change a journey's details or lines, use **Reconfigure** on the journey (or stop board) under the integration's entry. Leaving every line ticked means no line filter, so lines added later count too. A return trip starts with all lines; narrow it with **Reconfigure**. To change a journey's stops, delete it and add a new one.

## Entities

One device per journey and per stop board. Lists (options, legs, departures) are served to the dashboard card through a websocket command, not state attributes.

Per journey:

| Entity | Type | Notes |
|---|---|---|
| `sensor.<j>_leave_by` | timestamp | First catchable departure minus walk time |
| `sensor.<j>_next_departure` | timestamp | First transit leg departure, live if available |
| `sensor.<j>_arrival` | timestamp | At the destination |
| `sensor.<j>_delay` | duration (min) | Arrival delay against the timetable |
| `sensor.<j>_status` | enum | `on_time`, `late`, `cancelled`, `disrupted`, `scheduled_only`, `no_service`, `inactive` |
| `sensor.<j>_stops_away` | int | Stops the tracked vehicle is before the origin |
| `binary_sensor.<j>_disruption` | problem | An alert touches this journey's stops or lines |
| `binary_sensor.<j>_connection_risk` | problem | Interchange gap below the minimum transfer time |
| `event.<j>_update` | event | `delayed`, `cancelled`, `connection_at_risk`, `disruption_started`, `disruption_ended` (plus `vehicle_approaching` and `boarded`) |
| `device_tracker.<j>_vehicle` | GPS | The tracked vehicle |
| `switch.<j>_mute_alerts` | switch | Mutes disruption events until midnight |

Per stop board: `sensor.<s>_next_departure` (timestamp of the next departure).

## Live tracking

While a journey is active, the integration follows the vehicle of its next departure from up to 30 minutes before it leaves. It fires `vehicle_approaching` once the vehicle is two stops away or closer, and `boarded` once your phone's GPS has been within 150 m of the vehicle for two readings after departure. It uses only GPS fixes taken after the departure time.

- **Before boarding:** if you don't board, tracking moves to the next departure a few minutes after this one leaves.
- **After boarding:** tracking ends when the vehicle has reached your destination and moved on, or has left the live feed, plus two minutes. A late vehicle stays tracked until then. If the vehicle never passes within 300 m of the destination, tracking ends 45 minutes after the planned arrival.
- **After the ride:** the journey tracks no other vehicle until its window ends, so the next departure from your origin is not announced after you have boarded.
- **Stops away** comes from the route outline. If you board at the route's first stop, it stays unknown before departure, because the vehicle is not yet on the route.
- **Reloads:** reloading the integration, or editing a journey or stop board (which reloads it), during a ride forgets the boarded state, so `boarded` may be announced again.
- **Journeys from an earlier version:** journeys created before route outlines and live tracking were added don't know their lines' timetable routes. Open **Reconfigure** on each such journey once and save it to get route outlines and stops away.

## Plan a trip from scripts and voice

The `transit_commute.plan_trip` action returns trip options (it only responds with data, it changes nothing).

```yaml
action: transit_commute.plan_trip
data:
  origin: Central          # a stop name, or a numeric stop ID
  destination: "202210"
  datetime: "2026-12-09 08:00:00"   # optional, local time if no offset
  arrive_by: false                  # optional
response_variable: trip
```

A numeric `origin` or `destination` is used as a stop ID as-is, without a lookup, so its name in the response is the ID itself.

## Route outlines

To draw the route and count stops on the map, the integration keeps the outline of every line your saved journeys use. It downloads the public timetable bundle for the line's mode (bus, train, ferry and so on) from Transport for NSW and stores only those lines' shapes and stop order, simplified.

- **When:** about a minute after Home Assistant starts or a journey with new lines is saved, and then weekly. Each weekly check is conditional, so an unchanged bundle is not downloaded again. The check runs in the background once a day and only downloads when a bundle is due. If Transport for NSW refuses or rate-limits a download, it is tried again after 15, 30 and 60 minutes, then at the next daily check.
- **Size:** the bus bundle is large and can take several minutes on a Raspberry Pi. Journey updates keep running meanwhile.
- **Disk:** a bundle is downloaded only if it would leave at least its own size free. If there is not enough free disk, a repair issue ("Not enough disk space for timetable") appears and clears after the next successful refresh. The outlines already stored are kept.
- **On demand:** call `transit_commute.refresh_timetables` (no fields) to download the bundles again now. It returns at once and runs in the background. Calling it again while that download is running does nothing.
- **Temporary files:** a bundle is downloaded to `.transit_commute_tmp` in your configuration folder and deleted once its outlines are read. Anything left there after a crash is removed at the next start.

```yaml
action: transit_commute.refresh_timetables
```

The `transit_commute/details` websocket command returns the outline as `geometry` and the live vehicle as `tracking`. Without a downloaded outline the card gets a straight line between the stops, marked `approximate`.

Without the `route_shapes` product on your key, nothing is downloaded.

## Dashboard card

The integration serves its own Lovelace card and registers it automatically. You do not add a resource entry. If you added a Lovelace resource for this card by hand (for example `/transit_commute/transit-commute-card.js` under **Settings > Dashboards > Resources**), remove it, so the card is not loaded twice. HACS users may need a browser refresh (hard reload) after updating so the new card file loads.

To add it: **Edit dashboard > Add card**, search for **Transit Commute**, then pick a layout and a journey in the editor. No YAML is needed. The editor lists your journeys and stop boards by name. Choosing a journey also selects its paired return trip, which you can change or clear; with two journeys the card shows whichever suits the time of day.

Layouts:

- **Leave by**: the leave-by time and the next departures at a glance.
- **Journey**: the full trip with legs, status and alerts.
- **Departure board**: upcoming departures at a stop board.
- **Live map**: the route and the live vehicle, tap to switch to the journey details.

For reference, the card's YAML:

```yaml
type: custom:transit-commute-card
layout: leave_by        # leave_by (default), journey, board or map
journeys:               # one or two journey ids (not for board)
  - 01JABCDEF...
board: 01JXYZ...        # stop board id, for layout: board
max_departures: 8       # board only, default 8
```

The card reads the integration through Home Assistant's websocket and never calls Transport for NSW itself. It refreshes every 20 seconds for a journey and every 30 seconds for a board, and only while the card is on screen and the page is visible. A stop board is polled only while a card shows it, or while an active journey starts at that stop.

The card is never blank. While loading it shows its title and "Loading…". If the journey or stop board was deleted, it asks you to edit the card. If Home Assistant cannot be reached, it keeps the last data with a "Connection lost" chip. Missing live data or route outlines reduce what is shown instead of causing an error.

## Privacy

Your position stays in Home Assistant. Trip planning uses stop IDs only. The one call that sends coordinates is the optional "near" stop search during setup, and it sends coordinates rounded to three decimal places (about 100 m). Boarded detection compares your phone's GPS with the vehicle's position inside Home Assistant; your position is never sent to Transport for NSW. Your API key is stored in the config entry and is never logged.

## Attribution

Data: Transport for NSW, CC BY 4.0
