import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");

test("payment proof submission service exports all named imports used by its API", () => {
  const service = read("features/paymentProof/paymentProofService.js");
  const route = read("app/api/payment-proofs/route.js");
  const imports = [...route.matchAll(/import\s*\{([^}]+)\}\s*from\s*"@\/features\/paymentProof\/paymentProofService"/g)];
  assert.ok(imports.length > 0);
  const names = imports.flatMap(match => match[1].split(",").map(name => name.trim()).filter(Boolean));
  assert.ok(names.includes("notifyAdminPaymentProofSubmitted"));
  for (const name of names) {
    assert.match(service, new RegExp("\\bexport\\s+(?:async\\s+)?function\\s+" + name + "\\s*\\("), name);
  }
  assert.match(route, /await notifyAdminPaymentProofSubmitted\(\{/);
  assert.match(route, /await queuePaymentProofSubmittedNotification\(\{/);
  assert.match(service, /return sendAlertEmail\(\{/);
});
