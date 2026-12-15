const BYTES_PER_KB = 1024;
const BYTES_PER_MB = 1024 * 1024;

export const bytesToMb = (bytes: number) => Math.round((bytes / BYTES_PER_MB) * 100) / 100;

export const bytesToKbOrMbString = (
  bytes: number,
  language?: string
): { size: number | string; unit: "bytes" | "KB" | "MB" } => {
  if (bytes < 500) return { size: bytes, unit: "bytes" };
  if (bytes < 1040000) return { size: Math.round(bytes / BYTES_PER_KB), unit: "KB" };

  const size = bytesToMb(bytes);
  return {
    size: language
      ? new Intl.NumberFormat(language === "fr" ? "fr-CA" : "en-CA", {
          maximumFractionDigits: 2,
        }).format(size)
      : size,
    unit: "MB",
  };
};
