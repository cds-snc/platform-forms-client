import { lockedGroups } from "@formBuilder/components/shared/right-panel/headless-treeview/constants";

export const normalizeGroupsLayout = (groupsLayout?: string[]) =>
  (groupsLayout ?? []).filter((id) => !lockedGroups.includes(id));
