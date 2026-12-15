import React, { useId } from "react";
import { cn } from "@lib/utils";
import { useTranslation } from "@i18n/client";

type GroupItem = {
  label: string;
  value: string;
};

export const GroupSelect = ({
  selected,
  groups,
  onChange,
  className,
  error,
}: {
  selected: string | null;
  groups: GroupItem[];
  onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  className?: string;
  error?: string;
}) => {
  const labelId = `section-select-${useId()}`;
  const errorId = `${labelId}-error`;
  const { t } = useTranslation("form-builder");

  return (
    <div className="mb-4 pr-8!">
      <label className="mb-2 block text-sm" id={labelId}>
        {selected === "exit" && <span className="sr-only">{t("disabled")}</span>}{" "}
        {t("logic.gotoPage")}
      </label>
      <select
        disabled={selected === "exit"}
        value={selected || ""}
        data-selected={selected || ""}
        onChange={onChange}
        className={cn(
          "form-builder-dropdown text-black-default my-0 inline-block w-full max-w-[375px] min-w-0 truncate border-1 border-black p-2 pr-10 text-sm",
          className,
          error && "border-red-default border-2",
          selected === "exit" && "cursor-not-allowed opacity-50"
        )}
        aria-labelledby={labelId}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
      >
        <option key="none" value="">
          {t("logic.groupSelect.default")}
        </option>
        {groups.map(({ label, value }, i) => {
          return (
            <option key={`${value}-${i}`} value={value}>
              {label}
            </option>
          );
        })}
      </select>
      {error && (
        <p id={errorId} className="text-red-default mt-1 text-sm">
          {error}
        </p>
      )}
    </div>
  );
};
