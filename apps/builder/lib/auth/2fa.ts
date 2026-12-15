import { createVerificationCodeSender } from "@gcforms/auth/2fa";
import { sendDefaultEmail } from "@lib/integration/notifyConnector";
import { logMessage } from "@lib/logger";

export const sendVerificationCode = createVerificationCodeSender({ sendDefaultEmail, logMessage });
