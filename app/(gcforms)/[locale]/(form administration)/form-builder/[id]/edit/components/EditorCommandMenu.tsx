"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useState } from "react";
import { formatForDisplay, useHotkey } from "@tanstack/react-hotkeys";
import { useCombobox } from "downshift";
import { useTranslation } from "@i18n/client";
import { cn } from "@lib/utils";
import { FormElementTypes } from "@lib/types";
import { ElementOption, ElementOptionsFilter } from "@lib/types/form-builder-types";
import { useElementOptions } from "@lib/hooks/form-builder/useElementOptions";
import { useHandleAdd } from "@lib/hooks/form-builder/useHandleAdd";
import { useGroupStore } from "@lib/groups/useGroupStore";
import { useTemplateStore } from "@lib/store/useTemplateStore";
import { useTreeRef } from "@formBuilder/components/shared/right-panel/headless-treeview/provider/TreeRefProvider";
import { EventKeys } from "@lib/hooks/useCustomEvent";
import { waitForFullScreenEdit } from "@lib/hooks/form-builder/elementEditRequest";
import { FullScreenEditPage } from "./FullScreenEditPage";

export type OpenCommandMenuOptions = {
  anchor?: HTMLElement | null;
  filterElements?: ElementOptionsFilter;
  handleAdd?: (type?: FormElementTypes) => void | number | Promise<void | number | undefined>;
};

const commandBridgeKey = "__gcFormsOpenEditorCommandMenu";

export const openEditorCommandMenu = (options?: OpenCommandMenuOptions) => {
  const bridge = Reflect.get(window, commandBridgeKey) as
    ((nextOptions?: OpenCommandMenuOptions) => void) | undefined;

  if (!bridge) {
    throw new Error("The editor command menu is not mounted");
  }

  bridge(options);
};

type CommandItem = {
  id: string;
  label: string;
  action: () => void | Promise<void>;
  category: "element" | "action";
  icon?: React.ComponentType<{ className?: string }> | React.JSX.Element;
  keywords?: string;
  shortcut?: string;
};

type CommandMenuPosition = {
  left: number;
  top: number;
};

const clampPosition = (anchor?: HTMLElement | null): CommandMenuPosition => {
  if (typeof window === "undefined") return { left: 24, top: 96 };

  const rect = anchor?.getBoundingClientRect();
  const left = rect ? rect.left : window.innerWidth / 2 - 180;
  const top = rect ? rect.bottom + 8 : 96;

  return {
    left: Math.max(16, Math.min(left, window.innerWidth - 376)),
    top: Math.max(16, Math.min(top, window.innerHeight - 440)),
  };
};

const CommandMenu = ({
  items,
  position,
  trigger,
  handleClose,
}: {
  items: CommandItem[];
  position: CommandMenuPosition;
  trigger: HTMLElement | null;
  handleClose: () => void;
}) => {
  const { t } = useTranslation("form-builder");
  const [inputValue, setInputValue] = useState("");
  const filteredItems = useMemo(() => {
    const query = inputValue.trim().toLocaleLowerCase();
    if (!query) return items;
    return items.filter((item) =>
      `${item.label} ${item.keywords ?? ""}`.toLocaleLowerCase().includes(query)
    );
  }, [inputValue, items]);

  const {
    getInputProps,
    getItemProps,
    getMenuProps,
    highlightedIndex,
    closeMenu,
    setHighlightedIndex,
  } = useCombobox<CommandItem>({
    items: filteredItems,
    itemToString: (item) => item?.label ?? "",
    initialIsOpen: true,
    initialHighlightedIndex: 0,
    selectedItem: null,
    onInputValueChange: ({ inputValue: value }) => setInputValue(value ?? ""),
    getA11yStatusMessage: () => t("commandMenu.resultCount", { count: filteredItems.length }),
  });

  const runCommand = async (item: CommandItem) => {
    closeMenu();
    await item.action();
    handleClose();
  };

  useLayoutEffect(() => {
    document.getElementById("editor-command-input")?.focus();
  }, []);

  useEffect(() => {
    if (!filteredItems.length) return;
    setHighlightedIndex(0);
  }, [filteredItems, setHighlightedIndex]);

  useEffect(() => {
    if (highlightedIndex < 0) return;
    document
      .querySelector(`[data-command-index="${highlightedIndex}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [highlightedIndex]);

  return (
    <div
      className="fixed z-[2000] w-[360px] overflow-hidden rounded-lg border-2 border-indigo-700 bg-white shadow-xl"
      style={position}
      onKeyDownCapture={(event) => {
        if (event.key !== "Escape") return;
        event.preventDefault();
        event.stopPropagation();
        closeMenu();
        handleClose();
        trigger?.focus();
      }}
    >
      <div className="border-b border-slate-300 p-2">
        <label className="sr-only" htmlFor="editor-command-input">
          {t("commandMenu.search")}
        </label>
        <input
          {...getInputProps({
            id: "editor-command-input",
            "aria-label": t("commandMenu.search"),
            placeholder: t("commandMenu.search"),
            onKeyDown: (event) => {
              if (event.key === "Escape") return;
              const selectedCommand =
                highlightedIndex >= 0 ? filteredItems[highlightedIndex] : filteredItems.at(0);
              if (event.key === "Enter" && selectedCommand) {
                event.preventDefault();
                void runCommand(selectedCommand);
              }
            },
          })}
          className="w-full rounded border-2 border-slate-500 px-3 py-2 text-base focus:border-indigo-700 focus:outline-none"
          autoComplete="off"
        />
      </div>
      <ul
        {...getMenuProps()}
        className="max-h-[340px] overflow-y-auto p-2"
        aria-label={t("commandMenu.commands")}
      >
        {filteredItems.map((item, index) => (
          <li
            key={item.id}
            data-command-index={index}
            data-testid={item.id.replace(/^add-/, "")}
            {...getItemProps({
              item,
              index,
              onClick: () => void runCommand(item),
            })}
            className={cn(
              "flex min-h-11 cursor-pointer items-center justify-between rounded px-3 py-2",
              highlightedIndex === index &&
                "bg-indigo-100 font-semibold outline-2 outline-offset-[-2px] outline-indigo-700"
            )}
          >
            <span className="flex min-w-0 items-center gap-3">
              {item.icon &&
                (typeof item.icon === "function" ? (
                  <item.icon className="size-5 shrink-0 fill-slate-700" />
                ) : (
                  item.icon
                ))}
              <span className="truncate">{item.label}</span>
            </span>
            {item.shortcut && (
              <kbd className="ml-3 shrink-0 rounded border border-slate-400 bg-slate-50 px-1.5 py-0.5 text-xs">
                {item.shortcut}
              </kbd>
            )}
          </li>
        ))}
        {filteredItems.length === 0 && (
          <li className="px-3 py-5 text-center text-slate-600">{t("commandMenu.noResults")}</li>
        )}
      </ul>
      <div className="border-t border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-600">
        {t("commandMenu.navigationHint")}
      </div>
    </div>
  );
};

export const EditorCommandMenuProvider = ({ children }: { children: React.ReactNode }) => {
  const { t } = useTranslation("form-builder");
  const { handleAddElement } = useHandleAdd();
  const { headlessTree } = useTreeRef();
  const groupId = useGroupStore((state) => state.id);
  const selectedElementId = useGroupStore((state) => state.selectedElementId);
  const setSelectedElementId = useGroupStore((state) => state.setSelectedElementId);
  const groups = useTemplateStore((state) => state.form.groups);
  const { remove, moveUp, moveDown, setFocusInput } = useTemplateStore((state) => ({
    remove: state.remove,
    moveUp: state.moveUp,
    moveDown: state.moveDown,
    setFocusInput: state.setFocusInput,
  }));
  const [menu, setMenu] = useState<
    | {
        filterElements?: ElementOptionsFilter;
        handleAdd: (type?: FormElementTypes) => void | number | Promise<void | number | undefined>;
        position: CommandMenuPosition;
        trigger: HTMLElement | null;
      }
    | undefined
  >();
  const [isPreparingElement, setIsPreparingElement] = useState(false);

  const openCommandMenu = useCallback(
    (options: OpenCommandMenuOptions = {}) => {
      const trigger =
        options.anchor ??
        (document.activeElement instanceof HTMLElement ? document.activeElement : null);
      setMenu({
        filterElements: options.filterElements,
        handleAdd:
          options.handleAdd ?? ((type?: FormElementTypes) => void handleAddElement(-1, type)),
        position: clampPosition(trigger),
        trigger,
      });
    },
    [handleAddElement]
  );

  const closeCommandMenu = useCallback(() => setMenu(undefined), []);

  useEffect(() => {
    const prepare = () => setIsPreparingElement(true);
    document.addEventListener("gcforms-prepare-full-screen-edit", prepare);
    return () => document.removeEventListener("gcforms-prepare-full-screen-edit", prepare);
  }, []);

  useEffect(() => {
    Reflect.set(window, commandBridgeKey, openCommandMenu);
    return () => {
      if (Reflect.get(window, commandBridgeKey) === openCommandMenu) {
        Reflect.deleteProperty(window, commandBridgeKey);
      }
    };
  }, [openCommandMenu]);

  const elementOptions = useElementOptions(menu?.filterElements);
  const commandElementId = selectedElementId;
  const selectedElementIds = groups?.[groupId]?.elements ?? [];
  const selectedElementIndex = commandElementId
    ? selectedElementIds.map(Number).indexOf(commandElementId)
    : -1;
  const hasSelectedElement = selectedElementIndex >= 0;

  const save = () => {
    document.dispatchEvent(new CustomEvent(EventKeys.saveTemplate));
  };

  const moveSelectedUp = () => {
    if (!hasSelectedElement || selectedElementIndex === 0) return;
    moveUp(selectedElementIndex, groupId);
    headlessTree?.current?.rebuildTree();
  };

  const moveSelectedDown = () => {
    if (!hasSelectedElement || selectedElementIndex === selectedElementIds.length - 1) return;
    moveDown(selectedElementIndex, groupId);
    headlessTree?.current?.rebuildTree();
  };

  const deleteSelected = () => {
    if (!hasSelectedElement || !commandElementId) return;
    remove(commandElementId, groupId);
    setSelectedElementId(0);
    headlessTree?.current?.rebuildTree();
  };

  useHotkey("/", () => openCommandMenu(), {
    enabled: !menu && groupId !== "end",
    requireReset: true,
  });
  useHotkey("ArrowUp", moveSelectedUp, {
    enabled: !menu && hasSelectedElement && selectedElementIndex > 0,
  });
  useHotkey("ArrowDown", moveSelectedDown, {
    enabled: !menu && hasSelectedElement && selectedElementIndex < selectedElementIds.length - 1,
  });
  useHotkey("Mod+Backspace", deleteSelected, {
    enabled: !menu && hasSelectedElement,
  });
  useHotkey("Delete", deleteSelected, {
    enabled: !menu && hasSelectedElement,
  });

  const items: CommandItem[] = [];

  if (menu) {
    const commands: CommandItem[] = elementOptions.map((option: ElementOption) => ({
      id: `add-${option.id}`,
      label: option.value,
      category: "element",
      icon: option.icon,
      action: async () => {
        return new Promise<void>((resolve) => {
          waitForFullScreenEdit(async () => {
            const elementId = await menu.handleAdd(option.id as FormElementTypes);
            if (typeof elementId === "number") {
              setSelectedElementId(elementId);
              setFocusInput(true);
            }
            setIsPreparingElement(false);
            resolve();
          });
          document.dispatchEvent(new CustomEvent("gcforms-prepare-full-screen-edit"));
        });
      },
    }));

    commands.push({
      id: "save",
      label: t("saveDraft"),
      category: "action",
      shortcut: formatForDisplay("Mod+S"),
      action: save,
    });

    items.push(...commands);
  }

  return (
    <>
      {children}
      {isPreparingElement && (
        <FullScreenEditPage
          title={t("elementPreview.addTitle")}
          handleClose={() => setIsPreparingElement(false)}
        >
          <div className="mx-auto h-40 max-w-[850px] animate-pulse rounded-xl border-1 border-slate-200 bg-white" />
        </FullScreenEditPage>
      )}
      {menu && (
        <>
          <CommandMenu
            items={items}
            position={menu.position}
            trigger={menu.trigger}
            handleClose={closeCommandMenu}
          />
        </>
      )}
    </>
  );
};
