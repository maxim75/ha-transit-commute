export class DetailsPoller<T> {
  private _timer?: ReturnType<typeof setInterval>;
  private _inFlight = false;
  private _running = false;

  constructor(
    private _fetch: () => Promise<T>,
    private _intervalMs: number,
    private _onData: (d: T) => void,
    private _onError: (e: unknown) => void,
  ) {}

  private _visible = (): boolean => document.visibilityState === "visible";

  private _onVisibility = (): void => {
    if (!this._running || !this._visible()) return;
    if (this._timer !== undefined) clearInterval(this._timer);
    this._timerStart();
    void this._tick();
  };

  start(): void {
    if (this._running) return;
    this._running = true;
    document.addEventListener("visibilitychange", this._onVisibility);
    this._timerStart();
    if (this._visible()) void this._tick();
  }

  stop(): void {
    this._running = false;
    document.removeEventListener("visibilitychange", this._onVisibility);
    if (this._timer !== undefined) clearInterval(this._timer);
    this._timer = undefined;
  }

  private _timerStart(): void {
    this._timer = setInterval(() => {
      if (this._visible()) void this._tick();
    }, this._intervalMs);
  }

  private async _tick(): Promise<void> {
    if (this._inFlight) return;
    this._inFlight = true;
    try {
      const data = await this._fetch();
      if (this._running) this._onData(data);
    } catch (e) {
      if (this._running) this._onError(e);
    } finally {
      this._inFlight = false;
    }
  }
}
