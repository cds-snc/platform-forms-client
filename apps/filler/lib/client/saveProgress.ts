import type { Language, PublicFormRecord, Responses } from "@gcforms/types";

type SavedProgress = {
  id: string;
  values: Responses;
  currentGroup: string;
  language: Language;
  versionNumber: number;
  restoredForm: boolean;
};

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function withoutFileContent(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(withoutFileContent);
  if (!value || typeof value !== "object") return value;
  if ("name" in value && "size" in value && "content" in value) {
    return { name: value.name, size: value.size };
  }
  return Object.fromEntries(
    Object.entries(value).map(([key, child]) => [
      key,
      withoutFileContent(child),
    ]),
  );
}

function toBase64(value: string) {
  const bytes = new TextEncoder().encode(value);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function summarizeValues(values: Responses) {
  return Object.entries(values)
    .map(([id, value]) => {
      const text = JSON.stringify(withoutFileContent(value), null, 2);
      return `<section><h2>Question ${escapeHtml(id)}</h2><pre>${escapeHtml(text)}</pre></section>`;
    })
    .join("");
}

export function createProgressHtml({
  formRecord,
  values,
  currentGroup,
  language,
  host,
}: {
  formRecord: PublicFormRecord;
  values: Responses;
  currentGroup: string;
  language: Language;
  host: string;
}) {
  const progress: SavedProgress = {
    id: formRecord.id,
    values: withoutFileContent(values) as Responses,
    currentGroup,
    language,
    versionNumber: formRecord.versionNumber ?? 1,
    restoredForm: true,
  };
  const formData = toBase64(JSON.stringify(progress));
  const title =
    language === "fr" ? formRecord.form.titleFr : formRecord.form.titleEn;
  const resumeLabel =
    language === "fr" ? "Continuer ce formulaire" : "Continue this form";
  const resumeUrl = `${host}/${language}/id/${formRecord.id}/resume`;

  return `<!doctype html>
<html lang="${language}">
<head>
  <meta charset="utf-8">
  <meta name="formId" content="${escapeHtml(formRecord.id)}">
  <title>${escapeHtml(title)}</title>
  <script type="application/json" id="form-data">${JSON.stringify({ data: formData }).replaceAll("<", "\\u003c")}</script>
  <style>
    body { color: #26374a; font: 18px/1.5 sans-serif; margin: 0 auto; max-width: 960px; padding: 2rem; }
    h1, h2 { line-height: 1.25; }
    section { border: 2px solid #a0aec0; border-radius: .5rem; margin: 1rem 0; padding: 1rem; }
    pre { background: #f8fafc; overflow: auto; white-space: pre-wrap; }
    .resume { display: inline-block; background: #26374a; color: white; font-weight: 700; padding: .75rem 1rem; }
  </style>
</head>
<body>
  <main>
    <h1>${escapeHtml(title)}</h1>
    <p><a class="resume" href="${escapeHtml(resumeUrl)}">${resumeLabel}</a></p>
    ${summarizeValues(values)}
  </main>
</body>
</html>`;
}

export function downloadProgressHtml(
  options: Parameters<typeof createProgressHtml>[0],
) {
  const html = createProgressHtml(options);
  const title =
    options.language === "fr"
      ? options.formRecord.form.titleFr
      : options.formRecord.form.titleEn;
  const filename = `${title}-${options.formRecord.id}.html`
    .normalize("NFKD")
    .replace(/[^\w.-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  const url = URL.createObjectURL(
    new Blob([html], { type: "text/html;charset=utf-8" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  queueMicrotask(() => URL.revokeObjectURL(url));
}
