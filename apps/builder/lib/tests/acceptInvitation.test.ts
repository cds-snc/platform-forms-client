import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@gcforms/database", () => ({
  prisma: {
    invitation: {
      findUnique: vi.fn(),
      delete: vi.fn(),
    },
    user: {
      findFirst: vi.fn(),
    },
    template: {
      findUnique: vi.fn(),
      update: vi.fn(),
    },
  },
}));

vi.mock("@root/../../packages/auth/src/authorization/privileges", () => ({
  getAbility: vi.fn(),
}));

vi.mock("@lib/auditLogs", () => ({
  AuditLogDetails: {
    AcceptedInvitation: "AcceptedInvitation",
  },
  AuditLogEvent: {
    InvitationAccepted: "InvitationAccepted",
  },
  logEvent: vi.fn(),
}));

vi.mock("@lib/templates/internal/notifications", () => ({
  notifyOwnerAdded: vi.fn(),
}));

vi.mock("@lib/logger", () => ({
  logMessage: {
    error: vi.fn(),
  },
}));

vi.mock("@lib/editLocks", () => ({
  invalidateTemplateEditLockUserCountCache: vi.fn(),
}));

import { prisma } from "@gcforms/database";
import { invalidateTemplateEditLockUserCountCache } from "@lib/editLocks";
import { acceptInvitation } from "@lib/invitations/acceptInvitation";
import { mockGetAbility } from "@lib/tests/helpers/authorization";

type TemplateFindUniqueResult = Awaited<ReturnType<typeof prisma.template.findUnique>>;
type TemplateUpdateResult = Awaited<ReturnType<typeof prisma.template.update>>;

describe("acceptInvitation", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    vi.mocked(prisma.invitation.findUnique).mockResolvedValue({
      id: "invitation-1",
      templateId: "form-1",
      email: "owner.two@example.com",
      expires: new Date("2099-01-01T00:00:00.000Z"),
      invitedBy: "user-1",
    });

    vi.mocked(prisma.user.findFirst).mockResolvedValue({
      id: "user-2",
      name: "Owner Two",
      email: "owner.two@example.com",
      image: null,
      emailVerified: null,
      lastLogin: new Date(),
      active: true,
      notes: null,
      createdAt: new Date(),
    });

    vi.mocked(prisma.template.findUnique).mockResolvedValue({
      id: "form-1",
      created_at: new Date(),
      updated_at: new Date(),
      name: "Test Form",
      jsonConfig: {},
      isPublished: false,
      currentPublishedVersionId: null,
      currentDraftVersionId: null,
      lastEditedByUserId: null,
      securityAttribute: "Unclassified",
      formPurpose: "test",
      publishReason: "",
      publishFormType: "",
      publishDesc: "",
      saveAndResume: false,
      notificationsInterval: null,
      bearerToken: null,
      ttl: null,
      closingDate: null,
      closedDetails: null,
    } as TemplateFindUniqueResult);

    vi.mocked(prisma.template.update).mockResolvedValue({
      jsonConfig: {},
      users: [{ id: "user-2", email: "owner.two@example.com" }],
    } as unknown as TemplateUpdateResult);

    vi.mocked(prisma.invitation.delete).mockResolvedValue({
      id: "invitation-1",
      templateId: "form-1",
      email: "owner.two@example.com",
      expires: new Date("2099-01-01T00:00:00.000Z"),
      invitedBy: "user-1",
    });

    mockGetAbility("user-2", "owner.two@example.com");
  });

  it("invalidates the edit-lock user count cache after assigning the invited user", async () => {
    await acceptInvitation("invitation-1");

    expect(invalidateTemplateEditLockUserCountCache).toHaveBeenCalledWith("form-1");
  });
});
