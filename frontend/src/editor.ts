import { LitElement, html, nothing } from "lit";
import type { TemplateResult } from "lit";
import { state } from "lit/decorators.js";
import { STRINGS } from "./strings";
import type { CardConfig, HomeAssistant, Layout, ListItem } from "./types";

const LAYOUTS: [Layout, string][] = [
  ["leave_by", STRINGS.layoutLeaveBy],
  ["journey", STRINGS.layoutJourney],
  ["board", STRINGS.layoutBoard],
  ["map", STRINGS.layoutMap],
];

export class TransitCommuteCardEditor extends LitElement {
  @state() private _config: CardConfig = { layout: "leave_by" };
  @state() private _items: ListItem[] = [];
  @state() private _error?: string;
  private _hass?: HomeAssistant;
  @state() private _loaded = false;
  private _fetched = false;

  set hass(hass: HomeAssistant) {
    this._hass = hass;
    if (this._fetched) return;
    this._fetched = true;
    hass
      .callWS<{ items: ListItem[] }>({ type: "transit_commute/list" })
      .then((res) => {
        this._items = res?.items ?? [];
        this._loaded = true;
      })
      .catch((err) => {
        this._error = String((err as { message?: string } | null)?.message ?? err ?? "");
        this._loaded = true;
      });
  }

  get hass(): HomeAssistant | undefined {
    return this._hass;
  }

  setConfig(config: CardConfig): void {
    this._config = { ...config, layout: config?.layout ?? "leave_by" };
  }

  private _journeys(): ListItem[] {
    return this._items.filter((i) => i.type === "journey");
  }

  private _partner(id: string): string | undefined {
    const j = this._items.find((i) => i.subentry_id === id);
    if (!j?.pair_id) return undefined;
    return this._journeys().find((i) => i.pair_id === j.pair_id && i.subentry_id !== id)
      ?.subentry_id;
  }

  private _emit(config: CardConfig): void {
    this._config = config;
    this.dispatchEvent(
      new CustomEvent("config-changed", { detail: { config }, bubbles: true, composed: true }),
    );
  }

  private _onLayout(e: Event): void {
    const layout = (e.target as HTMLSelectElement).value as Layout;
    const { journeys, board, max_departures, ...rest } = this._config;
    if (layout === "board") {
      const first = this._items.find((i) => i.type === "board")?.subentry_id;
      this._emit({ ...rest, layout, board: board ?? first, max_departures: max_departures ?? 8 });
    } else {
      const first = this._journeys()[0]?.subentry_id;
      const list = journeys?.length ? journeys : first ? [first, this._partner(first)] : [];
      this._emit({ ...rest, layout, journeys: list.filter((x): x is string => !!x) });
    }
  }

  private _onJourney(e: Event): void {
    const id = (e.target as HTMLSelectElement).value;
    const partner = this._partner(id);
    this._emit({ ...this._config, journeys: partner ? [id, partner] : [id] });
  }

  private _onReturn(e: Event): void {
    const ret = (e.target as HTMLSelectElement).value;
    const first = this._config.journeys?.[0];
    if (!first) return;
    this._emit({ ...this._config, journeys: ret ? [first, ret] : [first] });
  }

  private _onBoard(e: Event): void {
    this._emit({ ...this._config, board: (e.target as HTMLSelectElement).value });
  }

  private _onMax(e: Event): void {
    const n = Math.round(Number((e.target as HTMLInputElement).value));
    if (!Number.isFinite(n)) return;
    this._emit({ ...this._config, max_departures: Math.min(20, Math.max(1, n)) });
  }

  private _options(
    items: ListItem[],
    selected: string | undefined,
    placeholder = true,
  ): TemplateResult[] {
    const known = items.some((i) => i.subentry_id === selected);
    const ph =
      placeholder && !known
        ? [html`<option value="" disabled selected>${STRINGS.editorSelect}</option>`]
        : [];
    return [...ph, ...items.map(
      (i) => html`<option value=${i.subentry_id} ?selected=${i.subentry_id === selected}>
        ${i.title}
      </option>`,
    )];
  }

  protected render(): TemplateResult {
    const c = this._config;
    if (!this._loaded) return html`<div class="empty">${STRINGS.loading}</div>`;
    if (this._error !== undefined || this._items.length === 0) {
      return html`<div class="empty">${STRINGS.editorEmpty}</div>
        ${this._error ? html`<div class="err">${this._error}</div>` : nothing}${this._style()}`;
    }
    const journeys = this._journeys();
    const first = c.journeys?.[0] ?? journeys[0]?.subentry_id;
    const ret = c.journeys?.[1];
    const retItems = journeys.filter((i) => i.subentry_id !== first);
    const isBoard = c.layout === "board";
    return html`${this._style()}
      <label>${STRINGS.editorLayout}
        <select data-field="layout" @change=${this._onLayout}>
          ${LAYOUTS.map(
            ([v, l]) => html`<option value=${v} ?selected=${v === c.layout}>${l}</option>`,
          )}
        </select>
      </label>
      ${isBoard
        ? html`<label>${STRINGS.editorBoard}
              <select data-field="board" @change=${this._onBoard}>
                ${this._options(
                  this._items.filter((i) => i.type === "board"),
                  c.board,
                )}
              </select>
            </label>
            <label>${STRINGS.editorMax}
              <input
                data-field="max_departures"
                type="number"
                min="1"
                max="20"
                .value=${String(c.max_departures ?? 8)}
                @change=${this._onMax}
              />
            </label>`
        : html`<label>${STRINGS.editorJourney}
              <select data-field="journey" @change=${this._onJourney}>
                ${this._options(journeys, first)}
              </select>
            </label>
            <label>${STRINGS.editorReturn}
              <select data-field="return" @change=${this._onReturn}>
                <option value="" ?selected=${!ret}>${STRINGS.editorNone}</option>
                ${ret ? this._options(retItems, ret) : this._options(retItems, undefined, false)}
              </select>
            </label>`}`;
  }

  private _style(): TemplateResult {
    return html`<style>
      :host { display: block; }
      label { display: block; margin-bottom: 12px; color: var(--primary-text-color); }
      select, input { display: block; width: 100%; box-sizing: border-box; margin-top: 4px; padding: 8px; }
      .err { color: var(--secondary-text-color); margin-top: 8px; }
    </style>`;
  }
}

if (!customElements.get("transit-commute-card-editor")) {
  customElements.define("transit-commute-card-editor", TransitCommuteCardEditor);
}
