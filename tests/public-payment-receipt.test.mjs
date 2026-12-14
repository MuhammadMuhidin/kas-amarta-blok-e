import test from "node:test";
import assert from "node:assert/strict";
import { buildReceiptData, formatReceiptPeriod, formatReceiptDate, formatReceiptDownloadTime } from "../lib/public/paymentReceipt.mjs";
const fixture = {
  "resident": {
    "id": "1",
    "house": "E6-7",
    "paid": true
  },
  "selectedPeriod": "2026-12",
  "payments": [
    {
      "id": "PAY-1103549754",
      "person_id": "1",
      "person_house": "E6-7",
      "period": "2026-12",
      "amount": 25000,
      "date": "2026-12-14"
    }
  ],
  "details": {
    "paymentId": "PAY-1103549754",
    "status": "ready",
    "proof": null,
    "trashAmount": 25000
  }
};

test("receipt uses recorded cash and trash amounts and full payment reference", () => {
  const receipt = buildReceiptData(fixture);
  assert.equal(receipt.totalAmount, 50000);
  assert.equal(receipt.receiptNo, "KWT-PAY-1103549754-202612");
  assert.equal(buildReceiptData({...fixture,details:{...fixture.details,trashAmount:0}}).totalAmount,25000);
});
test("receipt refuses stale, loading, failed and malformed data", () => {
  for (const patch of [{paymentId:"another"},{status:"loading"},{status:"error"},{trashAmount:null},{trashAmount:"bad"},{trashAmount:-1}]) {
    assert.equal(buildReceiptData({...fixture,details:{...fixture.details,...patch}}),null);
  }
  assert.equal(buildReceiptData({...fixture,payments:[...fixture.payments,...fixture.payments]}),null);
});
test("waived, unpaid and not-applicable periods do not issue receipts", () => {
  for (const patch of [{waived:true},{paid:false},{notApplicable:true}]) assert.equal(buildReceiptData({...fixture,resident:{...fixture.resident,...patch}}),null);
});
test("dates and months use Indonesian locale and Jakarta timezone", () => {
  assert.equal(formatReceiptPeriod("2026-12"),"Desember 2026");
  assert.equal(formatReceiptDate("2026-12-13T18:00:00Z"),"14 Desember 2026");
  assert.match(formatReceiptDownloadTime(new Date("2026-12-14T10:32:00Z")),/17[.:]32 WIB$/);
});
