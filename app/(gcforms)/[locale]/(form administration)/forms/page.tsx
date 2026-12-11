import { serverTranslation } from "@i18n";
import { Metadata } from "next";
import { io } from "next/cache";
import { authCheckAndRedirect } from "@lib/actions";
import { AccessControlError } from "@lib/auth/errors";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Navigation } from "./components/server/Navigation";
import { Cards } from "./components/client/Cards";
import { AccountDetails } from "./components/server/AccountDetails";
import { ResumeEditingForm } from "./components/ResumeEditingForm";
import { TemplateOptions } from "@lib/templates/queries/getAllTemplatesForUser";
import { getAllTemplatesForUser } from "@lib/templates/queries/getAllTemplatesForUser";
import { DeliveryOption } from "@lib/types";
import { getOverdueTemplateIds } from "@lib/overdue";
import { Invitations } from "./components/Invitations/Invitations";
import { prisma } from "@gcforms/database";
import { getTemplateIdsWithEditLocks, getEditLockInfoWithCollaborators } from "@lib/editLockUtils";
import { EDIT_LOCK_POLL_INTERVAL_MS } from "./components/constants";
import { UpdatePublishedHelp } from "./components/server/UpdatePublishedHelp";
import type { FormsTemplate, FormsTemplateWithLockInfo, FormTabStatus } from "./components/types";
import { TAB_STATUS } from "./components/types";
import { CreateDraftConfirmDialog } from "../form-builder/[id]/components/dialogs/CreateDraftConfirmDialog/CreateDraftConfirmDialog";
import { FormsCardsSkeleton } from "./components/server/FormsCardsSkeleton";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

const getStatusTitle = (status: FormTabStatus | undefined, t: (key: string) => string): string => {
  const statusTitleMap: Record<string, string> = {
    [TAB_STATUS.DRAFT]: t("nav.drafts"),
    [TAB_STATUS.PUBLISHED]: t("nav.published"),
    [TAB_STATUS.ARCHIVED]: t("nav.archived"),
    [TAB_STATUS.CLOSED]: t("nav.closed"),
    [TAB_STATUS.RECENTLY_EDITED]: t("nav.recentlyEdited"),
  };
  return (status && statusTitleMap[status]) ?? t("nav.recentlyEdited");
};

export async function generateMetadata(props: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ status: FormTabStatus }>;
}): Promise<Metadata> {
  const [params, searchParams] = await Promise.all([props.params, props.searchParams]);
  const { locale } = params;
  const { status = TAB_STATUS.RECENTLY_EDITED } = searchParams;
  const { t } = await serverTranslation("my-forms", { lang: locale });
  const subtitle = getStatusTitle(status, t);
  return {
    title: subtitle ? `${subtitle} — ${t("title")}` : t("title"),
  };
}

async function combineTemplatesWithLockInfo(
  templates: FormsTemplate[]
): Promise<FormsTemplateWithLockInfo[]> {
  // Filter templates that have edit locks
  const templatesWithLocks = templates.filter((t) => t.hasEditLock);

  if (templatesWithLocks.length === 0) {
    return templates;
  }

  // Fetch lock info (without collaborator counts - those come from DB)
  const { lockInfoMap } = await getEditLockInfoWithCollaborators(
    templatesWithLocks.map((t) => t.id)
  );

  // Enrich templates with lock info
  return templates.map((template) => {
    if (!template.hasEditLock) {
      return template;
    }

    const lockInfo = lockInfoMap.get(template.id);

    if (!lockInfo) {
      return template;
    }

    return {
      ...template,
      editLockInfo: {
        lockedByUserId: lockInfo.lockedByUserId,
        lockedByName: lockInfo.lockedByName ?? null,
        lockedAt: lockInfo.lockedAt,
        heartbeatAt: lockInfo.heartbeatAt,
        expiresAt: lockInfo.expiresAt,
        lastActivityAt: lockInfo.lastActivityAt ?? null,
        visibilityState: lockInfo.visibilityState ?? null,
        presenceStatus: lockInfo.presenceStatus ?? null,
        sessionId: lockInfo.sessionId ?? null,
      },
    };
  });
}

type FormsPageProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ status: FormTabStatus }>;
};
type FormsPageSession = Awaited<ReturnType<typeof authCheckAndRedirect>>["session"];

export default async function Page(props: FormsPageProps) {
  const { locale } = await props.params;
  let session: FormsPageSession;
  try {
    const result = await authCheckAndRedirect();
    session = result.session;
  } catch (e) {
    if (e instanceof AccessControlError) {
      redirect(`/${locale}/admin/unauthorized`);
    }
    throw e;
  }

  const [searchParams, { t }] = await Promise.all([
    props.searchParams,
    serverTranslation("my-forms", { lang: locale }),
  ]);
  const { status = TAB_STATUS.RECENTLY_EDITED } = searchParams;

  return (
    <div className="m-4 grid min-h-screen grid-cols-[20em_1fr] gap-8">
      <h1
        id="forms-page-title"
        className="sr-only"
      >{`${getStatusTitle(status, t)} - ${t("title")}`}</h1>
      <div>
        <div className="self-start rounded border border-slate-200 bg-white p-2">
          <AccountDetails
            name={session.user.name}
            email={session.user.email}
            accountUrl={session.user.accountUrl}
            isZitadelLoginEnabled={session.user.accountUrl ? true : false}
            profileUrl={`/${locale}/profile`}
            locale={locale}
          />
          <Navigation filter={status} />
        </div>
        <div className="mt-6 ml-2">
          {(status === TAB_STATUS.DRAFT || status === TAB_STATUS.RECENTLY_EDITED) && (
            <Suspense
              fallback={
                <div
                  aria-hidden="true"
                  className="mb-4 h-6 w-[200px] animate-pulse rounded bg-slate-200"
                />
              }
            >
              <ResumeEditingForm />
            </Suspense>
          )}
          <UpdatePublishedHelp />
        </div>
      </div>
      <Suspense fallback={<FormsCardsSkeleton loadingText={t("loading")} />}>
        <FormsDashboardContent
          locale={locale}
          status={status}
          session={session}
          archivedNotice={t("archivedNotice")}
          archivedNotice2={t("archivedNotice2")}
        />
      </Suspense>
      <CreateDraftConfirmDialog />
    </div>
  );
}

async function FormsDashboardContent(props: {
  locale: string;
  status: FormTabStatus;
  session: FormsPageSession;
  archivedNotice: string;
  archivedNotice2: string;
}) {
  const { locale, status, session, archivedNotice, archivedNotice2 } = props;
  await io();
  // eslint-disable-next-line react-hooks/purity
  const fallbackDate = Date.now().toString();

  // Moved from Cards to Page to avoid component being cached when navigating back to this page
  // Brace yourself, Prisma is a bit... hopefully the comments below help.
  const options: TemplateOptions = {
    requestedWhere: {
      // Published filter: when viewing Drafts, include both unpublished templates
      // and published templates that have an active draft (published drafts).
      ...(status === TAB_STATUS.DRAFT
        ? {
            OR: [
              { isPublished: false },
              { AND: [{ isPublished: true }, { currentDraftVersionId: { not: null } }] },
            ],
          }
        : {
            // default published filter for other tabs
            isPublished: status === TAB_STATUS.PUBLISHED ? true : undefined,
          }),
      // Archived filter: archived forms have a TTL; all other tabs exclude archived forms.
      ttl: status === TAB_STATUS.ARCHIVED ? { not: null } : null,
      // Closed filter: closingDate in the past
      ...(status === TAB_STATUS.CLOSED && {
        closingDate: { not: null, lt: new Date() },
      }),
      // Published further filtering: remove templates that have a closing date in the past (closed forms)
      ...(status === TAB_STATUS.PUBLISHED && {
        NOT: {
          AND: [{ closingDate: { not: null } }, { closingDate: { lt: new Date() } }],
        },
      }),
    },
    sortByDateUpdated: "desc",
  };
  const allTemplates = await getAllTemplatesForUser(options);
  const templateIdsWithEditLocks = await getTemplateIdsWithEditLocks();

  // Type for template with counts from DB
  type TemplateWithCounts = (typeof allTemplates)[number] & {
    _count: {
      users: number;
      invitations: number;
    };
  };

  const templates = allTemplates.map((template) => {
    const {
      id,
      form: { titleEn = "", titleFr = "" },
      name,
      deliveryOption = { emailAddress: "" },
      isPublished,
      updatedAt,
      ttl,
      lastEditedBy,
      closingDate: closingDateRaw,
    } = template;

    // Calculate collaborator count from DB data
    const templateWithCounts = template as TemplateWithCounts;
    const userCount = templateWithCounts._count?.users ?? 0;
    const pendingUserCount = templateWithCounts._count?.invitations ?? 0;

    return {
      id,
      titleEn,
      titleFr,
      deliveryOption: deliveryOption as DeliveryOption,
      name,
      isPublished,
      date: updatedAt ?? fallbackDate,
      overdue: false,
      ttl: ttl ? new Date(ttl) : null,
      hasEditLock: templateIdsWithEditLocks.has(id),
      url: `/${locale}/id/${id}`,
      isShared: userCount + pendingUserCount >= 2,
      hasDraft: !!template.currentDraftVersionId,
      currentPublishedVersion: Number(template.currentPublishedVersion) ?? null,
      currentDraftVersion: Number(template.currentDraftVersion) ?? null,
      collaboratorCount: {
        userCount,
        pendingUserCount,
      },
      lastEditedBy,
      closingDate: closingDateRaw ? new Date(closingDateRaw) : null,
    };
  });

  const templatesWithEditLocks = await combineTemplatesWithLockInfo(templates);

  // Filter templates based on status
  // For "recentlyEdited", show the 4 most recently updated templates
  const filteredTemplates =
    status === TAB_STATUS.RECENTLY_EDITED || !status
      ? templatesWithEditLocks.slice(0, 4)
      : templatesWithEditLocks;

  const invitations = await prisma.invitation.findMany({
    where: {
      email: {
        equals: session.user.email,
        mode: "insensitive",
      },
      expires: {
        gt: new Date(),
      },
      template: {
        ttl: null,
      },
    },
    select: {
      id: true,
      email: true,
      expires: true,
      templateId: true,
    },
  });

  const overdueTemplateIds = await getOverdueTemplateIds(
    filteredTemplates.map((template) => template.id)
  );

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div>
        <Invitations invitations={invitations} />
        {status === TAB_STATUS.ARCHIVED && (
          <div className="mb-4">
            <div>
              {archivedNotice}&nbsp;
              <strong>{archivedNotice2}</strong>
            </div>
          </div>
        )}
      </div>
      <Cards
        // tell react the state resets when tabs change
        key={status || "default"}
        tabStatus={status}
        initialTemplates={filteredTemplates}
        overdueTemplateIds={overdueTemplateIds}
        pollIntervalMs={EDIT_LOCK_POLL_INTERVAL_MS}
      />
    </div>
  );
}
