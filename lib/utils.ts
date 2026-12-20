import { clsx } from "clsx";
import type { ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      radius: ["icon", "logo"],
      text: ["2xs", "caption"],
      tracking: ["heading", "title"],
    },
  },
});

export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));

const HYDRATION_STABLE_LOCALE = "en-US";
const HYDRATION_STABLE_TIME_ZONE = "UTC";

const dateFormatter = new Intl.DateTimeFormat(HYDRATION_STABLE_LOCALE, {
  day: "2-digit",
  month: "long",
  timeZone: HYDRATION_STABLE_TIME_ZONE,
  year: "numeric",
});

const countFormatter = new Intl.NumberFormat(HYDRATION_STABLE_LOCALE);

/** Formats an ISO date as `09 April, 2026` in UTC. */
export const formatDate = (iso: string) => {
  const parts = dateFormatter.formatToParts(new Date(iso));

  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((entry) => entry.type === type)?.value ?? "";

  return `${part("day")} ${part("month")}, ${part("year")}`;
};

export const formatCount = (count: number) => countFormatter.format(count);
