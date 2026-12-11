import { prisma } from "@gcforms/database";
import { InvitationNotFoundError, UserNotFoundError } from "./exceptions";
import { getUser } from "@lib/users";
import { AuditLogDetails, logEvent, AuditLogEvent } from "@lib/auditLogs";
import { getAbility } from "@lib/privileges";
import { logMessage } from "@lib/logger";
import { AccessControlError } from "@lib/auth/errors";
import { invalidateTemplateEditLockUserCountCache } from "@lib/editLocks";

/**
 * Decline an invitation
 *
 * @param invitationId
 * @returns
 */
export const declineInvitation = async (invitationId: string) => {
  const invitation = await prisma.invitation.findUnique({
    where: {
      id: invitationId,
    },
  });

  if (!invitation) {
    throw new InvitationNotFoundError();
  }
  const ability = await getAbility();

  const user = await getUser(ability.user.id).catch(() => {
    throw new UserNotFoundError();
  });

  // Ensures the logged in user is the user that was invited
  if (ability.user.id !== invitation.id) {
    throw new AccessControlError(
      ability.user.id,
      "You do not have permission to decline this invitation"
    );
  }

  await _deleteInvitation(invitationId).catch((e) => {
    logMessage.error(`Error deleting invitation: ${e}`);
    throw e;
  });

  await invalidateTemplateEditLockUserCountCache(invitation.templateId);

  logEvent(
    ability.user.id,
    { type: "Form", id: invitation.templateId },
    AuditLogEvent.InvitationDeclined,
    AuditLogDetails.DeclinedInvitation,
    { userEmail: user.email }
  );
};

/**
 * Delete an invitation
 *
 * @param id
 */
const _deleteInvitation = async (id: string) => {
  await prisma.invitation.delete({
    where: {
      id,
    },
  });
};
