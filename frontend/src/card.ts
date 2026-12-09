import { LitElement, html, nothing } from "lit";
import type { TemplateResult } from "lit";
import { property, state } from "lit/decorators.js";
import { STRINGS } from "./strings";
import { cardStyles } from "./styles";
import type { CardConfig, HomeAssistant, ListItem } from "./types";

const SIZES: Record<string, number> = { leave_by: 3, journey: 4, board: 4, map: 6 };

declare global {
  interface Window {
    customCards?: Record<string, unknown>[];
  }
}

export class TransitCommuteCard extends LitElement {
  static styles = cardStyles;

  @property({ attribute: false }) hass?: HomeAssistant;
  @state() private _config?: CardConfig;

  setConfig(config: CardConfig): void {
    const layout = config?.layout ?? "leave_by";
    if (layout === "board") {
      if (!config.board) throw new Error(STRINGS.chooseBoard);
    } else if (!config?.journeys || config.journeys.length === 0) {
      throw new Error(STRINGS.chooseJourney);
    }
    this._config = { ...config, layout };
  }

  getCardSize(): number {
    return SIZES[this._config?.layout ?? "leave_by"] ?? 3;
  }

  static async getStubConfig(hass: HomeAssistant): Promise<Partial<CardConfig>> {
    let items: ListItem[] = [];
    try {
      const res = await hass.callWS<ListItem[] | { items: ListItem[] }>({
        type: "transit_commute/list",
      });
      items = Array.isArray(res) ? res : (res?.items ?? []);
    } catch {
      items = [];
    }
    const first = items.find((i) => i.type === "journey");
    const journeys: string[] = [];
    if (first) {
      journeys.push(first.subentry_id);
      const pair = first.pair_id
        ? items.find((i) => i.type === "journey" && i.pair_id === first.pair_id && i !== first)
        : undefined;
      if (pair) journeys.push(pair.subentry_id);
    }
    return { layout: "leave_by", journeys };
  }

  static getConfigElement(): HTMLElement {
    return document.createElement("transit-commute-card-editor");
  }

  protected render(): TemplateResult | typeof nothing {
    if (!this._config) return nothing;
    return html`<ha-card>${this._config.layout}</ha-card>`;
  }
}

if (!customElements.get("transit-commute-card")) {
  customElements.define("transit-commute-card", TransitCommuteCard);
}

window.customCards = window.customCards || [];
if (!window.customCards.some((c) => c.type === "transit-commute-card")) {
  window.customCards.push({
    type: "transit-commute-card",
    name: "Transit Commute",
    description: "Leave-by, journey, departure board and live map",
    preview: true,
  });
}
