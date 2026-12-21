import { prisma, prismaErrors } from "@gcforms/database";
import type { ClosedDetails } from "@gcforms/types";
import { dateHasPast } from "@fillerLib/form";
import { formCache } from "@fillerLib/template/formCache";

export async function getTemplateClosureState(formId: string) {
  try {
    const cached = formCache.cacheAvailable
      ? await formCache.check(formId)
      : null;
    const template =
      cached ??
      (await prisma.template
        .findUnique({
          where: { id: formId },
          select: { closingDate: true, closedDetails: true },
        })
        .catch((error) => prismaErrors(error, null)));

    if (!template) throw new Error("Template not found");

    return {
      isPastClosingDate: template.closingDate
        ? dateHasPast(Date.parse(String(template.closingDate)))
        : false,
      closedDetails: template.closedDetails as ClosedDetails,
    };
  } catch {
    return null;
  }
}
