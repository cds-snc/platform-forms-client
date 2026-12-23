"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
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
import { getTranslatedProperties } from "@formBuilder/actions";
import { useTreeRef } from "@formBuilder/components/shared/right-panel/headless-treeview/provider/TreeRefProvider";
import { EventKeys } from "@lib/hooks/useCustomEvent";
import "./EditorCommandMenu.css";

export type OpenCommandMenuOptions = {
  anchor?: HTMLElement | null;
  elementId?: number;
  filterElements?: ElementOptionsFilter;
  handleAdd?: (type?: FormElementTypes) => void | number | Promise<void | number | undefined>;
  mode?: "all" | "actions";
  position?: { left: number; top: number };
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

const clampPosition = (
  anchor?: HTMLElement | null,
  position?: OpenCommandMenuOptions["position"]
): CommandMenuPosition => {
  if (typeof window === "undefined") return { left: 24, top: 96 };

  const rect = anchor?.getBoundingClientRect();
  const left = position?.left ?? (rect ? rect.left : window.innerWidth / 2 - 180);
  const top = position?.top ?? (rect ? rect.bottom + 8 : 96);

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

const ElementActionsMenu = ({
  items,
  position,
  trigger,
  handleClose,
  anchorName,
}: {
  items: CommandItem[];
  position: CommandMenuPosition;
  trigger: HTMLElement | null;
  handleClose: () => void;
  anchorName?: string;
}) => {
  const menuRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const runCommand = async (item: CommandItem) => {
    await item.action();
    handleClose();
  };

  useLayoutEffect(() => {
    if (anchorName) menuRef.current?.style.setProperty("position-anchor", anchorName);
    menuRef.current?.querySelector<HTMLButtonElement>("[role='menuitem']")?.focus();
  }, [anchorName]);

  useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) handleClose();
    };
    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [handleClose]);

  const moveFocus = (nextIndex: number) => {
    const normalizedIndex = (nextIndex + items.length) % items.length;
    setActiveIndex(normalizedIndex);
    menuRef.current
      ?.querySelectorAll<HTMLButtonElement>("[role='menuitem']")
      [normalizedIndex]?.focus();
  };

  return (
    <div
      ref={menuRef}
      className="element-actions-menu fixed z-[2000] w-[280px] overflow-hidden rounded-lg border-1 border-slate-500 bg-white py-2 shadow-xl"
      style={position}
      role="menu"
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          handleClose();
          trigger?.focus();
        } else if (event.key === "ArrowDown") {
          event.preventDefault();
          moveFocus(activeIndex + 1);
        } else if (event.key === "ArrowUp") {
          event.preventDefault();
          moveFocus(activeIndex - 1);
        } else if (event.key === "Home") {
          event.preventDefault();
          moveFocus(0);
        } else if (event.key === "End") {
          event.preventDefault();
          moveFocus(items.length - 1);
        }
      }}
    >
      {items.map((item, index) => (
        <button
          key={item.id}
          type="button"
          role="menuitem"
          className="flex min-h-11 w-full items-center justify-between px-4 py-2 text-left hover:bg-indigo-50 focus:bg-indigo-50 focus:outline-none"
          onFocus={() => setActiveIndex(index)}
          onClick={() => void runCommand(item)}
          data-testid={item.id}
        >
          <span>{item.label}</span>
        </button>
      ))}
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
  const { remove, duplicateElement, setFocusInput } = useTemplateStore((state) => ({
    remove: state.remove,
    duplicateElement: state.duplicateElement,
    setFocusInput: state.setFocusInput,
  }));
  const [menu, setMenu] = useState<
    | {
        filterElements?: ElementOptionsFilter;
        handleAdd: (type?: FormElementTypes) => void | number | Promise<void | number | undefined>;
        elementId?: number;
        mode: "all" | "actions";
        position: CommandMenuPosition;
        trigger: HTMLElement | null;
        anchorName?: string;
      }
    | undefined
  >();

  const openCommandMenu = useCallback(
    (options: OpenCommandMenuOptions = {}) => {
      const trigger =
        options.anchor ??
        (document.activeElement instanceof HTMLElement ? document.activeElement : null);
      const anchorName =
        options.mode === "actions" && options.elementId
          ? `--gcforms-element-actions-${options.elementId}`
          : undefined;
      if (anchorName) trigger?.style.setProperty("anchor-name", anchorName);
      setMenu({
        filterElements: options.filterElements,
        handleAdd:
          options.handleAdd ?? ((type?: FormElementTypes) => void handleAddElement(-1, type)),
        elementId: options.elementId,
        mode: options.mode ?? "all",
        position: clampPosition(trigger, options.position),
        trigger,
        anchorName,
      });
    },
    [handleAddElement]
  );

  const closeCommandMenu = useCallback(() => setMenu(undefined), []);

  useEffect(() => {
    Reflect.set(window, commandBridgeKey, openCommandMenu);
    return () => {
      if (Reflect.get(window, commandBridgeKey) === openCommandMenu) {
        Reflect.deleteProperty(window, commandBridgeKey);
      }
    };
  }, [openCommandMenu]);

  const elementOptions = useElementOptions(menu?.filterElements);
  const commandElementId = menu?.elementId ?? selectedElementId;
  const commandElement = useTemplateStore((state) =>
    state.form.elements.find((element) => element.id === commandElementId)
  );
  const selectedElementIds = groups?.[groupId]?.elements ?? [];
  const selectedElementIndex = commandElementId
    ? selectedElementIds.map(Number).indexOf(commandElementId)
    : -1;
  const hasSelectedElement = selectedElementIndex >= 0;

  const save = () => {
    document.dispatchEvent(new CustomEvent(EventKeys.saveTemplate));
  };

  const duplicateSelected = async () => {
    if (!hasSelectedElement || !commandElementId) return;
    setFocusInput(true);
    const { en, fr } = await getTranslatedProperties("copy");
    duplicateElement(commandElementId, groupId, en, fr);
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
  useHotkey("Mod+D", () => void duplicateSelected(), {
    enabled: !menu && hasSelectedElement,
  });
  useHotkey("Mod+Backspace", deleteSelected, {
    enabled: !menu && hasSelectedElement,
  });
  useHotkey("Delete", deleteSelected, {
    enabled: !menu && hasSelectedElement,
  });

  const items: CommandItem[] = [];

  if (menu) {
    const commands: CommandItem[] =
      menu.mode === "actions"
        ? []
        : elementOptions.map((option: ElementOption) => ({
            id: `add-${option.id}`,
            label: option.value,
            category: "element",
            icon: option.icon,
            action: async () => {
              const elementId = await menu.handleAdd(option.id as FormElementTypes);
              if (typeof elementId === "number") {
                setSelectedElementId(elementId);
                setFocusInput(true);
              }
            },
          }));

    if (menu.mode === "all") {
      commands.push({
        id: "save",
        label: t("saveDraft"),
        category: "action",
        shortcut: formatForDisplay("Mod+S"),
        action: save,
      });
    }

    if (hasSelectedElement) {
      commands.push(
        {
          id: "duplicate",
          label: t("duplicate"),
          category: "action",
          shortcut: formatForDisplay("Mod+D"),
          action: duplicateSelected,
        },
        {
          id: "delete",
          label: t("commandMenu.deleteElement"),
          category: "action",
          keywords: "delete remove",
          shortcut: formatForDisplay("Delete"),
          action: deleteSelected,
        }
      );

      if (menu.mode === "all" && commandElement && commandElement.type !== "richText") {
        commands.push({
          id: "more",
          label: t("more"),
          category: "action",
          action: () => {
            document.dispatchEvent(
              new CustomEvent(EventKeys.openMoreDialog, {
                detail: { itemId: commandElement.id },
              })
            );
          },
        });
      }
    }

    items.push(...commands);
  }

  return (
    <>
      {children}
      {menu && (
        <>
          {menu.mode === "actions" ? (
            <ElementActionsMenu
              items={items}
              position={menu.position}
              trigger={menu.trigger}
              handleClose={closeCommandMenu}
              anchorName={menu.anchorName}
            />
          ) : (
            <CommandMenu
              items={items}
              position={menu.position}
              trigger={menu.trigger}
              handleClose={closeCommandMenu}
            />
          )}
        </>
      )}
    </>
  );
};
