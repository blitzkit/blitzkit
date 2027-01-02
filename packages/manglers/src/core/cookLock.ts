import { Lock } from "@blitzkit/protos";
import { EIGEN_SCHEMA_VERSION } from "../config/eigen";
import {
  LOCK_PATH,
  LOCK_POLL,
  LOCK_RENEWAL,
  LOCK_WINDOW,
} from "../config/lock";
import type { CDNBucket } from "./cdnBucket";

// Keeps two runs from cooking the same game at once. Every write only goes
// through if the lock is still the one this run last saw, so a run that sleeps
// past its window gets it back only if nobody took it in the meantime
export class CookLock {
  private timer: Timer;
  private renewal = Promise.resolve();

  private constructor(
    private bucket: CDNBucket,
    private holder: string,
    private etag: string,
  ) {
    // A failed renewal is left unhandled on purpose, it has to end the run
    this.timer = setInterval(() => this.renew(), LOCK_RENEWAL);
  }

  static async acquire(bucket: CDNBucket) {
    let holder = `local-${Date.now()}`;

    if (import.meta.env.GITHUB_RUN_ID !== undefined) {
      holder = `github-${import.meta.env.GITHUB_RUN_ID}-${import.meta.env.GITHUB_RUN_ATTEMPT}`;
    }

    while (true) {
      const current = await bucket.readTagged(LOCK_PATH);

      if (current !== null) {
        const lock = Lock.decode(current.bytes);
        const remaining = Number(lock.expires) - Date.now();

        if (remaining > 0) {
          console.log(
            `Locked by ${lock.holder} for up to ${Math.ceil(remaining / 1000)} more seconds, waiting...`,
          );
          await Bun.sleep(Math.min(remaining, LOCK_POLL));

          continue;
        }
      }

      const etag = await bucket.replace(
        LOCK_PATH,
        CookLock.encode(holder, Date.now() + LOCK_WINDOW),
        current === null ? null : current.etag,
      );

      if (etag !== null) return new CookLock(bucket, holder, etag);
    }
  }

  private static encode(holder: string, expires: number) {
    const lock = Lock.create({
      schema_version: EIGEN_SCHEMA_VERSION,
      holder,
      expires: BigInt(expires),
    });

    return Lock.encode(lock).finish();
  }

  // Throws if another run took the lock. Call it right before anything that
  // another run could be hurt by
  async renew() {
    // One at a time, or they would mistake each other for another run
    this.renewal = this.renewal.then(() =>
      this.write(Date.now() + LOCK_WINDOW),
    );

    await this.renewal;
  }

  async [Symbol.asyncDispose]() {
    clearInterval(this.timer);

    await this.renewal;
    await this.write(0);
  }

  private async write(expires: number) {
    const etag = await this.bucket.replace(
      LOCK_PATH,
      CookLock.encode(this.holder, expires),
      this.etag,
    );

    if (etag === null) throw new Error("Another run took the lock");

    this.etag = etag;
  }
}
