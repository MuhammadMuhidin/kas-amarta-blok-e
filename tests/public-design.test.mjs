import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");
test("all public routes are included in theme lifecycle",()=>{
  for(const path of ["app/layout.js","components/RouteDocumentTheme.js","components/public/PublicThemePicker.js"]){
    const source=read(path);
    for(const route of ["/","/kas","/pengajuan","/pengaduan","/login","/report"]) assert.ok(source.includes('"'+route+'"'),path+" "+route);
  }
});
test("public navigation has five actions and wrapping labels",()=>{
  const source=read("components/public/PublicBottomNav.js");
  const css=read("components/public/PublicBottomNav.css");
  for(const route of ["/","/kas","/pengajuan","/pengaduan","/login"]) assert.ok(source.includes('"'+route+'"'));
  assert.match(css,/repeat\(5,minmax\(0,1fr\)\)/);
  assert.match(css,/\.public-nav-link span\s*\{[^}]*white-space:normal/);
  assert.doesNotMatch(css,/text-overflow:\s*ellipsis/);
});
test("payment and arrears pagination no longer requires horizontal scrolling",()=>{
  for(const path of ["components/public/tabs/PaymentStatusTab.js","components/public/tabs/ArrearsTab.js"]){
    const source=read(path);
    assert.ok(source.includes("Sebelumnya")&&source.includes("Berikutnya"));
    assert.doesNotMatch(source,/scrollLeft|onScroll=/);
  }
});
test("finance and authentication contracts remain reachable",()=>{
  assert.match(read("components/public/tabs/CashflowTab.js"),/onOpenReceipt\(receiptUrl, note\)/);
  assert.match(read("components/public/ResidentDetailModal.js"),/downloadSinglePaymentReceiptMinimalist/);
  assert.match(read("components/public/ResidentDetailModal.js"),/PaymentProofUploadForm/);
  assert.match(read("app/report/page.js"),/\/api\/report\/pdf\?download=1/);
  const login=read("app/login/page.js");
  for(const action of ["requestOtp","submit","handleConfirmRegister","Register Passkey"]) assert.ok(login.includes(action));
});
