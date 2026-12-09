import { css } from "lit";

export const COLORS = {
  navy: "#1b2a4a",
  orange: "#e8731b",
  teal: "#0f8b8d",
  red: "#d7263d",
  grey: "#8a94a6",
  green: "#2fa84f",
} as const;

export const cardStyles = css`
  :host {
    display: block;
    color: var(--primary-text-color);
  }
  ha-card {
    background: var(--card-background-color);
    padding: 16px;
  }
  .attribution {
    color: var(--secondary-text-color);
    font-size: 11px;
    margin-top: 12px;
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
  }
`;
