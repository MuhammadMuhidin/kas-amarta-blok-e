import test from "node:test";
import assert from "node:assert/strict";
import { listPaymentPeriods, getPersonArrears, normalizeWaivedPeriods, prepareWaiver, isWaivedPeriod, hasRecordedPayment } from "../lib/paymentPeriods.mjs";

const normalize = (value) => String(value || "").trim();
const person = { id: "1", house: "E1", join_date: "2026-02-01" };
const paid = [{ person_id: "1", person_house: "E1", period: "2026-03" }];

test("includes months without payment records and crosses year boundaries", () => {
  assert.deepEqual(listPaymentPeriods("2026-02", "2026-04"), ["2026-02", "2026-03", "2026-04"]);
  assert.deepEqual(listPaymentPeriods("2026-12", "2027-02"), ["2026-12", "2027-01", "2027-02"]);
});

test("invalid and reversed ranges terminate safely", () => {
  for (const invalid of ["", "2026-0x", "2026-00", "2026-13", "2026-2", null]) {
    assert.deepEqual(listPaymentPeriods(invalid, "2026-12"), []);
    assert.deepEqual(listPaymentPeriods("2026-02", invalid), []);
  }
  assert.deepEqual(listPaymentPeriods("2027-01", "2026-12"), []);
});

test("arrears exclude paid periods, current selection, and months before launch", () => {
  assert.deepEqual(getPersonArrears(person, paid, "2026-05", normalize), ["2026-02", "2026-04"]);
  assert.deepEqual(getPersonArrears({ ...person, join_date: "2025-01-01" }, paid, "2026-03", normalize), ["2026-02"]);
});

test("malformed or absent join dates and invalid selection do not freeze the payment tab", () => {
  for (const join_date of ["2026-0x", "2026-13", "", null, "2027-01-01"]) {
    assert.deepEqual(getPersonArrears({ ...person, join_date }, paid, "2026-12", normalize), []);
  }
  assert.deepEqual(getPersonArrears(person, paid, "2026-xx", normalize), []);
});

test("waived periods are excluded without crashing on malformed waiver data", () => {
  assert.deepEqual(getPersonArrears({ ...person, waived_periods: ["2026-02"] }, paid, "2026-05", normalize), ["2026-04"]);
  assert.deepEqual(getPersonArrears({ ...person, waived_periods: {} }, paid, "2026-05", normalize), ["2026-02", "2026-04"]);
});

test("waiver persists a real JSON array, preserves old periods and validates reason", () => {
  const actual = prepareWaiver('["2026-08"]', ["2026-09", "2026-09"], " RW decision ");
  assert.deepEqual(actual, { oldValue: ["2026-08"], periods: ["2026-09"], value: ["2026-08", "2026-09"], reason: "RW decision" });
  assert.ok(prepareWaiver([], ["2026-13"], "reason").error);
  assert.ok(prepareWaiver([], ["2026-08"], " ").error);
  assert.ok(prepareWaiver([], [], "reason").error);
  assert.deepEqual(normalizeWaivedPeriods('["2026-08"]'), ["2026-08"]);
  assert.deepEqual(getPersonArrears({ ...person, waived_periods: '["2026-02"]' }, paid, "2026-05", normalize), ["2026-04"]);
});

test("waived status is period-specific and paid detection matches house or member ID", () => {
  assert.equal(isWaivedPeriod({ waived_periods: '["2026-08"]' }, "2026-08"), true);
  assert.equal(isWaivedPeriod({ waived_periods: ["2026-08"] }, "2026-09"), false);
  assert.equal(hasRecordedPayment(person, [{ person_id: "1", person_house: "old", period: "2026-08" }], "2026-08"), true);
  assert.equal(hasRecordedPayment(person, [{ person_id: "old", person_house: "E1", period: "2026-08" }], "2026-08"), true);
});
