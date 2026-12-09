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
} as const;

export const OCCUPANCY: Record<string, string> = {
  MANY_SEATS: "Many seats",
  FEW_SEATS: "Few seats",
  STANDING_ONLY: "Standing only",
  FULL: "Full",
};
