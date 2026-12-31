"use client";
import { StarIcon } from "@serverComponents/icons/StarIcon";
import { accept, decline } from "./actions";
import { Invitation } from "@gcforms/database";
import { useRouter } from "next/navigation";
import { useTranslation } from "@i18n/client";
import { Trans } from "react-i18next";
import { Button } from "@clientComponents/globals";
import { toast } from "@formBuilder/components/shared/Toast";

export const Invitations = ({ invitations }: { invitations: Omit<Invitation, "invitedBy">[] }) => {
  const { t, i18n } = useTranslation("manage-form-access");
  const router = useRouter();

  const handleAcceptInvitation = async (id: string) => {
    const result = await accept(id, i18n.language);
    if (typeof result === "object" && "message" in result) {
      toast.error(t(result.message));
      return;
    }

    router.refresh();
  };

  const handleDeclineInvitation = async (id: string) => {
    await decline(id, i18n.language);
    router.refresh();
  };

  const AcceptLink = ({ id, children }: { id: string; children?: string }) => {
    return (
      <Button theme="link" onClick={() => handleAcceptInvitation(id)}>
        {children}
      </Button>
    );
  };

  const DeclineLink = ({ id, children }: { id: string; children?: string }) => {
    return (
      <Button theme="link" onClick={() => handleDeclineInvitation(id)}>
        {children}
      </Button>
    );
  };

  if (!invitations || invitations.length === 0) {
    return null;
  }

  return (
    <div className="mb-4 flex flex-col gap-2">
      {invitations.map((invitation: Omit<Invitation, "invitedBy">) => {
        return (
          <div key={invitation.id} className="rounded-md bg-violet-50 p-4">
            <StarIcon className="mr-1 inline-block size-8" />
            <Trans
              t={t}
              i18nKey="invitationToAccessForm"
              components={{
                accept: <AcceptLink id={invitation.id} />,
                decline: <DeclineLink id={invitation.id} />,
              }}
            />
          </div>
        );
      })}
    </div>
  );
};
