export interface Lockout2FAResponse {
  isLockedOut: boolean;
  remainingNumberOfAttemptsBeforeLockout: number;
}

const LOCKOUT_KEY = "auth:2fa:failed";
const MAX_FAILED_ATTEMPTS_ALLOWED = 5;

export function create2FALockout(
  getRedisInstance: () => Promise<{
    incr(key: string): Promise<number>;
    del(key: string): Promise<number>;
  }>,
) {
  async function registerFailed2FAAttempt(
    email: string,
  ): Promise<Lockout2FAResponse> {
    const redis = await getRedisInstance();
    const incrementedNumberOfFailedLoginAttempts = await redis.incr(
      `${LOCKOUT_KEY}:${email}`,
    );

    const isLockedOut =
      incrementedNumberOfFailedLoginAttempts >= MAX_FAILED_ATTEMPTS_ALLOWED;

    return {
      isLockedOut,
      remainingNumberOfAttemptsBeforeLockout: Math.max(
        0,
        Math.min(
          MAX_FAILED_ATTEMPTS_ALLOWED - incrementedNumberOfFailedLoginAttempts,
          10,
        ),
      ),
    };
  }

  async function clear2FALockout(email: string): Promise<void> {
    const redis = await getRedisInstance();
    await redis.del(`${LOCKOUT_KEY}:${email}`);
  }

  return { registerFailed2FAAttempt, clear2FALockout };
}
