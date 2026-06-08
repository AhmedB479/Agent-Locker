/**
 * Countdown logic built on an absolute end timestamp — never an elapsed
 * counter (see PRD: Interruption Handling). `setInterval` is used only to
 * drive UI ticks; `getRemaining()` is always derived from `Date.now()` vs
 * `endsAt`, so sleep/wake/restart can never cause drift.
 */
export class TimerService {
  private endsAt: number | null = null;
  private tickHandle: ReturnType<typeof setInterval> | null = null;

  constructor(
    private readonly onExpired: () => void,
    private readonly onTick: (remainingMs: number) => void,
    private readonly tickIntervalMs = 1000
  ) {}

  /** Starts a fresh countdown. Returns the absolute end timestamp to persist. */
  start(durationMs: number): number {
    this.endsAt = Date.now() + durationMs;
    this.runFrom(this.endsAt);
    return this.endsAt;
  }

  /** Resumes a countdown from a persisted end timestamp (e.g. after reload). */
  resumeFrom(endsAt: number): void {
    this.endsAt = endsAt;
    this.runFrom(endsAt);
  }

  cancel(): void {
    if (this.tickHandle) {
      clearInterval(this.tickHandle);
      this.tickHandle = null;
    }
    this.endsAt = null;
  }

  getRemaining(): number {
    if (this.endsAt === null) return 0;
    return Math.max(0, this.endsAt - Date.now());
  }

  isExpired(): boolean {
    return this.endsAt !== null && Date.now() >= this.endsAt;
  }

  private runFrom(endsAt: number): void {
    if (this.tickHandle) {
      clearInterval(this.tickHandle);
    }

    if (Date.now() >= endsAt) {
      this.endsAt = null;
      this.onExpired();
      return;
    }

    this.tickHandle = setInterval(() => {
      const remaining = this.getRemaining();
      this.onTick(remaining);
      if (remaining <= 0) {
        this.cancel();
        this.onExpired();
      }
    }, this.tickIntervalMs);
  }
}
