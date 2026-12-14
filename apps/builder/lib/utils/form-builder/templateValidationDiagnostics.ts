import packageInfo from "@root/package.json";
import { type FormProperties } from "@lib/types";
import { type TemplateValidationProblem } from "./validate";

type DiagnosticProblem = {
  path: string;
  code: string;
};

export type TemplateValidationDiagnostics = {
  diagnosticsVersion: 1;
  generatedAt: string;
  formId: string;
  appVersion: string;
  schemaVersion: number | null;
  template: FormProperties;
  problems: DiagnosticProblem[];
};

export const createTemplateValidationDiagnostics = ({
  formId,
  template,
  problems,
}: {
  formId: string;
  template: FormProperties;
  problems: TemplateValidationProblem[];
}): TemplateValidationDiagnostics => ({
  diagnosticsVersion: 1,
  generatedAt: new Date().toISOString(),
  formId,
  appVersion: packageInfo.version,
  schemaVersion: template.schemaVersion ?? null,
  template,
  problems: problems.map(({ path, name }) => ({
    path,
    code: name,
  })),
});

export const downloadTemplateValidationDiagnostics = (
  diagnostics: TemplateValidationDiagnostics
) => {
  const blob = new Blob([JSON.stringify(diagnostics, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `gcforms-support-snapshot-${diagnostics.generatedAt.replace(/[:.]/g, "-")}.json`;
  link.click();
  URL.revokeObjectURL(url);
};
