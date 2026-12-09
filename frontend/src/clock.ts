// One clock for every card on the page, so two cards never show minute counts
// taken at different moments. It ticks on the wall clock's 15 s grid (:00, :15,
// :30, :45), so every whole minute is a tick, runs only while some card is
// subscribed, and pauses while the page is hidden.

type Listener = (now: Date) => void;

const TICK_MS = 15000;
const listeners = new Set<Listener>();
let now = new Date();
let timer: ReturnType<typeof setTimeout> | undefined;

function emit(): void {
  now = new Date();
  for (const fn of [...listeners]) fn(now);
}

function stop(): void {
  if (timer !== undefined) clearTimeout(timer);
  timer = undefined;
}

function schedule(): void {
  stop();
  if (listeners.size === 0 || document.visibilityState !== "visible") return;
  timer = setTimeout(() => {
    timer = undefined;
    if (document.visibilityState !== "visible") return;
    emit();
    schedule();
  }, TICK_MS - (Date.now() % TICK_MS));
}

function onVisibility(): void {
  if (document.visibilityState === "visible") {
    emit();
    schedule();
  } else {
    stop();
  }
}

/** Calls `fn` with the shared now on every tick; returns the unsubscribe. */
export function subscribeClock(fn: Listener): () => void {
  if (listeners.size === 0) {
    now = new Date();
    document.addEventListener("visibilitychange", onVisibility);
  }
  listeners.add(fn);
  fn(now);
  if (timer === undefined) schedule();
  return () => {
    if (!listeners.delete(fn) || listeners.size > 0) return;
    document.removeEventListener("visibilitychange", onVisibility);
    stop();
  };
}

/** Whether the clock has a tick pending (for tests). */
export function clockRunning(): boolean {
  return timer !== undefined;
}
