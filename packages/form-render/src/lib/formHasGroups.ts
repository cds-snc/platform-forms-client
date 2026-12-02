import { FormProperties } from "@gcforms/types";

export function formHasGroups(form: FormProperties) {
  if (!form || !form.groups) return false;
  return form.groups && Object.keys(form.groups).length > 0;
}
