import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const formatNumber = (value?: number | null, options?: Intl.NumberFormatOptions) => {
  if (value === undefined || value === null || Number.isNaN(value)) {
    return "—";
  }
  return new Intl.NumberFormat("en-US", options).format(value);
};

export const dataUrlFromBase64 = (data?: string | null) =>
  data ? `data:image/png;base64,${data}` : undefined;

export const parseYearsInput = (raw?: string): number[] | undefined => {
  if (!raw) return undefined;

  const cleaned = raw.trim();
  if (!cleaned) return undefined;

  const years = new Set<number>();
  const rangeSeparators = ["-", "–", ":"];
  const hasRange = rangeSeparators.some((sep) => cleaned.includes(sep));

  if (hasRange) {
    const normalized = rangeSeparators.reduce(
      (acc, sep) => acc.replaceAll(sep, "-"),
      cleaned,
    );
    const [startStr, endStr] = normalized.split("-").map((part) => part.trim());
    const start = Number.parseInt(startStr, 10);
    const end = Number.parseInt(endStr, 10);
    if (!Number.isNaN(start) && !Number.isNaN(end) && end >= start) {
      for (let year = start; year <= end; year += 1) {
        years.add(year);
      }
    }
  }

  if (cleaned.includes(",")) {
    cleaned.split(",").forEach((part) => {
      const parsed = Number.parseInt(part.trim(), 10);
      if (!Number.isNaN(parsed)) {
        years.add(parsed);
      }
    });
  }

  const singleYear = Number.parseInt(cleaned, 10);
  if (!Number.isNaN(singleYear)) {
    years.add(singleYear);
  }

  return years.size ? Array.from(years).sort() : undefined;
};

