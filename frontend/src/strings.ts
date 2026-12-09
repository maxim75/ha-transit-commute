export const STRINGS = {
  title: "Transit Commute",
  loading: "Loading…",
  attribution: "Data: Transport for NSW, CC BY 4.0",
  chooseJourney: "Choose a journey",
  chooseBoard: "Choose a stop board",
  removed: "This journey or stop board was removed. Edit the card to choose another.",
  unreachable: "Can't reach Transit Commute",
  connectionLost: "Connection lost",
  scheduled: "scheduled",
  cancelled: "Cancelled",
  leaveIn: "Leave in",
  run: "Run",
  fromLocation: "from your location",
  next: "Next:",
  noUpcoming: "No upcoming window",
  noServices: "No services found",
  live: "live",
  noDepartures: "No departures in the next hour",
} as const;

export const OCCUPANCY: Record<string, string> = {
  MANY_SEATS: "Many seats",
  FEW_SEATS: "Few seats",
  STANDING_ONLY: "Standing only",
  FULL: "Full",
};
