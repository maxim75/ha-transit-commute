import { LitElement, html, nothing } from "lit";
import type { TemplateResult } from "lit";
import { property, state } from "lit/decorators.js";
import "./editor";
import { renderBoard } from "./layouts/board";
import { renderJourney } from "./layouts/journey";
import { renderLeaveBy } from "./layouts/leave-by";
import { renderMap } from "./layouts/map";
import { pickJourney } from "./pick";
import { DetailsPoller } from "./poller";
import { STRINGS } from "./strings";
import { COLORS, cardStyles } from "./styles";
import type {
  BoardDetails,
  CardConfig,
  HomeAssistant,
  JourneyDetails,
  ListItem,
} from "./types";

type Details = JourneyDetails | BoardDetails;
interface SubState {
  data?: Details;
  error: boolean;
  removed: boolean;
}

const JOURNEY_POLL_MS = 20000;
const BOARD_POLL_MS = 30000;
const TICK_MS = 15000;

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
  @state() private _subs: Record<string, SubState> = {};
  @state() private _now = new Date();
  @state() private _showJourney = false;

  private _pollers = new Map<string, DetailsPoller<Details>>();
  private _tickTimer?: ReturnType<typeof setInterval>;

  connectedCallback(): void {
    super.connectedCallback();
    this._startPolling();
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    this._stopPolling();
  }

  protected updated(changed: Map<string, unknown>): void {
    if (changed.has("hass") && this.isConnected && this._pollers.size === 0) {
      this._startPolling();
    }
  }

  private _ids(): string[] {
    const c = this._config;
    if (!c) return [];
    if (c.layout === "board") return c.board ? [c.board] : [];
    return [...new Set(c.journeys ?? [])].slice(0, 2);
  }

  private _patch(id: string, p: Partial<SubState>): void {
    const prev = this._subs[id] ?? { error: false, removed: false };
    this._subs = { ...this._subs, [id]: { ...prev, ...p } };
  }

  private _startPolling(): void {
    if (!this.isConnected || !this.hass || !this._config) return;
    this._stopPolling();
    const interval = this._config.layout === "board" ? BOARD_POLL_MS : JOURNEY_POLL_MS;
    this._now = new Date();
    this._tickStart();
    document.addEventListener("visibilitychange", this._onVisibility);
    for (const id of this._ids()) {
      const poller = new DetailsPoller<Details>(
        () =>
          this.hass!.callWS<Details>({ type: "transit_commute/details", subentry_id: id }),
        interval,
        (data) => this._patch(id, { data, error: false, removed: false }),
        (err) => {
          if ((err as { code?: string } | null)?.code === "not_found") {
            this._patch(id, { removed: true, error: false });
            poller.stop();
          } else {
            this._patch(id, { error: true });
          }
        },
      );
      this._pollers.set(id, poller);
      poller.start();
    }
  }

  private _tickStart(): void {
    if (this._tickTimer !== undefined) clearInterval(this._tickTimer);
    this._tickTimer = setInterval(() => {
      if (document.visibilityState === "visible") this._now = new Date();
    }, TICK_MS);
  }

  private _onVisibility = (): void => {
    if (document.visibilityState === "visible") {
      this._now = new Date();
      this._tickStart();
    }
  };

  private _stopPolling(): void {
    document.removeEventListener("visibilitychange", this._onVisibility);
    for (const p of this._pollers.values()) p.stop();
    this._pollers.clear();
    if (this._tickTimer !== undefined) clearInterval(this._tickTimer);
    this._tickTimer = undefined;
  }

  setConfig(config: CardConfig): void {
    const layout = config?.layout ?? "leave_by";
    if (layout === "board") {
      if (!config.board) throw new Error(STRINGS.chooseBoard);
    } else if (!config?.journeys || config.journeys.length === 0) {
      throw new Error(STRINGS.chooseJourney);
    }
    this._config = { ...config, layout };
    this._subs = {};
    this._showJourney = false;
    if (this.isConnected) this._startPolling();
  }

  getCardSize(): number {
    return SIZES[this._config?.layout ?? "leave_by"] ?? 3;
  }

  static async getStubConfig(hass: HomeAssistant): Promise<Partial<CardConfig>> {
    let items: ListItem[] = [];
    try {
      const res = await hass.callWS<{ items: ListItem[] }>({
        type: "transit_commute/list",
      });
      items = res?.items ?? [];
    } catch {
      items = [];
    }
    const first = items.find((i) => i.type === "journey");
    if (!first) {
      const board = items.find((i) => i.type === "board");
      return board ? { layout: "board", board: board.subentry_id } : { layout: "leave_by", journeys: [] };
    }
    const journeys = [first.subentry_id];
    const pair = first.pair_id
      ? items.find((i) => i.type === "journey" && i.pair_id === first.pair_id && i !== first)
      : undefined;
    if (pair) journeys.push(pair.subentry_id);
    return { layout: "leave_by", journeys };
  }

  static getConfigElement(): HTMLElement {
    return document.createElement("transit-commute-card-editor");
  }

  private _toggleMap = (): void => {
    this._showJourney = !this._showJourney;
  };

  private _tappable(cls: string, label: string, body: TemplateResult): TemplateResult {
    return html`<div class="view-toggle-row">
        <button type="button" class="view-toggle" @click=${this._toggleMap}>${label}</button>
      </div>
      <div class=${cls} @click=${this._toggleMap}>${body}</div>`;
  }

  private _renderJourney(d: JourneyDetails, now: Date, hass: HomeAssistant): TemplateResult {
    switch (this._config?.layout) {
      case "journey":
        return renderJourney(d, now, hass);
      case "map":
        return this._showJourney
          ? this._tappable("journey-tap", STRINGS.showMap, renderJourney(d, now, hass))
          : this._tappable("map-tap", STRINGS.showJourney, renderMap(d, now, hass));
      default:
        return renderLeaveBy(d, now, hass);
    }
  }

  private _renderBoard(d: BoardDetails, now: Date, hass: HomeAssistant): TemplateResult {
    return renderBoard(d, now, hass, this._config?.max_departures ?? 8);
  }

  private _body(): TemplateResult {
    const c = this._config!;
    const ids = this._ids();
    const states = ids.map((id) => this._subs[id]).filter((s): s is SubState => !!s);
    const live = states.filter((s) => !s.removed);
    if (ids.length > 0 && states.length === ids.length && live.length === 0) {
      return html`<div class="message">${STRINGS.removed}</div>`;
    }
    const lost = live.some((s) => s.error);
    const lostChip = lost
      ? html`<span class="chip" style="background:${COLORS.grey}">${STRINGS.connectionLost}</span>`
      : nothing;
    const hass = this.hass;
    let body: TemplateResult | undefined;
    try {
      if (hass) {
        if (c.layout === "board") {
          const d = live[0]?.data;
          if (d && d.type === "board") body = this._renderBoard(d, this._now, hass);
        } else {
          const list = live
            .map((s) => s.data)
            .filter((d): d is JourneyDetails => !!d && d.type === "journey");
          const d = pickJourney(list);
          if (d) body = this._renderJourney(d, this._now, hass);
        }
      }
    } catch {
      body = undefined;
    }
    if (!body) {
      const msg = lost ? STRINGS.unreachable : STRINGS.loading;
      return html`<div class="title">${STRINGS.title}</div><div class="message">${msg}</div>`;
    }
    return html`${lostChip}${body}`;
  }

  protected render(): TemplateResult | typeof nothing {
    if (!this._config) return nothing;
    return html`<ha-card>${this._body()}
      <div class="attribution">${STRINGS.attribution}</div></ha-card>`;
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
