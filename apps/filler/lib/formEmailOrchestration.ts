import { prisma, prismaErrors } from "@gcforms/database";
import { serverTranslation } from "@fillerI18n";
import { getRedisInstance } from "@fillerLib/integration/redisConnector";
import { getOrigin } from "@fillerLib/origin";

const Status = {
  SINGLE_EMAIL_SENT: "SINGLE_EMAIL_SENT",
  MULTIPLE_EMAIL_SENT: "MULTIPLE_EMAIL_SENT",
} as const;

export type NotificationEmailType = "FIRST_EMAIL" | "SECOND_EMAIL";

async function getNotificationsUsersForForm(formId: string) {
  const template = await prisma.template
    .findUnique({
      where: { id: formId },
      select: {
        users: {
          select: {
            email: true,
            notificationsTemplates: {
              where: { id: formId },
              select: { id: true },
            },
          },
        },
      },
    })
    .catch((error) => prismaErrors(error, null));

  return (
    template?.users.map((user) => ({
      email: user.email,
      enabled: user.notificationsTemplates.length > 0,
    })) ?? null
  );
}

export async function getFormNotificationInterval(formId: string) {
  const template = await prisma.template
    .findUnique({
      where: { id: formId },
      select: {
        deliveryOption: true,
        notificationsInterval: true,
        users: {
          select: {
            notificationsTemplates: {
              where: { id: formId },
              select: { id: true },
            },
          },
        },
      },
    })
    .catch((error) => prismaErrors(error, null));

  if (
    !template ||
    template.deliveryOption ||
    !template.notificationsInterval ||
    !template.users.some((user) => user.notificationsTemplates.length > 0)
  ) {
    return false;
  }

  return template.notificationsInterval;
}

export async function updateNotificationMarker(
  formId: string,
  interval: number,
): Promise<NotificationEmailType | null> {
  const key = `notification:formId:${formId}`;
  const redis = await getRedisInstance();
  const wasSet = await redis.set(
    key,
    Status.SINGLE_EMAIL_SENT,
    "EX",
    interval * 60,
    "NX",
  );
  if (wasSet === "OK") return "FIRST_EMAIL";

  const current = await redis.get(key);
  if (current === Status.SINGLE_EMAIL_SENT) {
    await redis.set(key, Status.MULTIPLE_EMAIL_SENT, "EX", interval * 60);
    return "SECOND_EMAIL";
  }

  if (current === Status.MULTIPLE_EMAIL_SENT) return null;

  await redis.set(key, Status.SINGLE_EMAIL_SENT, "EX", interval * 60);
  return "FIRST_EMAIL";
}

export async function prepareFormSubmissionEmail(
  formId: string,
  formTitleEn: string,
  formTitleFr: string,
  emailType: NotificationEmailType,
) {
  const users = await getNotificationsUsersForForm(formId);
  const emails =
    users?.filter(({ enabled }) => enabled).map(({ email }) => email) ?? [];
  if (emails.length === 0) return null;

  const multiple = emailType === "SECOND_EMAIL";
  const { t } = await serverTranslation("form-builder");
  const { t: tEn } = await serverTranslation("form-builder", { lang: "en" });
  const { t: tFr } = await serverTranslation("form-builder", { lang: "fr" });
  const host = await getOrigin();
  const prefix = multiple
    ? "settings.notifications.email.multipleSubmissions"
    : "settings.notifications.email.singleSubmission";

  return {
    emails,
    subject: t(`${prefix}.subject`),
    formResponse: `${tEn(`${prefix}.paragraph1`)}
${formTitleEn}

**[${tEn(`${prefix}.paragraph2`)}](${host}/auth/login)**

*${tEn(`${prefix}.paragraph3`)}*

---

${tFr(`${prefix}.paragraph1`)}
${formTitleFr}

**[${tFr(`${prefix}.paragraph2`)}](${host}/auth/login)**

*${tFr(`${prefix}.paragraph3`)}*
`,
  };
}
