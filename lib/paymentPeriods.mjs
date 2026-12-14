export const START_PAYMENT_PERIOD = "2026-02";

export function isValidPeriod(period) {
  return typeof period === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(period);
}

function periodIndex(period) {
  return Number(period.slice(0, 4)) * 12 + Number(period.slice(5, 7)) - 1;
}

export function listPaymentPeriods(start, end, inclusive = true) {
  if (!isValidPeriod(start) || !isValidPeriod(end)) return [];
  const result = [];
  const last = periodIndex(end) - (inclusive ? 0 : 1);
  for (let index = periodIndex(start); index <= last; index += 1) {
    const year = String(Math.floor(index / 12)).padStart(4, "0");
    const month = String(index % 12 + 1).padStart(2, "0");
    result.push(`${year}-${month}`);
  }
  return result;
}

export function getEffectiveStartPeriod(joinPeriod) {
  if (!isValidPeriod(joinPeriod)) return "";
  return joinPeriod < START_PAYMENT_PERIOD ? START_PAYMENT_PERIOD : joinPeriod;
}

// Unpaid past periods only; invalid join dates must not create fictional arrears.
export function getPersonArrears(person, payments, untilPeriod, normalize) {
  if (!person) return [];
  const joinPeriod = normalize(person.join_date).slice(0, 7);
  const start = getEffectiveStartPeriod(joinPeriod);
  const waived = new Set(normalizeWaivedPeriods(person.waived_periods));
  return listPaymentPeriods(start, untilPeriod, false).filter((period) =>
    !waived.has(period) && !hasRecordedPayment(person, payments, period),
  );
}

export function normalizeWaivedPeriods(value){
  // Recover legacy JSONB string values written by the previous API.
  if(typeof value==="string"){try{value=JSON.parse(value);}catch{return [];}}
  return Array.isArray(value)?[...new Set(value.filter(isValidPeriod))].sort():[];
}

export function prepareWaiver(existing, requested, reason){
  if(!Array.isArray(requested)||!requested.length||!requested.every(isValidPeriod))return {error:"Periode pembebasan tidak valid"};
  if(typeof reason!=="string"||!reason.trim()||reason.trim().length>2000)return {error:"Alasan pembebasan wajib diisi (maksimal 2000 karakter)"};
  const oldValue=normalizeWaivedPeriods(existing);
  const periods=normalizeWaivedPeriods(requested);
  return {oldValue,periods,value:normalizeWaivedPeriods([...oldValue,...periods]),reason:reason.trim()};
}

export function isWaivedPeriod(person, period) {
  return normalizeWaivedPeriods(person?.waived_periods).includes(String(period ?? "").slice(0, 7));
}

export function hasRecordedPayment(person, payments, period) {
  const id = String(person?.id ?? "").trim();
  const house = String(person?.house ?? "").trim();
  return payments.some((payment) => String(payment.period ?? "").slice(0, 7) === period &&
    ((id && String(payment.person_id ?? "").trim() === id) ||
     (house && String(payment.person_house ?? "").trim() === house)));
}
