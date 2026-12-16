import {
  BatchGetCommand,
  BatchGetCommandOutput,
  QueryCommand,
  QueryCommandInput,
  QueryCommandOutput,
} from "@aws-sdk/lib-dynamodb";
import { delay } from "@common/retryability";
import { GetQueueUrlCommand, SendMessageCommand } from "@aws-sdk/client-sqs";
import { logMessage } from "@logger";
import {
  sqsClient,
  dynamoDBDocumentClient,
} from "../integration/awsServicesConnector";
import { authorization } from "@authorization/privileges";
import { AccessControlError } from "@errors";
import { prisma } from "@gcforms/database";
import { getClientIp } from "@common/ip";

export const AuditLogEvent = {
  // Form Events
  CreateForm: "CreateForm",
  CreateDraftFromPublishedForm: "CreateDraftFromPublishedForm",
  ReadForm: "ReadForm",
  UpdateForm: "UpdateForm",
  DeleteForm: "DeleteForm",
  DeleteDraftVersion: "DeleteDraftVersion",
  UnarchiveForm: "UnarchiveForm",
  PublishForm: "PublishForm",
  RepublishForm: "RepublishForm",
  ChangeFormName: "ChangeFormName",
  ChangeDeliveryOption: "ChangeDeliveryOption",
  ChangeFormPurpose: "ChangeFormPurpose",
  ChangeFormSaveAndResume: "ChangeFormSaveAndResume",
  ChangeSecurityAttribute: "ChangeSecurityAttribute",
  GrantFormAccess: "GrantFormAccess",
  RevokeFormAccess: "RevokeFormAccess",
  UpdateNotificationsInterval: "UpdateNotificationsInterval",
  UpdatedNotificationSettings: "UpdatedNotificationSettings",
  UpdateFormBranding: "UpdateFormBranding",
  // Invitations
  InvitationCreated: "InvitationCreated",
  InvitationAccepted: "InvitationAccepted",
  InvitationDeclined: "InvitationDeclined",
  InvitationCancelled: "InvitationCancelled",
  // Form Response Events
  DownloadResponse: "DownloadResponse",
  ConfirmResponse: "ConfirmResponse",
  IdentifyProblemResponse: "IdentifyProblemResponse",
  ListResponses: "ListResponses",
  DeleteDraftResponses: "DeleteDraftResponses",
  RetrieveResponses: "RetrieveResponses",
  // User Events
  UserRegistration: "UserRegistration",
  UserSignIn: "UserSignIn",
  UserSignOut: "UserSignOut",
  UserActivated: "UserActivated",
  UserDeactivated: "UserDeactivated",
  UserPasswordReset: "UserPasswordReset",
  UserTooManyFailedAttempts: "UserTooManyFailedAttempts",
  GrantPrivilege: "GrantPrivilege",
  RevokePrivilege: "RevokePrivilege",
  CreateSecurityAnswers: "CreateSecurityAnswers",
  ChangeSecurityAnswers: "ChangeSecurityAnswers",
  // Application events
  EnableFlag: "EnableFlag",
  DisableFlag: "DisableFlag",
  ListAllFlags: "ListAllFlags",
  ListAllSettings: "ListAllSettings",
  ListSetting: "ListSetting",
  ChangeSetting: "ChangeSetting",
  CreateSetting: "CreateSetting",
  DeleteSetting: "DeleteSetting",
  AccessDenied: "AccessDenied",
  // API Management
  CreateAPIKey: "CreateAPIKey",
  DeleteAPIKey: "DeleteAPIKey",
  RefreshAPIKey: "RefreshAPIKey",
  IncreaseThrottlingRate: "IncreaseThrottlingRate",
  ResetThrottlingRate: "ResetThrottlingRate",
  // Audi Log events
  AuditLogsRead: "AuditLogsRead",
} as const;

const FormBuildingEvents = [
  AuditLogEvent.CreateForm,
  AuditLogEvent.CreateDraftFromPublishedForm,
  AuditLogEvent.UpdateForm,
  AuditLogEvent.DeleteForm,
  AuditLogEvent.DeleteDraftVersion,
  AuditLogEvent.UnarchiveForm,
  AuditLogEvent.PublishForm,
  AuditLogEvent.RepublishForm,
  AuditLogEvent.ChangeFormName,
  AuditLogEvent.ChangeDeliveryOption,
  AuditLogEvent.ChangeFormPurpose,
  AuditLogEvent.ChangeFormSaveAndResume,
  AuditLogEvent.ChangeSecurityAttribute,
  AuditLogEvent.UpdateFormBranding,
];
const FormCollaborationEvents = [
  AuditLogEvent.GrantFormAccess,
  AuditLogEvent.RevokeFormAccess,
];
const ResponseEvents = [
  AuditLogEvent.DownloadResponse,
  AuditLogEvent.ConfirmResponse,
  AuditLogEvent.IdentifyProblemResponse,
  AuditLogEvent.ListResponses,
  AuditLogEvent.DeleteDraftResponses,
  AuditLogEvent.RetrieveResponses,
];
const ApiEvents = [
  AuditLogEvent.CreateAPIKey,
  AuditLogEvent.DeleteAPIKey,
  AuditLogEvent.RefreshAPIKey,
];
export const FilterableEventTypes = {
  formBuilding: FormBuildingEvents,
  formCollaboration: FormCollaborationEvents,
  responseDownloads: ResponseEvents,
  apiIntegrations: ApiEvents,
};

export type AuditLogEvent = keyof typeof AuditLogEvent;

export const AuditSubjectType = {
  User: "User",
  ServiceAccount: "ServiceAccount",
  Form: "Form",
  Response: "Response",
  Privilege: "Privilege",
  Flag: "Flag",
  Setting: "Setting",
} as const;

export type AuditSubjectType =
  (typeof AuditSubjectType)[keyof typeof AuditSubjectType];

export const AuditLogDetails = {
  UserAuditLogsRead: "User ${callingUserId} read audit logs for user ${userId}",
  FormAuditLogsRead: "User ${callingUserId} read audit logs for form ${formId}",
  GetAuditSubject: "Attempted to get events for Subject ${subject}",
  DownloadedFormResponses:
    "Downloaded form response in ${format} for submission ID ${item.id}",
  IncreasedThrottling: "IncreasedThrottling",
  PermanentIncreasedThrottling:
    "User ${userId} permanently increased throttling rate on form ${formId}",
  ResetThrottling: "User ${userId} reset throttling rate on form ${formId}",
  DeclinedInvitation: "DeclinedInvitation",
  AcceptedInvitation: "AcceptedInvitation",
  CancelInvitation: "CancelInvitation",
  UserInvited: "UserInvited",
  CognitoUserIdentifier: "Cognito user unique identifier (sub): ${userId}",
  UpdatedNotificationSettings: "UpdatedNotificationSettings",
  ConfirmedResponsesForForm: "ConfirmedResponsesForForm",
  RetreiveSelectedFormResponses:
    "Retrieve selected responses for form ${formID} with ID ${submissionID}",
  ListAllResponsesForForm: "List all responses ${status} for form ${formID}",
  UserActiveStatusUpdate:
    "User ${email} (userID: ${userID}) was ${active} by user ${privilegedUserEmail} (userID: ${privilegedUserId})",
  AccessedAllSystemForms: "Accessed Forms: All System Forms",
  ClonedForm: "DuplicatedForm",
  UpdateClosingDate: "UpdateClosingDate",
  RemoveClosingDate: "RemoveClosingDate",
  UpdateFormBranding: "UpdateFormBranding",
  RetrieveFormUsers: "Retrieved users associated with Form",
  SetDeliveryToVault: "Delivery Option set to the Vault",
  SetSaveAndResume: "SetSaveAndResume",
  SetFormPurpose: "SetFormPurpose",
  FormContentUpdated: "UpdatedFormContent",
  UpdatedFormName: "UpdatedFormName",
  GrantFormAccess: "Access granted to ${userID}",
  AccessedForm: "Accessed Form: ${formId}",
  ChangeDeliveryOption: "Changed delivery option to ${deliveryOption}",
  ChangeSecurityAttribute: "ChangeSecurityAttribute",
  AccessGrantedTo: "GrantAccess",
  AccessRevokedFor: "RevokeAccess",
  //API Keys
  RefreshedApiKey: "RefreshedAPIKey",
  CreatedNewApiKey: "CreatedNewAPIKey",
  DeletedServiceAccount: "DeletedAPIKey",
  // App Settings
  UpdatedAppSetting: "Updated setting with ${settingData}",
  CreatedAppSetting: "Created setting with ${settingData}",
  DeletedAppSetting: "Deleted setting with internalId: ${internalId}",
  //Privilege Events
  GrantedPrivilege:
    "Granted privilege ${privilege} to user ${email} (userID: ${userId}) by ${userEmail} (userID: ${abilityUserId})",
  RevokedPrivilege:
    "Revoked privilege ${privilege} from user ${email} (userID: ${userId}) by ${userEmail} (userID: ${abilityUserId})",
  CreateDraftFromPublishedForm: "CreateDraftFromPublishedForm",
  PublishForm: "PublishForm",
  RepublishForm: "RepublishForm",
} as const;

export type AuditLogDetails =
  (typeof AuditLogDetails)[keyof typeof AuditLogDetails];

type AuditDetailsParams = {
  [AuditLogDetails.UserAuditLogsRead]: {
    callingUserId: string;
    userId: string;
  };
  [AuditLogDetails.FormAuditLogsRead]: {
    callingUserId: string;
    formId: string;
  };
  [AuditLogDetails.GetAuditSubject]: { subject: string };
  [AuditLogDetails.DownloadedFormResponses]: {
    format: string;
    "item.id": string;
  };
  [AuditLogDetails.IncreasedThrottling]: {
    userId: string;
    formId: string;
    weeks: string;
  };
  [AuditLogDetails.PermanentIncreasedThrottling]: {
    userId: string;
    formId: string;
  };
  [AuditLogDetails.ResetThrottling]: { userId: string; formId: string };
  [AuditLogDetails.DeclinedInvitation]: { userEmail: string };
  [AuditLogDetails.AcceptedInvitation]: { userEmail: string };
  [AuditLogDetails.CancelInvitation]: {
    userId: string;
    invitationEmail: string;
  };
  [AuditLogDetails.UserInvited]: { userEmail: string; invitationEmail: string };
  [AuditLogDetails.CognitoUserIdentifier]: { userId: string };
  [AuditLogDetails.UpdatedNotificationSettings]: {
    userId: string;
    formId: string;
    enabled: string;
    userEmail: string;
  };
  [AuditLogDetails.ConfirmedResponsesForForm]: { formId: string };
  [AuditLogDetails.RetreiveSelectedFormResponses]: {
    formID: string;
    submissionID: string;
  };
  [AuditLogDetails.ListAllResponsesForForm]: { status: string; formID: string };
  [AuditLogDetails.UserActiveStatusUpdate]: {
    email: string;
    userID: string;
    active: string;
    privilegedUserEmail: string;
    privilegedUserId: string;
  };
  [AuditLogDetails.AccessedAllSystemForms]: never;
  [AuditLogDetails.ClonedForm]: { newFormID: string };
  [AuditLogDetails.UpdateClosingDate]: { closingDate: string };
  [AuditLogDetails.RemoveClosingDate]: never;
  [AuditLogDetails.RetrieveFormUsers]: never;
  [AuditLogDetails.SetDeliveryToVault]: never;
  [AuditLogDetails.SetSaveAndResume]: { saveAndResume: string };
  [AuditLogDetails.SetFormPurpose]: { formPurpose: string };
  [AuditLogDetails.FormContentUpdated]: never;
  [AuditLogDetails.UpdatedFormName]: { newFormName: string };
  [AuditLogDetails.GrantFormAccess]: { userID: string };
  [AuditLogDetails.AccessedForm]: { formId: string };
  [AuditLogDetails.ChangeDeliveryOption]: { deliveryOption: string };
  [AuditLogDetails.ChangeSecurityAttribute]: { securityAttribute: string };
  [AuditLogDetails.AccessGrantedTo]: { userList: string };
  [AuditLogDetails.AccessRevokedFor]: { userList: string };
  [AuditLogDetails.RefreshedApiKey]: {
    userEmail: string;
    serviceAccountId: string;
  };
  [AuditLogDetails.CreatedNewApiKey]: {
    userEmail: string;
    serviceAccountId: string;
  };
  [AuditLogDetails.DeletedServiceAccount]: {
    userEmail: string;
    serviceAccountID: string;
    templateId: string;
  };
  [AuditLogDetails.UpdatedAppSetting]: { settingData: string };
  [AuditLogDetails.CreatedAppSetting]: { settingData: string };
  [AuditLogDetails.DeletedAppSetting]: { internalId: string };
  [AuditLogDetails.GrantedPrivilege]: {
    privilege: string;
    email: string;
    userId: string;
    userEmail: string;
    abilityUserId: string;
  };
  [AuditLogDetails.RevokedPrivilege]: {
    privilege: string;
    email: string;
    userId: string;
    userEmail: string;
    abilityUserId: string;
  };
  [AuditLogDetails.UpdateFormBranding]: { brand: string };
  [AuditLogDetails.CreateDraftFromPublishedForm]: {
    versionNumber: string;
  };
};

export const AuditLogAccessDeniedDetails = {
  AccessDenied_AttemptedToReadFormObject: "Attemped to read form object",
  AccessDenied_AttemptToCreateForm: "Attempted to create a Form",
  AccessDenied_AttemptToDeleteForm: "Attempted to delete Form",
  AccessDenied_AttemptToUnarchiveForm: "Attempted to unarchive form",
  AccessDenied_AttemptToPublishForm: "Attempted to publish form",
  AccessDenied_AttemptToUpdateForm: "Attempted to update Form",
  AccessDenied_AttemptToUpdateFormJson: "Attempted to update form jsonConfig",
  AccessDenied_AttemptToGetFormJson: "Attempted to get form jsonConfig",
  AccessDenied_AttemptToUpdateSecurityAttribute:
    "Attempted to update security attribute",
  AccessDenied_AttemptToUpdateClosingDate:
    "Attempted to update closing date for Form",
  AccessDenied_AttemptToUpdateEmailNotifications:
    "Attempted to update email notifications",
  AccessDenied_AttemptToCloneFormNoEdit:
    "Attempted to clone Form - missing edit permission",
  AccessDenied_AttemptToCloneFormNoCreate:
    "Attempted to clone Form - missing create permission",
  AccessDenied_AttemptToSetDeliveryToVault:
    "Attempted to set Delivery Option to the Vault",
  AccessDenied_AttemptToSetAssignedUsers:
    "Attempted to update assigned users for form",
  AccessDenied_AttemptToRemoveAssignedUser:
    "Attempted to remove assigned user for form",
  AccessDenied_AttemptToListAssignedUsers:
    "Attempted to retrieve users associated with Form",
  AccessDenied_AttemptToSetSaveAndResume: "Attempted to set save and resume",
  AccessDenied_AttemptToSetFormPurpose: "Attempted to set form purpose",
  AccessDenied_AttempttoAccessAllSystemForms:
    "Attempted to access all System Forms",
  AccessDenied_IdentifyProblemResponse:
    "Attempted to identify problem response without form ownership",
  AccessDenied_IdentifiedProblemResponse:
    "Identified problem response for form ${formId}",
  AccessDenied_AttemptToModifyPrivilege:
    "Attempted to modify privilege on user ${userId}",
  AccessDenied_CancelInvitation:
    "User ${userId} does not have permission to cancel invitation",
  AccessDenied_NoInvitePermission:
    "User ${userId} does not have permission to invite user",
  AccessDenied_AttemptedToGetUserEmails: "Attempted to get users emails",
  AccessDenied_AttemptedToListUsers: "Attempted to list users",
  AccessDenied_AttemptedToGetUserById: "Attempted to get user by id ${id}",
  AccessDenied_AttemptedToUpdateUserActiveStatus:
    "Attempted to update user ${targetUserId} status",
  AccessDenied_AttemptToAccessUnprocessedSubmissions:
    "Attempted to get unprocessed submissions for user ${userId}",
  AccessDenied_AttemptToCheckResponseStatus:
    "Attempted to check response status for form ${formID}",
  AccessDenied_AttemptToListResponses:
    "Attempted to list responses for form ${formID}",
  AccessDenied_AttemptToRetrieveResponse:
    "Attempted to retrieve response for form ${formID}",
  AccessDenied_AttemptToDeleteResponses:
    "Attempted to delete responses for form ${formID}",
  AccessDenied_AttemptToConfirmResponses:
    "Attempted to confirm response for form ${formID}",
  AccessDenied_AttemptToAddNoteToUser:
    "Attempted to add note to user ${userId}",
  PasswordAttemptsExceeded:
    "Password attempts exceeded for ${sanitizedUsername}",
  MFAAttemptsExceeded: "2FA attempts exceeded for ${sanitizedEmail}",
  AccessDenied_AttemptToCreateSecurityAnswers:
    "Attempted to create security answers",
  AccessDenied_AttemptToUpdateSecurityAnswers:
    "Attempted to update security answers",
  // Feature Flag Auth
  AccessDenied_AttemptToEnableFlag: "Attempted to enable flag ${flagKey}",
  AccessDenied_AttemptToDisableFlag: "Attempted to disable flag ${flagKey}",
  // App Setting Auth
  AccessDenied_AttemptToListAllSettings: "Attempted to list all Settings",
  AccessDenied_AttemptToListFullAppSettings:
    "Attempted to list full app Setting",
  AccessDenied_AttemptToUpdateSetting: "Attempted to update setting",
  AccessDenied_AttemptToDeleteSetting: "Attempted to delete setting",
  AccessDenied_AttemptToCreateSetting: "Attempted to create setting",
} as const;

export type AuditLogAccessDeniedDetails =
  (typeof AuditLogAccessDeniedDetails)[keyof typeof AuditLogAccessDeniedDetails];

type AuditAccessDeniedParamsMap = {
  [AuditLogAccessDeniedDetails.AccessDenied_IdentifiedProblemResponse]: {
    formId: string;
  };
  [AuditLogAccessDeniedDetails.AccessDenied_AttemptToModifyPrivilege]: {
    userId: string;
  };
  [AuditLogAccessDeniedDetails.AccessDenied_CancelInvitation]: {
    userId: string;
  };
  [AuditLogAccessDeniedDetails.AccessDenied_NoInvitePermission]: {
    userId: string;
  };
  [AuditLogAccessDeniedDetails.AccessDenied_AttemptedToGetUserById]: {
    id: string;
  };
  [AuditLogAccessDeniedDetails.AccessDenied_AttemptedToUpdateUserActiveStatus]: {
    targetUserId: string;
  };
  [AuditLogAccessDeniedDetails.AccessDenied_AttemptToAccessUnprocessedSubmissions]: {
    userId: string;
  };
  [AuditLogAccessDeniedDetails.AccessDenied_AttemptToCheckResponseStatus]: {
    formID: string;
  };
  [AuditLogAccessDeniedDetails.AccessDenied_AttemptToListResponses]: {
    formID: string;
  };
  [AuditLogAccessDeniedDetails.AccessDenied_AttemptToRetrieveResponse]: {
    formID: string;
  };
  [AuditLogAccessDeniedDetails.AccessDenied_AttemptToDeleteResponses]: {
    formID: string;
  };
  [AuditLogAccessDeniedDetails.AccessDenied_AttemptToConfirmResponses]: {
    formID: string;
  };
  [AuditLogAccessDeniedDetails.AccessDenied_AttemptToAddNoteToUser]: {
    userId: string;
  };
  [AuditLogAccessDeniedDetails.PasswordAttemptsExceeded]: {
    sanitizedUsername: string;
  };
  [AuditLogAccessDeniedDetails.MFAAttemptsExceeded]: { sanitizedEmail: string };
  [AuditLogAccessDeniedDetails.AccessDenied_AttemptToEnableFlag]: {
    flagKey: string;
  };
  [AuditLogAccessDeniedDetails.AccessDenied_AttemptToDisableFlag]: {
    flagKey: string;
  };
};

type AllAuditParams = {
  [
    K in AuditLogDetails | AuditLogAccessDeniedDetails
  ]: K extends keyof AuditDetailsParams
    ? AuditDetailsParams[K]
    : K extends keyof AuditAccessDeniedParamsMap
      ? AuditAccessDeniedParamsMap[K]
      : never;
};

export const _getUsersEmails = async (
  formId: string,
  userIds: string[],
): Promise<{ id: string; email: string }[]> => {
  await authorization.canViewForm(formId).catch((e) => {
    if (e instanceof AccessControlError) {
      logEvent(
        e.user.id,
        { type: "User" },
        "AccessDenied",
        AuditLogAccessDeniedDetails.AccessDenied_AttemptedToGetUserEmails,
      );
    }
    throw e;
  });

  return prisma.user.findMany({
    where: {
      id: {
        in: userIds,
      },
    },
    select: {
      id: true,
      email: true,
    },
  });
};

let queueUrlRef: string | null = null;

const getQueueURL = async () => {
  if (!queueUrlRef) {
    if (process.env.AUDIT_LOG_QUEUE_URL) {
      queueUrlRef = process.env.AUDIT_LOG_QUEUE_URL;
    } else {
      const data = await sqsClient.send(
        new GetQueueUrlCommand({
          QueueName: "audit_log_queue",
        }),
      );
      queueUrlRef = data.QueueUrl ?? null;
    }
  }

  return queueUrlRef;
};

const resolveDescription = (
  description?: AuditLogDetails | AuditLogAccessDeniedDetails,
  descriptionParams?: Record<string, string>,
) => {
  if (!description) return undefined;
  const paramsJson = JSON.stringify({
    eventDesc: description,
    ...descriptionParams,
  });
  return paramsJson;
};

export const logEvent = async <
  T extends keyof AllAuditParams | undefined = undefined,
>(
  userId: string,
  subject: { type: keyof typeof AuditSubjectType; id?: string },
  event: AuditLogEvent,
  ...args: T extends keyof AllAuditParams
    ? AllAuditParams[T] extends never
      ? [description: T]
      : [description: T, descriptionParams: AllAuditParams[T]]
    : []
): Promise<void> => {
  const description = args[0] as
    AuditLogDetails | AuditLogAccessDeniedDetails | undefined;
  const descriptionParams = args[1] as Record<string, string> | undefined;
  const descriptionFinal = resolveDescription(description, descriptionParams);

  const clientIp = await getClientIp();

  const auditLog = JSON.stringify({
    userId,
    event,
    timestamp: Date.now(),
    subject,
    description: descriptionFinal,
    clientIp,
  });

  try {
    const queueUrl = await getQueueURL();
    if (!queueUrl) throw new Error("Audit Log Queue not connected");
    await sqsClient.send(
      new SendMessageCommand({
        MessageBody: auditLog,
        QueueUrl: queueUrl,
      }),
    );
  } catch (e) {
    // Only log the error in Production environment.
    if (
      process.env.NODE_ENV === "development" ||
      process.env.APP_ENV === "test"
    )
      return logMessage.info(`AuditLog:${auditLog}`);

    logMessage.error("ERROR with Audit Logging");
    logMessage.error(e as Error);
    // Ensure the audit event is not lost by sending to console
    logMessage.warn(`AuditLog:${auditLog}`);
  }
};

const MAX_BATCH_GET_KEYS = 100;

const chunkKeys = <T>(items: T[], size: number): T[][] => {
  const chunks: T[][] = [];

  for (let index = 0; index < items.length; index += size) {
    chunks.push(items.slice(index, index + size));
  }

  return chunks;
};

export const retrieveAuditLogs = async (
  keys: Array<Record<string, string>>,
) => {
  const maxRetries = 3;
  const auditLogs: Array<{
    UserID: string;
    Event: string;
    TimeStamp: number;
    Description: string;
    Subject: string;
  }> = [];

  const keyChunks = chunkKeys(
    keys.map((event) => ({
      UserID: event.UserID,
      "Event#SubjectID#TimeStamp": event["Event#SubjectID#TimeStamp"],
    })),
    MAX_BATCH_GET_KEYS,
  );

  for (const keyChunk of keyChunks) {
    let retries = 0;
    let pendingKeys = keyChunk;

    while (pendingKeys.length > 0) {
      const batchRequest = new BatchGetCommand({
        RequestItems: {
          AuditLogs: {
            Keys: pendingKeys,
          },
        },
      });

      // eslint-disable-next-line no-await-in-loop -- Intentional retry logic
      const data: BatchGetCommandOutput =
        await dynamoDBDocumentClient.send(batchRequest);

      auditLogs.push(
        ...(data.Responses?.AuditLogs?.map(
          (item: Record<string, string | number>) => ({
            UserID: item.UserID as string,
            Event: item.Event as string,
            TimeStamp: item.TimeStamp as number,
            Description: item.Description as string,
            Subject: item.Subject as string,
          }),
        ) ?? []),
      );

      const unprocessedKeys = data.UnprocessedKeys?.AuditLogs?.Keys as
        | Array<{ UserID: string; "Event#SubjectID#TimeStamp": string }>
        | undefined;

      if (!unprocessedKeys || unprocessedKeys.length === 0) {
        break;
      }

      if (retries >= maxRetries) {
        break;
      }

      retries++;
      pendingKeys = unprocessedKeys;
      // eslint-disable-next-line no-await-in-loop -- Intentional retry logic with delay
      await delay(200);
    }
  }

  return auditLogs;
};

export const retrieveEvents = async (
  query: QueryCommandInput,
  options?: {
    filter?: string[];
    mapUserEmail?: boolean;
  },
) => {
  const request = new QueryCommand(query);

  const response = (await dynamoDBDocumentClient.send(
    request,
  )) as QueryCommandOutput;
  const { Items: eventsIndex, Count: eventsIndexCount } = response;

  if (eventsIndexCount === 0 || eventsIndex === undefined) {
    return [];
  }
  let eventItems = await retrieveAuditLogs(eventsIndex);

  if (options?.filter) {
    eventItems = eventItems.filter(
      (event) => !options.filter?.includes(event.Event),
    );
  }

  if (options?.mapUserEmail) {
    const userIds = Array.from(
      new Set(eventItems.map((event) => event.UserID)),
    );
    if (userIds.length === 0) {
      return [];
    }

    const formId = eventItems[0]?.Subject.split("#")[1];
    if (formId === undefined) {
      return [];
    }
    const users = await _getUsersEmails(formId, userIds);

    eventItems.forEach((event) => {
      event.UserID =
        users.find((user) => user.id === event.UserID)?.email || "Unknown User";
    });
  }

  return eventItems
    .map((record) => {
      return {
        userId: record.UserID,
        event: record.Event,
        timestamp: record.TimeStamp,
        description: record.Description,
        subject: record.Subject,
      };
    })
    .sort((a, b) => {
      return b.timestamp - a.timestamp;
    });
};
