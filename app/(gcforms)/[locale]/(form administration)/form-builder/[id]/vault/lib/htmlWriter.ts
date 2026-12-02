import { ResponseHtml } from "@root/lib/responseDownloadFormats/html/components/ResponseHtml";

import { mapAnswers } from "@root/lib/responses/mapper/mapAnswers";
import { FormProperties, FormRecord, SecurityAttribute, Response } from "@root/lib/types";

import { Submission } from "@root/lib/responseDownloadFormats/types";
import { ResponseFilenameMapping } from "./processResponse";
import { renderToReadableStream } from "react-dom/server";

const getSecurityAttribute = (formTemplate: FormProperties): SecurityAttribute => {
  const securityAttribute = (formTemplate as { securityAttribute?: unknown }).securityAttribute;

  if (
    securityAttribute === "Unclassified" ||
    securityAttribute === "Protected A" ||
    securityAttribute === "Protected B"
  ) {
    return securityAttribute;
  }

  return "Unclassified";
};

export const writeHtml = async ({
  formTemplate,
  submission,
  attachments,
  formId,
  versionNumber,
}: {
  formTemplate: FormProperties;
  submission: {
    submissionId: string;
    createdAt: string;
    rawAnswers: Record<string, Response>;
  };
  attachments?: ResponseFilenameMapping;
  formId: string;
  versionNumber?: number | null;
}) => {
  //const renderToStaticMarkup = (await import("react-dom/server")).renderToStaticMarkup;

  const mappedAnswers = mapAnswers({
    formTemplate,
    rawAnswers: submission.rawAnswers,
    attachments,
  });

  const submissionObj = {
    id: submission.submissionId,
    createdAt: Date.parse(submission.createdAt),
    confirmationCode: "",
    answers: mappedAnswers,
  } as Submission;

  const securityAttribute = getSecurityAttribute(formTemplate);

  /**
   * NOTE: Creating a fake FormRecord object for rendering the HTML response
   * We do this because the templates API only returns the template itself.
   * ResponseHtml wants a full FormRecord but doesn't use all of its
   * properties so we force isPublished to true even though it
   * might not reflect the actual state of the form.
   */
  const formRecord: FormRecord = {
    id: formId,
    name: String((formTemplate as { name?: string }).name ?? formTemplate.titleEn ?? ""),
    form: formTemplate,
    isPublished: true,
    securityAttribute,
    versionNumber,
  };
  const stream = renderToReadableStream(
    ResponseHtml({
      response: submissionObj,
      formRecord,
      confirmationCode: "",
      responseID: submissionObj.id,
      createdAt: submissionObj.createdAt,
      securityAttribute: formRecord.securityAttribute,
      showCodes: false,
    })
  );
  // const html = renderToStaticMarkup(
  //   ResponseHtml({
  //     response: submissionObj,
  //     formRecord,
  //     confirmationCode: "",
  //     responseID: submissionObj.id,
  //     createdAt: submissionObj.createdAt,
  //     securityAttribute: formRecord.securityAttribute,
  //     showCodes: false,
  //   })
  // );

  // const htmlStream = new TransformStream();

  // htmlStream.writable.getWriter().write(html);

  // return htmlStream.readable;

  return stream;
};
