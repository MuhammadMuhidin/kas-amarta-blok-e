export const JAKARTA_TIME_ZONE = "Asia/Jakarta";

function isDateOnly(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(value || ""));
}

function parseDisplayDate(value) {
  const normalized = String(value || "").trim();

  if (!normalized) return null;
  if (isDateOnly(normalized)) {
    return new Date(`${normalized}T00:00:00+07:00`);
  }

  return new Date(normalized);
}

export function getLocalDateString(date = new Date(), timeZone = JAKARTA_TIME_ZONE) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));

  return `${values.year}-${values.month}-${values.day}`;
}

export function getJakartaDateString(date = new Date()) {
  return getLocalDateString(date, JAKARTA_TIME_ZONE);
}

export function formatJakartaDate(value, locale = "id-ID") {
  if (!value) return "-";

  const date = parseDisplayDate(value);
  if (!date || Number.isNaN(date.getTime())) return String(value);

  return date.toLocaleDateString(locale, {
    timeZone: JAKARTA_TIME_ZONE,
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function formatJakartaDateTime(value, locale = "id-ID") {
  if (!value) return "-";

  const date = parseDisplayDate(value);
  if (!date || Number.isNaN(date.getTime())) return String(value);

  return date.toLocaleString(locale, {
    timeZone: JAKARTA_TIME_ZONE,
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatJakartaDateTimeLong(value, locale = "id-ID") {
  if (!value) return "-";

  const date = parseDisplayDate(value);
  if (!date || Number.isNaN(date.getTime())) return String(value);

  return date.toLocaleString(locale, {
    timeZone: JAKARTA_TIME_ZONE,
    dateStyle: "medium",
    timeStyle: "short",
  });
}

// Month keys must come from the Jakarta calendar: between 00:00 and 07:00 WIB
// the UTC date is still in the previous month.
export function getJakartaMonthKey(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: JAKARTA_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
  }).formatToParts(date);

  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}`;
}

export function getJakartaMonthShiftKey(date = new Date(), monthShift = 0) {
  const [year, month] = getJakartaMonthKey(date).split("-").map(Number);
  const shifted = new Date(Date.UTC(year, month - 1 + monthShift, 1));

  return `${shifted.getUTCFullYear()}-${String(shifted.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function getPreviousJakartaMonthKey(date = new Date()) {
  return getJakartaMonthShiftKey(date, -1);
}

export function getJakartaMonthName(monthKey) {
  const normalized = String(monthKey || "");

  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(normalized)) return "-";

  return new Date(`${normalized}-01T00:00:00+07:00`).toLocaleString("id-ID", {
    month: "long",
    year: "numeric",
    timeZone: JAKARTA_TIME_ZONE,
  });
}

export function getJakartaMonthKeyFromValue(value) {
  const raw = String(value || "").trim();

  if (!raw) return "";

  const date = /^\d{4}-\d{2}-\d{2}$/.test(raw)
    ? new Date(`${raw}T00:00:00+07:00`)
    : new Date(raw);

  if (Number.isNaN(date.getTime())) return "";

  return getJakartaMonthKey(date);
}
