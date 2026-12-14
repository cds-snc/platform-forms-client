"use client";
import React from "react";

type ShortAnswerProps = React.HTMLAttributes<HTMLDivElement> & {
  children: React.ReactNode;
  trailingContent?: React.ReactNode;
};

export const ShortAnswer = ({ children, trailingContent, ...props }: ShortAnswerProps) => {
  return (
    <div
      {...props}
      className="example-text border-b-1.5 mt-3 border-solid border-gray-200 text-slate-600"
    >
      {trailingContent ? (
        <div className="flex items-center justify-between gap-4">
          <div>{children}</div>
          {trailingContent}
        </div>
      ) : (
        children
      )}
    </div>
  );
};
