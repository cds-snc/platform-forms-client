export const getErrorMessageId = (id?: string): string | undefined =>
  id ? `errorMessage-${id}` : undefined;

export const getDescribedByIds = (...ids: Array<string | undefined>): string | undefined =>
  ids.filter(Boolean).join(" ") || undefined;
