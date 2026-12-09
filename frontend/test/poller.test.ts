import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DetailsPoller } from "../src/poller";

function setVisibility(v: "visible" | "hidden") {
  Object.defineProperty(document, "visibilityState", { value: v, configurable: true });
  document.dispatchEvent(new Event("visibilitychange"));
}

describe("DetailsPoller", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    setVisibility("visible");
  });
  afterEach(() => vi.useRealTimers());

  it("fetches on start and every interval", async () => {
    const fetch = vi.fn().mockResolvedValue(1);
    const onData = vi.fn();
    const p = new DetailsPoller(fetch, 20000, onData, vi.fn());
    p.start();
    await vi.advanceTimersByTimeAsync(0);
    expect(fetch).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(20000);
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(onData).toHaveBeenCalledWith(1);
    p.stop();
    await vi.advanceTimersByTimeAsync(60000);
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("reports errors", async () => {
    const onError = vi.fn();
    const p = new DetailsPoller(() => Promise.reject(new Error("x")), 1000, vi.fn(), onError);
    p.start();
    await vi.advanceTimersByTimeAsync(0);
    expect(onError).toHaveBeenCalledTimes(1);
    p.stop();
  });

  it("does not fetch while hidden and fetches at once on visible", async () => {
    const fetch = vi.fn().mockResolvedValue(1);
    const p = new DetailsPoller(fetch, 20000, vi.fn(), vi.fn());
    p.start();
    await vi.advanceTimersByTimeAsync(0);
    setVisibility("hidden");
    await vi.advanceTimersByTimeAsync(100000);
    expect(fetch).toHaveBeenCalledTimes(1);
    setVisibility("visible");
    await vi.advanceTimersByTimeAsync(0);
    expect(fetch).toHaveBeenCalledTimes(2);
    p.stop();
  });

  it("does not start fetching when hidden at start", async () => {
    setVisibility("hidden");
    const fetch = vi.fn().mockResolvedValue(1);
    const p = new DetailsPoller(fetch, 1000, vi.fn(), vi.fn());
    p.start();
    await vi.advanceTimersByTimeAsync(5000);
    expect(fetch).not.toHaveBeenCalled();
    p.stop();
  });

  it("never overlaps a slow fetch", async () => {
    let resolve!: (v: number) => void;
    const fetch = vi.fn().mockImplementation(() => new Promise<number>((r) => (resolve = r)));
    const p = new DetailsPoller(fetch, 1000, vi.fn(), vi.fn());
    p.start();
    await vi.advanceTimersByTimeAsync(5000);
    expect(fetch).toHaveBeenCalledTimes(1);
    resolve(1);
    await vi.advanceTimersByTimeAsync(1000);
    expect(fetch).toHaveBeenCalledTimes(2);
    p.stop();
  });

  it("stop removes the visibility listener", async () => {
    const fetch = vi.fn().mockResolvedValue(1);
    const p = new DetailsPoller(fetch, 1000, vi.fn(), vi.fn());
    p.start();
    await vi.advanceTimersByTimeAsync(0);
    p.stop();
    setVisibility("hidden");
    setVisibility("visible");
    await vi.advanceTimersByTimeAsync(0);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("visible fetch restarts the interval", async () => {
    const fetch = vi.fn().mockResolvedValue(1);
    const p = new DetailsPoller(fetch, 20000, vi.fn(), vi.fn());
    p.start();
    await vi.advanceTimersByTimeAsync(15000);
    setVisibility("hidden");
    setVisibility("visible");
    await vi.advanceTimersByTimeAsync(0);
    expect(fetch).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(10000); // old timer would have fired at 20s
    expect(fetch).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(10000);
    expect(fetch).toHaveBeenCalledTimes(3);
    p.stop();
  });
});
