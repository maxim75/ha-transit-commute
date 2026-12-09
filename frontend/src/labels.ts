import { COLORS } from "./styles";
import { OCCUPANCY } from "./strings";

export { COLORS };

const STATUS: Record<string, { label: string; color: string }> = {
  on_time: { label: "On time", color: COLORS.teal },
  cancelled: { label: "Cancelled", color: COLORS.red },
  disrupted: { label: "Disrupted", color: COLORS.orange },
  scheduled_only: { label: "Scheduled", color: COLORS.grey },
  no_service: { label: "No service", color: COLORS.grey },
  inactive: { label: "Inactive", color: COLORS.grey },
};

export function statusChip(
  status: string,
  delayMinutes: number | null,
): { label: string; color: string } {
  if (status === "late") {
    return { label: `Late +${delayMinutes ?? 0} min`, color: COLORS.red };
  }
  return STATUS[status] ?? { label: String(status ?? ""), color: COLORS.grey };
}

export function occupancyWord(raw: string | null | undefined): string | null {
  if (!raw || !Object.prototype.hasOwnProperty.call(OCCUPANCY, raw)) return null;
  return OCCUPANCY[raw];
}

const MODE_COLORS: Record<string, string> = {
  train: "#e8731b",
  metro: "#0f8b8d",
  light_rail: "#b5233c",
  bus: "#1f6fb2",
  ferry: "#2b8a3e",
  coach: "#6b4fa0",
  school_bus: "#6b4fa0",
  on_demand: "#6b4fa0",
  other: "#5f6b7a",
  walk: "#5f6b7a",
};

export function modeColor(mode: string | null | undefined): string {
  return (mode && MODE_COLORS[mode]) || MODE_COLORS.other;
}

export function lineBadge(line: string | null | undefined): string | null {
  const token = line?.trim().split(/\s+/)[0];
  return token ? token : null;
}
