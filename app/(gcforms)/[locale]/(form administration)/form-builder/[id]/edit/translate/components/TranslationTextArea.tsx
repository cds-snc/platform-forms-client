"use client";
import React from "react";
import { cn } from "@lib/utils";

type Props = React.TextareaHTMLAttributes<HTMLTextAreaElement>;

export const TranslationTextArea = ({ className, ...props }: Props) => (
  <textarea
    {...props}
    className={cn("focus:outline-blue-focus field-sizing-content h-full w-full p-4", className)}
  />
);
