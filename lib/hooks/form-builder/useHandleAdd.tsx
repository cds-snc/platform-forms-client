"use client";
import { useCallback } from "react";
import { FormElementTypes } from "@lib/types";
import { useTemplateStore } from "@lib/store/useTemplateStore";
import { blockLoader } from "../../utils/form-builder/blockLoader";
import { elementLoader } from "@lib/utils/form-builder/elementLoader";
import { logMessage } from "@lib/logger";
import { getDefaultFileGroupTypes } from "@lib/fileInput/fileGroupsToFileTypes";
import { MAX_DYNAMIC_ROW_AMOUNT } from "@root/constants";

import { allowedTemplates, TemplateTypes } from "@lib/utils/form-builder";
import {
  defaultField,
  filterElementPropertiesByType,
  createElement,
  setDescription,
  setTitle,
} from "@lib/utils/form-builder/itemHelper";
import { useGroupStore } from "@lib/groups/useGroupStore";
import {
  getTranslatedElementProperties,
  getTranslatedDynamicRowProperties,
} from "@formBuilder/actions";
import { toast } from "@formBuilder/components/shared/Toast";
import { useTranslation } from "@i18n/client";
import { v4 as uuid } from "uuid";
import { useTreeRef } from "@formBuilder/components/shared/right-panel/headless-treeview/provider/TreeRefProvider";
import { requestElementEdit } from "./elementEditRequest";

export const useHandleAdd = () => {
  "use memo";
  const { add, addSubItem, setChangeKey, setFocusInput } = useTemplateStore((s) => ({
    add: s.add,
    addSubItem: s.addSubItem,
    setChangeKey: s.setChangeKey,
    setFocusInput: s.setFocusInput,
  }));

  const { t } = useTranslation("form-builder");

  const { headlessTree } = useTreeRef();

  const groupId = useGroupStore((state) => state.id);
  const setSelectedElementId = useGroupStore((state) => state.setSelectedElementId);

  const prepareElementEdit = (id: unknown) => {
    if (typeof id !== "number") return;
    setSelectedElementId(id);
    setFocusInput(true);
    requestElementEdit(id);
  };

  const create = useCallback(async (type: FormElementTypes) => {
    const defaults = {
      ...defaultField,
      uuid: uuid(),
      properties: { ...defaultField.properties, validation: { required: false } },
    };

    const labels = await getTranslatedElementProperties(type);
    const descriptionEn = labels.description.en;
    const descriptionFr = labels.description.fr;

    let item = createElement(defaults, type as FormElementTypes);
    item = setDescription(item, "en", descriptionEn);
    item = setDescription(item, "fr", descriptionFr);

    // If a default label exists, apply it.
    const titleEn = labels.label.en;
    const titleFr = labels.label.fr;
    if (titleEn) {
      item = setTitle(item, "en", titleEn);
    }
    if (titleFr) {
      item = setTitle(item, "fr", titleFr);
    }

    return filterElementPropertiesByType(item);
  }, []);

  const loadError = t("failedToReadFormFile");

  // Note: For Sub elements see handleAddSubElement (below)
  const handleAddElement = async (index: number, type?: FormElementTypes) => {
    let id;

    if (type === "customJson") {
      try {
        await elementLoader(index, async (data, position) => {
          id = await add(position, data.type, data, groupId);
        });
      } catch (e) {
        logMessage.info(`${(e as Error).message}`);
        toast.error(loadError);
      }

      prepareElementEdit(id);
      return id;
    }

    if (allowedTemplates.includes(type as TemplateTypes)) {
      try {
        await blockLoader(type as TemplateTypes, index, async (data, position) => {
          id = await add(position, data.type, data, groupId);
        });
      } catch (e) {
        toast.error(loadError);
      }
      prepareElementEdit(id);
      return id;
    }

    const item = await create(type as FormElementTypes);

    // Set default properties based on element type
    if (item.type === FormElementTypes.fileInput) {
      item.properties.fileType = getDefaultFileGroupTypes();
    } else if (item.type === FormElementTypes.dynamicRow) {
      item.properties.dynamicRow = await getTranslatedDynamicRowProperties();
      item.properties.maxNumberOfRows = MAX_DYNAMIC_ROW_AMOUNT;
    }

    id = await add(index, item.type, item, groupId);
    prepareElementEdit(id);
    headlessTree?.current?.rebuildTree();

    const el = document.getElementById(`item-${id}`);
    if (el) {
      // Close all panel menus before focussing on the new element
      window?.dispatchEvent(new CustomEvent("close-all-panel-menus"));
      el.focus();
    }

    return id;
  };

  // Handle adding a sub-element
  const handleAddSubElement = useCallback(
    async (elId: number, subIndex: number, type?: FormElementTypes) => {
      let id;

      // Close all panel menus before focussing on the new element
      const closeAll = new CustomEvent("close-all-panel-menus");
      window && window.dispatchEvent(closeAll);

      if (type === "customJson") {
        try {
          await elementLoader(subIndex, async (data, position) => {
            id = addSubItem(elId, position, data.type, data);
          });
        } catch (e) {
          logMessage.info(`${(e as Error).message}`);
          toast.error(loadError);
        }

        return id;
      }

      if (allowedTemplates.includes(type as TemplateTypes)) {
        try {
          blockLoader(type as TemplateTypes, subIndex, (data, position) => {
            id = addSubItem(elId, position, data.type, data);
            setChangeKey(String(new Date().getTime())); //Force a re-render
          });
          return id;
        } catch (e) {
          toast.error(loadError);
        }
      }

      const item = await create(type as FormElementTypes);

      // Set default properties based on element type
      switch (item.type) {
        case FormElementTypes.fileInput:
          item.properties.fileType = getDefaultFileGroupTypes();
          break;
        default:
          break;
      }

      id = await addSubItem(elId, subIndex, item.type, item);
      setChangeKey(String(new Date().getTime())); //Force a re-render

      return id;
    },
    [addSubItem, create, setChangeKey, loadError]
  );

  return { handleAddElement, handleAddSubElement, create };
};
