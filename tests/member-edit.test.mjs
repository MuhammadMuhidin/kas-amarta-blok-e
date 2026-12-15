import test from "node:test";
import assert from "node:assert/strict";
import { getMemberChanges, readMemberDraft, validateMemberChanges } from "../lib/memberEdit.mjs";

const original = { active: "Y", trash: "N", join_date: "2026-01-01" };
test("join date change is read directly from native form data", () => {
  const form = new FormData();
  form.set("active", "Y");
  form.set("trash", "N");
  form.set("join_date", "2026-02-01");
  const draft = readMemberDraft(form, original);
  assert.deepEqual(getMemberChanges(original, draft), ["join_date"]);
  assert.equal(validateMemberChanges(original, draft), "");
});
test("only changed fields need validation", () => {
  const member = { ...original, trash: "" };
  assert.equal(validateMemberChanges(member, { ...member, join_date: "2026-02-01" }), "");
  assert.deepEqual(getMemberChanges(original, { ...original, active: "N", trash: "Y" }), ["active", "trash"]);
});
test("unchanged, cleared and impossible dates cannot be submitted", () => {
  assert.equal(validateMemberChanges(original, original), "No changes to save.");
  for (const join_date of ["", "2026-02-30", "2026-13-01"]) {
    assert.equal(validateMemberChanges(original, { ...original, join_date }), "Select a valid Join Date.");
  }
});
test("confirmation retry skips already saved fields", () => {
  const draft = { ...original, active: "N", join_date: "2026-03-01" };
  assert.deepEqual(getMemberChanges({ ...original, active: "N" }, draft), ["join_date"]);
});
