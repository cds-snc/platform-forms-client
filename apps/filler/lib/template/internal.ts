import type { Prisma } from "@gcforms/database";
import type {
  ClosedDetails,
  FormProperties,
  FormRecord,
  NotificationsInterval,
  PublicFormRecord,
  SecurityAttribute,
} from "@gcforms/types";

type TemplateVersionSnapshot = {
  id: string;
  versionNumber: number;
  status: string;
  jsonConfig: Prisma.JsonValue;
};

type TemplateRecordForParsing = {
  id: string;
  created_at?: Date;
  updated_at?: Date;
  name: string;
  jsonConfig: Prisma.JsonValue;
  isPublished: boolean;
  currentPublishedVersionId?: string | null;
  currentDraftVersionId?: string | null;
  currentPublishedVersion?: TemplateVersionSnapshot | null;
  currentDraftVersion?: TemplateVersionSnapshot | null;
  deliveryOption: {
    emailAddress: string;
    emailSubjectEn: string | null;
    emailSubjectFr: string | null;
  } | null;
  securityAttribute: string;
  formPurpose: string;
  publishReason: string;
  publishFormType: string;
  publishDesc: string;
  closingDate?: Date | null;
  closedDetails?: Prisma.JsonValue | null;
  saveAndResume: boolean;
  notificationsInterval?: number | null;
  ttl?: Date | null;
  lastEditedBy?: { name: string | null } | null;
};

export const templateVersionSelect = {
  id: true,
  versionNumber: true,
  status: true,
  jsonConfig: true,
} satisfies Prisma.TemplateVersionSelect;

export const templateRecordInclude = {
  deliveryOption: true,
  currentDraftVersion: { select: templateVersionSelect },
  currentPublishedVersion: { select: templateVersionSelect },
} satisfies Prisma.TemplateInclude;

function jsonToFormProperties(json: Prisma.JsonValue): FormProperties {
  return (typeof json === "string" ? JSON.parse(json) : json) as FormProperties;
}

export function parseTemplate(
  template: TemplateRecordForParsing,
  options?: { version?: TemplateVersionSnapshot | null; isPublished?: boolean },
): FormRecord {
  const version =
    options?.version ??
    template.currentDraftVersion ??
    template.currentPublishedVersion ??
    null;

  return {
    id: template.id,
    ...(template.created_at && { createdAt: template.created_at.toString() }),
    ...(template.updated_at && { updatedAt: template.updated_at.toString() }),
    name: template.name,
    form: jsonToFormProperties(version?.jsonConfig ?? template.jsonConfig),
    isPublished: options?.isPublished ?? template.isPublished,
    currentPublishedVersionId: template.currentPublishedVersionId ?? null,
    currentDraftVersionId: template.currentDraftVersionId ?? null,
    versionNumber: version?.versionNumber ?? null,
    ...(template.deliveryOption && {
      deliveryOption: {
        emailAddress: template.deliveryOption.emailAddress,
        ...(template.deliveryOption.emailSubjectEn && {
          emailSubjectEn: template.deliveryOption.emailSubjectEn,
        }),
        ...(template.deliveryOption.emailSubjectFr && {
          emailSubjectFr: template.deliveryOption.emailSubjectFr,
        }),
      },
    }),
    securityAttribute: template.securityAttribute as SecurityAttribute,
    ...(template.closingDate && {
      closingDate: template.closingDate.toString(),
    }),
    closedDetails: template.closedDetails as ClosedDetails,
    saveAndResume: template.saveAndResume,
    notificationsInterval:
      template.notificationsInterval as NotificationsInterval,
    ...(template.ttl && { ttl: template.ttl }),
  } as FormRecord;
}

export function mapTemplateToPublicFormRecord(
  template: FormRecord,
): PublicFormRecord {
  return {
    id: template.id,
    updatedAt: template.updatedAt,
    versionNumber: template.versionNumber,
    closingDate: template.closingDate,
    closedDetails: template.closedDetails,
    form: template.form,
    isPublished: template.isPublished,
    securityAttribute: template.securityAttribute,
    saveAndResume: template.saveAndResume,
  };
}
