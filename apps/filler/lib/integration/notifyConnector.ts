import {
  GCNotifyConnector,
  sendDeferred,
  type EmailContent,
} from "@gcforms/connectors";
import { logMessage } from "@fillerLib/logger";

type DeferredEmail = {
  to: string[];
  subject: string;
  body: string;
  options?: { mode: "deferred"; notificationId: string };
};

const connector = GCNotifyConnector.default(process.env.NOTIFY_API_KEY ?? "");

export async function sendDefaultEmail(input: DeferredEmail): Promise<void> {
  if (process.env.APP_ENV === "test") {
    logMessage.info("Mock Notify email sent.");
    return;
  }

  const content: EmailContent = {
    templateId: process.env.TEMPLATE_ID ?? "undefined",
    placeholders: {
      subject: input.subject,
      formResponse: input.body,
    },
  };

  if (input.options?.mode === "deferred") {
    await sendDeferred({
      notificationId: input.options.notificationId,
      emails: input.to,
      content,
    });
    return;
  }

  await Promise.all(
    input.to.map((email) => connector.sendEmail(email, content)),
  );
}
