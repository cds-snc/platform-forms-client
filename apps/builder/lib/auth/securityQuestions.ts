import { createSecurityQuestionService } from "@gcforms/auth/securityQuestions";
import { authorization } from "@lib/privileges";
import { AccessControlError } from "./errors";
import { AuditLogAccessDeniedDetails, logEvent } from "@lib/auditLogs";

export const { createSecurityAnswers, updateSecurityAnswer } = createSecurityQuestionService({
  authorizeUpdate: (operation) =>
    authorization.canUpdateSecurityQuestions().catch((error) => {
      if (error instanceof AccessControlError) {
        logEvent(
          error.user.id,
          { type: "User" },
          "AccessDenied",
          operation === "create"
            ? AuditLogAccessDeniedDetails.AccessDenied_AttemptToCreateSecurityAnswers
            : AuditLogAccessDeniedDetails.AccessDenied_AttemptToUpdateSecurityAnswers
        );
      }
      throw error;
    }),
  onChange(userId, event) {
    logEvent(userId, { type: "User" }, event);
  },
});
