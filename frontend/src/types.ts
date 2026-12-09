export type Layout = "leave_by" | "journey" | "board" | "map";

export interface CardConfig {
  type?: string;
  layout: Layout;
  journeys?: string[];
  board?: string;
  max_departures?: number;
}

export interface HomeAssistant {
  callWS<T>(msg: Record<string, unknown>): Promise<T>;
  locale: { language: string; time_format: string; time_zone: string };
  config: { time_zone: string };
  themes?: { darkMode?: boolean };
}

// One item of `transit_commute/list`. Keep in step with websocket.py: the backend test
// tests/test_websocket.py::test_list_contract_matches_card checks these exact fields.
export interface ListItem {
  subentry_id: string;
  type: "journey" | "board";
  title: string;
  direction: "outbound" | "return" | null;
  pair_id: string | null;
}

export interface Place {
  id: string;
  name: string;
  latitude: number | null;
  longitude: number | null;
}

export interface Leg {
  mode: string;
  line: string | null;
  line_id: string | null;
  headsign: string | null;
  origin: Place;
  destination: Place;
  departure_planned: string | null;
  departure_estimated: string | null;
  arrival_planned: string | null;
  arrival_estimated: string | null;
  is_realtime: boolean;
  is_cancelled: boolean;
  occupancy: string | null;
  realtime_trip_id: string | null;
}

export interface Option {
  departure: string | null;
  arrival: string | null;
  is_realtime: boolean;
  legs: Leg[];
}

export interface Alert {
  id: string;
  title: string;
  url: string;
  priority: string;
  counts: boolean;
}

export interface Departure {
  mode: string;
  line: string | null;
  line_id: string | null;
  headsign: string | null;
  planned: string | null;
  estimated: string | null;
  is_realtime: boolean;
  is_cancelled: boolean;
  occupancy: string | null;
  platform: string | null;
  realtime_trip_id: string | null;
}

export interface Vehicle {
  latitude: number;
  longitude: number;
  bearing: number | null;
  updated: string | null;
}

export interface Geometry {
  approximate: boolean;
  points: [number, number][];
  stops: { id: string; name: string; latitude: number | null; longitude: number | null }[];
  origin_index: number | null;
}

export interface Tracking {
  trip_id: string;
  line: string | null;
  mode: string;
  departure: string | null;
  arrival: string | null;
  vehicle: Vehicle | null;
  others: Vehicle[];
  stops_away: number | null;
  approaching: boolean;
  boarded: boolean;
}

// Top-level fields of `transit_commute/details`; checked against serialize.py by
// tests/test_websocket.py::test_details_contract_matches_card.
export interface JourneyDetails {
  type: "journey";
  name: string;
  direction: "outbound" | "return" | null;
  pair_id: string | null;
  active: boolean;
  next_active: string | null;
  status: string;
  leave_by: string | null;
  walk_minutes: number;
  walk_source: string | null;
  delay_minutes: number | null;
  connection_risk: boolean;
  impact_minutes: number | null;
  min_transfer_minutes: number;
  options: Option[];
  alerts: Alert[];
  updated: string;
  capabilities: string[];
  geometry: Geometry | null;
  tracking: Tracking | null;
}

export interface BoardDetails {
  type: "board";
  name: string;
  stop: Place;
  departures: Departure[];
  updated: string | null;
  capabilities: string[];
}
