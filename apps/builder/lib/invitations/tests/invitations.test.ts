import type { Mock, MockedFunction } from "vitest";
import { prismaMock } from "@testUtils";
import { mockAuthorizationPass, mockGetAbility } from "@lib/tests/helpers/authorization";
import { getUser } from "@lib/users";
import { getTemplateWithAssignedUsers } from "@lib/templates/queries/getTemplateWithAssignedUsers";
import { sendDefaultEmail } from "@lib/integration/notifyConnector";
import {
  InvalidDomainError,
  InvitationIsExpiredError,
  InvitationNotFoundError,
  MismatchedEmailDomainError,
  TemplateNotFoundError,
  UserAlreadyHasAccessError,
  UserNotFoundError,
} from "../exceptions";
import { inviteToFormsEmailTemplate } from "../emailTemplates/inviteToFormsEmailTemplate";
import { inviteToCollaborateEmailTemplate } from "../emailTemplates/inviteToCollaborateEmailTemplate";
import { mockAppUser } from "./fixtures/AppUser";
import { mockTemplateWithUsers } from "./fixtures/TemplateWithUsers";
import { mockInvitation } from "./fixtures/Invitation";
import { mockUser } from "./fixtures/User";
import { ownerAddedEmailTemplate } from "../emailTemplates/ownerAddedEmailTemplate";
import { inviteUserByEmail } from "../inviteUserByEmail";
import { acceptInvitation } from "../acceptInvitation";
import { cancelInvitation } from "../cancelInvitation";
import { declineInvitation } from "../declineInvitation";
import { logEvent } from "@lib/auditLogs";
import { mockTemplate } from "./fixtures/Template";
import { invalidateTemplateEditLockUserCountCache } from "@lib/editLocks";
vi.mock("@root/../../packages/auth/src/authorization/privileges");
vi.mock("@lib/integration/notifyConnector");
vi.mock("@lib/logger");
vi.mock("@lib/users");
vi.mock("@lib/templates/queries/getTemplateWithAssignedUsers", () => ({
  getTemplateWithAssignedUsers: vi.fn(),
}));
vi.mock("@lib/editLocks", () => ({
  invalidateTemplateEditLockUserCountCache: vi.fn(),
}));
vi.mock("@lib/invitations/emailTemplates/inviteToFormsEmailTemplate");
vi.mock("@lib/invitations/emailTemplates/inviteToCollaborateEmailTemplate");
vi.mock("@lib/invitations/emailTemplates/ownerAddedEmailTemplate");

vi.mock("@lib/auditLogs", async () => {
  const __actual0 = await vi.importActual<typeof import("@lib/auditLogs")>("@lib/auditLogs");
  return {
    logEvent: vi.fn(),
    AuditLogDetails: __actual0.AuditLogDetails,
    AuditLogEvent: __actual0.AuditLogEvent,
    AuditLogAccessDeniedDetails: __actual0.AuditLogAccessDeniedDetails,
  };
});

const userId = "test-user-id";
vi.mock("@lib/origin", () => ({
  getOrigin: vi.fn().mockReturnValue("http://localhost:3000"),
}));

describe("Invitations", () => {
  beforeEach(() => {
    mockAuthorizationPass(userId);
    vi.clearAllMocks();
  });

  describe("inviteUserByEmail", () => {
    it("should throw UserAlreadyHasAccessError if user already has access", async () => {
      (getUser as MockedFunction<typeof getUser>).mockResolvedValue(mockAppUser());

      (
        getTemplateWithAssignedUsers as MockedFunction<typeof getTemplateWithAssignedUsers>
      ).mockResolvedValue(mockTemplateWithUsers());

      await expect(inviteUserByEmail("test@cds-snc.ca", "form-id", "message")).rejects.toThrow(
        UserAlreadyHasAccessError
      );
    });

    it("should throw MismatchedEmailDomainError if email domain does not match sender's domain", async () => {
      (getUser as MockedFunction<typeof getUser>).mockResolvedValue(
        mockAppUser({
          email: "test@cds-snc.ca",
        })
      );

      (
        getTemplateWithAssignedUsers as MockedFunction<typeof getTemplateWithAssignedUsers>
      ).mockResolvedValue(mockTemplateWithUsers());

      await expect(
        inviteUserByEmail("test@servicecanada.gc.ca", "form-id", "message")
      ).rejects.toThrow(MismatchedEmailDomainError);
    });

    it("should throw invalidDomainError if email is not a valid government email", async () => {
      (getUser as MockedFunction<typeof getUser>).mockResolvedValue(mockAppUser());

      (
        getTemplateWithAssignedUsers as MockedFunction<typeof getTemplateWithAssignedUsers>
      ).mockResolvedValue(mockTemplateWithUsers());

      await expect(inviteUserByEmail("test@notagovdomain", "form-id", "message")).rejects.toThrow(
        InvalidDomainError
      );
    });

    it("should throw TemplateNotFoundError if template is not found", async () => {
      (
        getTemplateWithAssignedUsers as MockedFunction<typeof getTemplateWithAssignedUsers>
      ).mockResolvedValue(null);
      (getUser as MockedFunction<typeof getUser>).mockResolvedValue(mockAppUser());

      await expect(inviteUserByEmail("test@example.com", "form-id", "message")).rejects.toThrow(
        TemplateNotFoundError
      );
    });

    it("should invite a user who doesn't have a Forms account", async () => {
      (getUser as MockedFunction<typeof getUser>).mockResolvedValueOnce(
        mockAppUser({
          email: "sender@cds-snc.ca",
          name: "sender",
        })
      ); // sender

      (
        getTemplateWithAssignedUsers as MockedFunction<typeof getTemplateWithAssignedUsers>
      ).mockResolvedValueOnce(mockTemplateWithUsers());

      prismaMock.invitation.create.mockResolvedValueOnce(
        mockInvitation({
          email: "invited@cds-snc.ca",
        })
      );

      // invitee does not have an account
      (prismaMock.user.findFirst as Mock).mockResolvedValueOnce(null);

      // Previous invitation does not exist
      (prismaMock.invitation.findFirst as Mock).mockResolvedValue(null);

      (inviteToFormsEmailTemplate as Mock).mockReturnValue("email contents");

      await inviteUserByEmail("invited@cds-snc.ca", "form-id", "message");

      expect(prismaMock.invitation.create).toHaveBeenCalledTimes(1);

      expect(inviteToFormsEmailTemplate).toHaveBeenCalledTimes(1);
      expect(inviteToFormsEmailTemplate).toHaveBeenCalledWith(
        "sender",
        "message",
        expect.stringContaining("register"),
        expect.stringContaining("register")
      );

      expect(sendDefaultEmail).toHaveBeenCalledTimes(1);
      expect(sendDefaultEmail).toHaveBeenCalledWith({
        to: ["invited@cds-snc.ca"],
        subject: "Invitation to access form | Invitation pour accéder au formulaire",
        body: "email contents",
      });
      expect(invalidateTemplateEditLockUserCountCache).toHaveBeenCalledWith("form-id");
    });

    it("should invite a user who already has an account", async () => {
      (getUser as MockedFunction<typeof getUser>).mockResolvedValueOnce(
        mockAppUser({
          email: "sender@cds-snc.ca",
          name: "sender",
        })
      ); // sender

      (
        getTemplateWithAssignedUsers as MockedFunction<typeof getTemplateWithAssignedUsers>
      ).mockResolvedValueOnce(mockTemplateWithUsers());

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (prismaMock.invitation.create as MockedFunction<any>).mockResolvedValueOnce(
        mockInvitation({
          email: "invited@cds-snc.ca",
        })
      );

      // invitee does not have an account
      prismaMock.user.findFirst.mockResolvedValueOnce(mockUser());

      // Previous invitation does not exist
      (prismaMock.invitation.findFirst as Mock).mockResolvedValue(null);

      (
        inviteToCollaborateEmailTemplate as MockedFunction<typeof inviteToCollaborateEmailTemplate>
      ).mockReturnValue("email contents");

      await inviteUserByEmail("invited@cds-snc.ca", "form-id", "message");

      expect(prismaMock.invitation.create).toHaveBeenCalledTimes(1);
      expect(inviteToCollaborateEmailTemplate).toHaveBeenCalledTimes(1);
      expect(inviteToCollaborateEmailTemplate).toHaveBeenCalledWith(
        "sender",
        "message",
        "form-name",
        "form-name",
        expect.stringContaining("forms"),
        expect.stringContaining("forms")
      );
      expect(sendDefaultEmail).toHaveBeenCalledTimes(1);
      expect(sendDefaultEmail).toHaveBeenCalledWith({
        to: ["invited@cds-snc.ca"],
        subject: "Invitation to access form | Invitation pour accéder au formulaire",
        body: "email contents",
      });
      expect(invalidateTemplateEditLockUserCountCache).toHaveBeenCalledWith("form-id");
    });

    it("should reinvite a user whose invitation has expired", async () => {
      (getUser as MockedFunction<typeof getUser>).mockResolvedValueOnce({
        id: "1",
        email: "sender@cds-snc.ca",
        name: "sender",
        privileges: [],
        active: true,
        notes: null,
        createdAt: new Date(),
      }); // sender

      // Mock out invitation delete
      (prismaMock.invitation.delete as Mock).mockResolvedValue(null);

      (
        getTemplateWithAssignedUsers as MockedFunction<typeof getTemplateWithAssignedUsers>
      ).mockResolvedValueOnce({
        formRecord: {
          id: "form-id",
          name: "form-name",
          isPublished: false,
          securityAttribute: "Unclassified",
          form: {
            titleEn: "form-name",
            titleFr: "form-name",
            layout: [],
            elements: [],
          },
        },
        users: [],
      });

      const expires = new Date();
      expires.setDate(expires.getDate() - 7);
      prismaMock.invitation.findFirst.mockResolvedValueOnce(mockInvitation({ expires })); // expired invitation

      prismaMock.invitation.create.mockResolvedValueOnce(
        mockInvitation({
          id: "new-invitation-id",
          email: "invited2@cds-snc.ca",
        })
      );

      // invitee does not have an account
      prismaMock.user.findFirst.mockResolvedValueOnce(null);

      // Previous invitation does not exist
      (prismaMock.invitation.findFirst as Mock).mockResolvedValue(null);

      (
        inviteToFormsEmailTemplate as MockedFunction<typeof inviteToFormsEmailTemplate>
      ).mockReturnValue("email contents");

      await inviteUserByEmail("invited2@cds-snc.ca", "form-id", "message");

      expect(prismaMock.invitation.delete).toHaveBeenCalledTimes(1); // delete expired
      expect(prismaMock.invitation.delete).toHaveBeenCalledWith({ where: { id: "invitation-id" } });

      expect(prismaMock.invitation.create).toHaveBeenCalledTimes(1); // create new
      expect(inviteToFormsEmailTemplate).toHaveBeenCalledTimes(1);
      expect(inviteToFormsEmailTemplate).toHaveBeenCalledWith(
        "sender",
        "message",
        expect.stringContaining("register"),
        expect.stringContaining("register")
      );
      expect(sendDefaultEmail).toHaveBeenCalledTimes(1);
      expect(sendDefaultEmail).toHaveBeenCalledWith({
        to: ["invited2@cds-snc.ca"],
        subject: "Invitation to access form | Invitation pour accéder au formulaire",
        body: "email contents",
      });
      expect(invalidateTemplateEditLockUserCountCache).toHaveBeenCalledWith("form-id");
    });
  });

  describe("acceptInvitation", () => {
    it("should throw InvitationNotFoundError if invitation is not found", async () => {
      prismaMock.invitation.findUnique.mockResolvedValue(null);
      await expect(acceptInvitation("invitation-id")).rejects.toThrow(InvitationNotFoundError);
    });

    it("should throw InvitationIsExpiredError if invitation is expired", async () => {
      prismaMock.invitation.findUnique.mockResolvedValue(
        mockInvitation({
          id: "invitation-id",
          email: "test@example.com",
          expires: new Date(Date.now() - 10000),
        })
      );
      await expect(acceptInvitation("invitation-id")).rejects.toThrow(InvitationIsExpiredError);
    });

    it("should accept an invitation", async () => {
      mockGetAbility("invited-user-id");

      prismaMock.invitation.findUnique.mockResolvedValueOnce(
        mockInvitation({
          id: "invitation-id",
          email: "invited@cds-snc.ca",
          expires: new Date(Date.now() + 10000),
          templateId: "template-id",
          invitedBy: "invited-user-id",
        })
      ); // invitation not expired

      prismaMock.user.findFirst.mockResolvedValueOnce(
        mockUser({
          id: "invited-user-id",
          name: "test user",
          email: "invited@cds-snc.ca",
        })
      ); // user exists

      prismaMock.template.findUnique.mockResolvedValueOnce(mockTemplate()); // template exists

      prismaMock.template.update.mockResolvedValueOnce(
        mockTemplate({
          id: "template-id",
          name: "template-name",
          users: [
            { id: "user-id-1", email: "owner1@cds-snc.ca", name: "owner 1" },
            { id: "user-id-2", email: "owner2@cds-snc.ca", name: "owner 2" },
          ],
        })
      );

      (ownerAddedEmailTemplate as MockedFunction<typeof ownerAddedEmailTemplate>).mockReturnValue(
        "email contents"
      );

      await acceptInvitation("invitation-id");

      // Delete the invitation
      expect(prismaMock.invitation.delete).toHaveBeenCalledWith({
        where: { id: "invitation-id" },
      });
      expect(invalidateTemplateEditLockUserCountCache).toHaveBeenCalledWith("template-id");

      // Log event
      expect(logEvent).toHaveBeenCalledWith(
        "invited-user-id",
        { id: "template-id", type: "Form" },
        "InvitationAccepted",
        "AcceptedInvitation",
        { userEmail: "invited@cds-snc.ca" }
      );

      // @TODO: these tests need to move to templates.test.ts
      // Retrieve the template with owners
      // expect(prisma.template.update).toHaveBeenCalledWith({
      //   where: { id: "template-id" },
      //   data: {
      //     users: {
      //       connect: { id: "invited-user-id" },
      //     },
      //   },
      // });
      // Notify existing owners
      // expect(ownerAddedNotification).toHaveBeenCalled();
      // expect(sendEmail).toHaveBeenCalledTimes(2);
      // expect(sendEmail).toHaveBeenCalledWith("owner1@cds-snc.ca", expect.any(Object));
      // expect(sendEmail).toHaveBeenCalledWith("owner2@cds-snc.ca", expect.any(Object));
    });
  });

  describe("cancelInvitation", () => {
    it("should cancel an invitation", async () => {
      mockAuthorizationPass("user-id");

      prismaMock.invitation.findUnique.mockResolvedValue(
        mockInvitation({
          id: "invitation-id",
          email: "test@example.com",
          templateId: "template-id",
        })
      );

      (
        getTemplateWithAssignedUsers as MockedFunction<typeof getTemplateWithAssignedUsers>
      ).mockResolvedValue(
        mockTemplateWithUsers({
          users: [
            {
              id: "user-id",
              name: "test",
              email: "test@cds-snc.ca",
            },
          ],
        })
      );

      await cancelInvitation("invitation-id");

      expect(prismaMock.invitation.delete).toHaveBeenCalledWith({
        where: { id: "invitation-id" },
      });
      expect(invalidateTemplateEditLockUserCountCache).toHaveBeenCalledWith("template-id");
    });

    it("should throw InvitationNotFoundError if invitation is not found", async () => {
      prismaMock.invitation.findUnique.mockResolvedValue(null);

      await expect(cancelInvitation("invitation-id")).rejects.toThrow(InvitationNotFoundError);
    });
  });

  describe("declineInvitation", () => {
    it("should decline an invitation", async () => {
      mockGetAbility("test-user-id");
      prismaMock.invitation.findUnique.mockResolvedValue(
        mockInvitation({
          id: "invitation-id",
          email: "test@cds-snc.ca",
        })
      );
      (getUser as MockedFunction<typeof getUser>).mockResolvedValue(mockAppUser());

      await declineInvitation("invitation-id");

      expect(prismaMock.invitation.delete).toHaveBeenCalled();
      expect(invalidateTemplateEditLockUserCountCache).toHaveBeenCalledWith("template-id");
    });

    it("should throw InvitationNotFoundError if invitation is not found", async () => {
      prismaMock.invitation.findUnique.mockResolvedValueOnce(null);

      await expect(declineInvitation("invitation-id")).rejects.toThrow(InvitationNotFoundError);
    });

    it("should throw UserNotFoundError if user is not found", async () => {
      prismaMock.invitation.findUnique.mockResolvedValueOnce(
        mockInvitation({
          id: "invitation-id",
          email: "test@example.com",
        })
      );

      (getUser as Mock).mockRejectedValueOnce(new UserNotFoundError());

      await expect(declineInvitation("invitation-id")).rejects.toThrow(UserNotFoundError);
    });
  });
});
