"use client";

import type { FormEvent, KeyboardEvent } from "react";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ReservedGroupIds, useFormFlow, formHasReviewPage } from "@gcforms/form-components";
import type { Responses } from "@gcforms/form-components";
import { FormStatus } from "@gcforms/types";
import { validateVisibleElements } from "@gcforms/core";

import { focusHeadingBySelector } from "@lib/client/clientHelpers";
import { formatErrors } from "@lib/validation/formatErrors";
import { focusErrorSummary } from "@lib/validation/validation";
import { isFormClosed } from "app/(gcforms)/[locale]/(form filler)/id/[...props]/actions";

import { submitFormValues } from "../submitFormValues";
import { useFormHCaptcha } from "../useFormHCaptcha";
import type { FormState, PublicFormProps, SubmissionStatus } from "./types";
import { VALIDATION_ERROR_ID } from "./types";

function firstGroupWithError(
  groups: ReturnType<typeof useFormFlow>["groups"],
  errors: Record<string, unknown>
) {
  return Object.entries(groups).find(([groupId, group]) => {
    if (groupId === ReservedGroupIds.REVIEW || groupId === ReservedGroupIds.END) return false;
    return group.elements.some((elementId) => Boolean(errors[elementId]));
  })?.[0];
}

function focusFormErrors(id = VALIDATION_ERROR_ID) {
  requestAnimationFrame(() => focusErrorSummary(id));
}

export function usePublicFormController({
  formState,
  ...props
}: PublicFormProps & { formState: FormState }) {
  const router = useRouter();
  const flow = useFormFlow();
  const captchaCancelledRef = useRef(false);
  const submitButtonRef = useRef<HTMLButtonElement | null>(null);
  const retainErrorsRef = useRef(false);
  const [status, setStatus] = useState<SubmissionStatus>();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { captcha, captchaEnabled, captchaControls } = useFormHCaptcha({
    isPublished: props.formRecord.isPublished,
    language: props.language,
    setCaptchaFail: props.setCaptchaFail,
    onCaptchaCancelled: () => {
      captchaCancelledRef.current = true;
    },
  });

  const validate = (group = flow.currentGroup ?? "") => {
    const result = validateVisibleElements(
      { ...formState.values, currentGroup: group } as Responses,
      { formRecord: props.formRecord }
    );
    const formattedErrors = formatErrors(
      result.errors,
      props.formRecord.form.elements,
      props.language,
      props.t
    );
    return formState.validate(formattedErrors, (name) => result.visibility.has(name.split(".")[0]));
  };

  const validateCurrentGroup = () => validate(flow.currentGroup ?? "");

  useEffect(() => {
    if (retainErrorsRef.current) {
      retainErrorsRef.current = false;
      return;
    }
    formState.clearErrors();
    // The form state owns validation; only a group change should clear it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flow.currentGroup]);

  useEffect(() => {
    if (!isSubmitting && captchaCancelledRef.current) {
      captchaCancelledRef.current = false;
      submitButtonRef.current?.focus();
    }
  }, [isSubmitting]);

  const submit = async () => {
    if (isSubmitting || props.disableSubmit) return;
    const errors = validate("");
    if (Object.keys(errors).length > 0) {
      const errorGroup = firstGroupWithError(flow.groups, errors);
      if (errorGroup && errorGroup !== flow.currentGroup) {
        retainErrorsRef.current = true;
        flow.setGroup(errorGroup);
      }
      focusFormErrors();
      return;
    }

    setIsSubmitting(true);
    await submitFormValues(
      formState.values,
      {
        setStatus: (nextStatus) => setStatus(nextStatus as SubmissionStatus),
        setSubmitting: setIsSubmitting,
      },
      {
        formRecord: props.formRecord,
        language: props.language,
        isPreview: props.isPreview,
        currentGroup: flow.currentGroup,
        onSuccess: props.onSuccess,
        setCaptchaFail: props.setCaptchaFail,
        t: props.t,
      },
      captchaControls
    );
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const isInNavigableGroup =
      flow.currentGroup &&
      flow.currentGroup !== ReservedGroupIds.REVIEW &&
      flow.currentGroup !== ReservedGroupIds.END &&
      flow.hasNextAction(flow.currentGroup) &&
      formHasReviewPage(props.formRecord);

    if (!isInNavigableGroup) {
      await submit();
      return;
    }

    if (Object.keys(validateCurrentGroup()).length > 0) {
      focusFormErrors();
      return;
    }
    if (flow.handleNextAction()) {
      requestAnimationFrame(() => document.querySelector<HTMLElement>("form h2")?.focus());
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLFormElement>) => {
    if (
      event.key === "Enter" &&
      event.target instanceof HTMLInputElement &&
      !["radio", "checkbox"].includes(event.target.type) &&
      flow.currentGroup !== ReservedGroupIds.REVIEW
    ) {
      event.preventDefault();
      event.currentTarget.requestSubmit();
    }
  };

  const checkFormOpen = async () => {
    if (await isFormClosed(props.formRecord.id)) router.refresh();
  };

  const editGroup = (groupId: string) => {
    retainErrorsRef.current = true;
    flow.setGroup(groupId);
    focusHeadingBySelector(["form h2", "h1"]);
  };

  return {
    flow,
    captcha,
    captchaEnabled,
    status,
    isSubmitting,
    submissionError: Object.keys(formState.errors).length > 0 || status === FormStatus.ERROR,
    submitButtonRef,
    validateCurrentGroup,
    handleSubmit,
    handleKeyDown,
    checkFormOpen,
    editGroup,
    focusFormErrors,
  };
}
