import { createPasswordResetService } from "@gcforms/auth/passwordReset";
import { logMessage } from "@lib/logger";
import { sendDefaultEmail } from "@lib/integration/notifyConnector";
import { getOrigin } from "@lib/origin";

export const { sendPasswordResetLink } = createPasswordResetService({
  logMessage,
  sendDefaultEmail,
  getOrigin,
});
