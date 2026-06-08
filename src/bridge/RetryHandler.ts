/** Wraps an async operation with bounded exponential-backoff retries. */
export class RetryHandler {
  constructor(
    private readonly maxAttempts = 3,
    private readonly baseDelayMs = 200
  ) {}

  async run<T>(operation: () => Promise<T>): Promise<T> {
    let lastError: unknown;
    for (let attempt = 1; attempt <= this.maxAttempts; attempt++) {
      try {
        return await operation();
      } catch (err) {
        lastError = err;
        if (attempt < this.maxAttempts) {
          await this.delay(this.baseDelayMs * 2 ** (attempt - 1));
        }
      }
    }
    throw lastError;
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
