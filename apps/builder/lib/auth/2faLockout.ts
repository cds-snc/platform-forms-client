import { create2FALockout } from "@gcforms/auth/2faLockout";
import { getRedisInstance } from "@lib/integration/redisConnector";

export const { registerFailed2FAAttempt, clear2FALockout } = create2FALockout(getRedisInstance);
