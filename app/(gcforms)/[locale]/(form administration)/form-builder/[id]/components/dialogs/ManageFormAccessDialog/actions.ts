"use server";

import { AuthenticatedAction } from "@lib/actions";
import { prisma } from "@gcforms/database";
import { TemplateUser } from "./types";
import { AccessControlError } from "@lib/auth/errors";
import {
  InvalidDomainError,
  MismatchedEmailDomainError,
  TemplateNotFoundError,
  UserAlreadyHasAccessError,
} from "@lib/invitations/exceptions";
import { removeAssignedUserFromTemplate } from "@lib/templates/mutations/removeAssignedUserFromTemplate";
import { getTemplateWithAssignedUsers } from "@lib/templates/queries/getTemplateWithAssignedUsers";
import { serverTranslation } from "@i18n";
import { logMessage } from "@lib/logger";
import { inviteUserByEmail } from "@lib/invitations/inviteUserByEmail";
import { cancelInvitation as cancelInvitationAction } from "@lib/invitations/cancelInvitation";

export const sendInvitation = AuthenticatedAction(
  async (_, emails: string[], templateId: string, message: string, language: string) => {
    const { t } = await serverTranslation("manage-form-access", { lang: language });

    const errors: string[] = [];

    const invites = emails.map(async (email) => {
      try {
        await inviteUserByEmail(email, templateId, message);
      } catch (e) {
        if (e instanceof UserAlreadyHasAccessError) {
          errors.push(t("userAlreadyHasAccess", { email }));
        }
        if (e instanceof MismatchedEmailDomainError) {
          errors.push(t("emailDomainMismatch", { email }));
        }
        if (e instanceof InvalidDomainError) {
          errors.push(t("invalidEmail", { email }));
        }
        if (e instanceof TemplateNotFoundError) {
          errors.push(t("templateNotFound", { templateId }));
          throw e; // stop processing other emails
        }
        if (e instanceof AccessControlError) {
          errors.push(t("accessControlError"));
          throw e; // stop processing other emails
        }
        logMessage.error(`Invitation failed: ${JSON.stringify(e)}`);
        errors.push(t("invitationFailed", { email }));
      }
    });

    try {
      await Promise.allSettled(invites);
    } catch {
      return {
        success: false,
        errors,
      };
    }

    if (errors.length) {
      return {
        success: false,
        errors,
      };
    }

    return {
      success: true,
    };
  }
);

export const removeUserFromForm = AuthenticatedAction(async (_, userId: string, formId: string) => {
  try {
    await removeAssignedUserFromTemplate(formId, userId);
    return {
      success: true,
      message: "User removed",
    };
  } catch {
    return {
      success: false,
      message: "Failed to remove user",
    };
  }
});

export const getTemplateUsers = AuthenticatedAction(async (_, formId: string) => {
  const template = await getTemplateWithAssignedUsers(formId);

  if (!template) {
    throw new TemplateNotFoundError();
  }

  const invitations = await prisma.invitation.findMany({
    where: {
      templateId: formId,
    },
    select: {
      id: true,
      email: true,
      expires: true,
    },
  });

  const combinedUsers = [
    ...(template.users.map((user) => ({ ...user })) || []),
    ...invitations.map((invitation) => ({
      id: invitation.id,
      email: invitation.email,
      expired: new Date(invitation.expires) < new Date(),
    })),
  ];

  return combinedUsers as TemplateUser[];
});

export const cancelInvitation = AuthenticatedAction(async (_, id: string) => {
  await cancelInvitationAction(id);
});
