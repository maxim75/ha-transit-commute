import { css, unsafeCSS } from "lit";

export const COLORS = {
  navy: "#1b2a4a",
  orange: "#e8731b",
  teal: "#0f8b8d",
  red: "#d7263d",
  grey: "#8a94a6",
  green: "#2fa84f",
  // Route ink: navy on light themes, light blue-grey when HA is in dark mode.
  ink: "var(--tc-ink, #1b2a4a)",
} as const;

export const cardStyles = css`
  :host {
    display: block;
    color: var(--primary-text-color);
    --tc-ink: #1b2a4a;
  }
  :host([dark]) {
    --tc-ink: #c5d0e6;
  }
  ha-card {
    background: var(--card-background-color);
    padding: 16px;
  }
  .title {
    font-weight: 500;
    font-size: 16px;
  }
  .message {
    color: var(--secondary-text-color);
    margin-top: 8px;
  }
  .chip {
    display: inline-block;
    color: #fff;
    border-radius: 12px;
    padding: 2px 10px;
    font-size: 12px;
    margin: 4px 4px 4px 0;
    white-space: nowrap;
  }
  .header {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  .leave-main {
    font-size: 22px;
    font-weight: 500;
    margin-top: 8px;
  }
  .sub {
    color: var(--secondary-text-color);
    font-size: 12px;
  }
  .option-main {
    margin-top: 8px;
  }
  .option-row {
    display: flex;
    gap: 8px;
    align-items: center;
    margin-top: 6px;
    font-size: 13px;
  }
  .board-row {
    display: flex;
    gap: 8px;
    align-items: center;
    margin-top: 6px;
    font-size: 13px;
  }
  .board-row .headsign {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .platform,
  .occupancy {
    font-size: 12px;
    opacity: 0.7;
  }
  .badge {
    display: inline-block;
    color: #fff;
    border-radius: 4px;
    padding: 1px 6px;
    font-size: 12px;
    font-weight: 500;
    margin-right: 4px;
  }
  .live-dot {
    display: inline-block;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: ${unsafeCSS(COLORS.green)};
    margin-left: 6px;
  }
  .scheduled {
    color: ${unsafeCSS(COLORS.grey)};
    font-size: 12px;
    margin-left: 6px;
  }
  .disruption {
    margin-top: 8px;
    color: ${unsafeCSS(COLORS.orange)};
    font-size: 13px;
  }
  .strip {
    display: flex;
    height: 14px;
    margin-top: 10px;
    border-radius: 4px;
    overflow: hidden;
    box-sizing: border-box;
  }
  .seg {
    min-width: 2px;
    box-sizing: border-box;
  }
  .leg-row {
    display: flex;
    gap: 6px;
    align-items: center;
    margin-top: 6px;
    font-size: 13px;
  }
  .map-tap,
  .journey-tap {
    cursor: pointer;
  }
  .view-toggle-row {
    display: flex;
    justify-content: flex-end;
  }
  .view-toggle {
    background: none;
    border: 1px solid var(--divider-color);
    border-radius: 12px;
    color: var(--primary-text-color);
    font-size: 11px;
    padding: 2px 8px;
    cursor: pointer;
  }
  svg.route {
    display: block;
    margin-top: 8px;
  }
  .answer-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
  }
  .view-toggle {
    white-space: nowrap;
  }
  /* Live map view: smaller text so the map gets the space. */
  .compact .title {
    font-size: 14px;
    line-height: 1.25;
  }
  .compact .leave-main {
    font-size: 18px;
    margin-top: 2px;
  }
  .compact svg.route {
    margin-top: 4px;
  }
  .compact .gps-chip {
    font-size: 11px;
    margin-top: 0;
  }
  .gps-chip {
    display: inline-block;
    font-size: 12px;
    margin-top: 4px;
  }
  .struck {
    text-decoration: line-through;
  }
`;
