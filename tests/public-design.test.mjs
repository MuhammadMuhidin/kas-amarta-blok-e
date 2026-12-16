import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { getKasScrollPage, getKasSwipePage } from "../lib/public/kasSwipe.mjs";
const read=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");
test("all public routes are included in theme lifecycle",()=>{
  for(const path of ["app/layout.js","components/RouteDocumentTheme.js","components/public/PublicThemePicker.js"]){
    const source=read(path);
    for(const route of ["/","/kas","/pengajuan","/pengaduan","/login","/report"]) assert.ok(source.includes('"'+route+'"'),path+" "+route);
  }
});
test("public navigation has three actions and no duplicate shortcuts",()=>{
  const source=read("components/public/PublicBottomNav.js");
  const css=read("components/public/PublicBottomNav.css");
  const primary=source.match(/const links = \[([\s\S]*?)\];/)[1];
  const services=source.match(/const services = \[([\s\S]*?)\];/)[1];
  assert.deepEqual([...primary.matchAll(/path: "([^"]+)"/g)].map(m=>m[1]), ["/","/kas"]);
  assert.deepEqual([...services.matchAll(/path: "([^"]+)"/g)].map(m=>m[1]), ["/pengajuan","/pengaduan"]);
  assert.match(source,/links\.map\(item => navLink\(item\)\)\}\{moreButton\(\)\}/);
  assert.match(source,/links\.map\(item => navLink\(item, true\)\)\}\{moreButton\(true\)\}/);
  assert.match(source,/open \|\| serviceActive/);
  assert.match(source,/href="\/login"/);
  assert.match(source,/onClick=\{theme\}/);
  assert.doesNotMatch(read("app/page.js"), /public-quick-links/);
  assert.match(css,/repeat\(3,minmax\(0,1fr\)\)/);
  assert.match(css,/\.public-nav-link span\s*\{[^}]*white-space:normal/);
  assert.doesNotMatch(css,/text-overflow:\s*ellipsis/);
});
test("payment and arrears share mobile swipe navigation without horizontal page overflow",()=>{
  for(const path of ["components/public/tabs/PaymentStatusTab.js","components/public/tabs/ArrearsTab.js"]){
    const source=read(path);
    assert.match(source,/<PublicKasPagination enabled=\{!isDesktop && totalPage/);
    assert.match(source,/renderPage=\{renderPage\}\/>/);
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

test("payment cards reserve equal compact rows and keep all status text",()=>{
  const source=read("components/public/tabs/PaymentStatusTab.js");
  const css=read("app/public-design.css");
  const statusSource=read("lib/public/publicCalculations.js");
  assert.match(source,/data-status=\{status.value \|\| "unknown"\}/);
  assert.match(source,/\{status.label\|\|"—"\}/);
  assert.match(source,/onClick=\{\(\)=>setSelectedResident\(person\)\}/);
  assert.doesNotMatch(source.match(/className="public-payment-item"[\s\S]*?<\/button>/)[0],/PublicIcon/);
  for(const label of ["Belum menjadi anggota","Sudah bayar","Dibebaskan","Sedang diproses","Belum bayar"]) assert.ok(statusSource.includes(label));
  assert.match(css,/\.public-payment-grid\s*\{[^}]*grid-auto-rows:1fr/);
  assert.match(css,/\.public-payment-item\s*\{[^}]*min-height:44px/);
  const pill=css.match(/\.public-payment-status\s*\{([^}]+)\}/)[1];
  assert.match(pill,/white-space:normal/);
  assert.match(pill,/max-width:100%/);
  assert.doesNotMatch(pill,/text-overflow|line-clamp|overflow:\s*hidden/);
  assert.match(css,/@media\(min-width:1024px\)\s*\{[^}]*repeat\(4,minmax\(0,1fr\)\)/);
  assert.match(css,/@media\(max-width:380px\)[\s\S]*?\.public-payment-grid\s*\{\s*grid-template-columns:minmax\(0,1fr\)/);
});

test("documentation preview expands into a single infinite horizontal rail",()=>{
  const source=read("components/timeline/TimelineClient.js");
  const repo=read("lib/timelineRepository.js");
  const css=read("app/public-design.css");
  assert.match(repo,/count: "exact"/);
  assert.match(repo,/\.eq\("published", true\)/);
  assert.match(source,/setTotalPosts\(Math.max\(0, Number\(data.total\) \|\| 0\)\)/);
  assert.match(source,/new ResizeObserver\(measure\)/);
  assert.match(source,/storyPosts.slice\(0, totalPosts > storySlots/);
  assert.match(source,/totalPosts - visibleStoryPosts.length/);
  assert.match(source,/offset: storyNextOffset/);
  assert.match(source,/setStoryExpanded\(true\)/);
  assert.match(source,/root: rail/);
  assert.match(source,/mergePosts\(current, nextStories\)/);
  assert.match(source,/rail\.scrollBy/);
  assert.match(source,/storyRequestRef\.current/);
  assert.doesNotMatch(source,/archiveRef|\.showModal\(\)/);
  assert.match(css,/\.timeline-story-rail\.is-expanded\s*\{[^}]*flex-wrap:nowrap[^}]*overflow-x:auto/);
  assert.match(source,/visibleStoryPosts.map/);
  assert.match(css,/grid-template-columns:repeat\(var\(--story-slots,3\),minmax\(0,1fr\)\)/);
  assert.doesNotMatch(css,/\.timeline-story-rail\s*\{[^}]*auto-fill/);
});
test("resident modal close is centered with clearance above divider",()=>{
  const css=read("app/public-design.css");
  assert.match(css,/\.resident-header\s*\{[^}]*align-items:center[^}]*padding-bottom:12px/);
  assert.match(css,/\.public-modal-close\s*\{[^}]*place-items:center[^}]*width:44px;height:44px/);
});

test("public request and complaint forms use consistent house number wording",()=>{
  const request=read("app/pengajuan/page.js");
  const complaint=read("app/pengaduan/page.js");
  assert.match(request,/field.key === "requester_house"/);
  assert.match(request,/\{ \.\.\.field, label: "Nomor Rumah", placeholder: "E3-3" \}/);
  assert.match(complaint,/htmlFor="pengaduan-rumah">Nomor Rumah \*/);
  assert.match(complaint,/placeholder="E3-3"/);
  assert.doesNotMatch(complaint,/Contoh: A-05/);
});

test("public kas compact layout and loading share responsive tracks",()=>{
  const css=read("app/public-design.css");
  const hero=read("components/public/PublicHero.module.css");
  const layout=read("app/kas/layout.js");
  const payment=read("components/public/tabs/PaymentStatusTab.js");
  const skeleton=read("components/public/PublicRouteSkeleton.js");
  const loadingCss=read("components/public/PublicRouteSkeleton.module.css");
  assert.match(layout,/className="public-kas-hero"/);
  assert.match(hero,/font-size:var\(--public-page-title-size,22px\)/);
  assert.match(css,/\.public-kas-tabs button\s*\{[^}]*min-height:var\(--kas-control-height,44px\)[^}]*flex-direction:row/);
  assert.match(css,/\.public-payment-grid\s*\{[^}]*gap:6px/);
  assert.match(css,/\.public-kas-page select\s*\{[^}]*min-height:44px/);
  assert.match(payment,/className="public-payment-period"/);
  const pagination=read("components/public/PublicKasPagination.js");
  assert.match(pagination,/onScroll=\{handleScroll\}/);
  assert.match(pagination,/scroll-snap|public-kas-swipe-viewport/);
  for(const name of ["tab public-kas-tabs","public-payment-period","pay-grid public-payment-grid"]) assert.ok(skeleton.includes(name));
  assert.match(loadingCss,/\.tab, \.gridItem, \.periodSelect\s*\{[^}]*height:44px/);
  assert.doesNotMatch(loadingCss,/height:86px|min-height:64px/);
});

test("period and kas menu use the same control height and expanded documentation has no pagination controls",()=>{
  const css=read("app/public-design.css");
  const timeline=read("components/timeline/TimelineClient.js");
  assert.match(css,/--kas-control-height:44px/);
  for(const selector of [/\.public-kas-tabs button\s*\{([^}]+)\}/,/\.public-payment-period select\s*\{([^}]+)\}/]){
    const rule=css.match(selector)[1];
    assert.match(rule,/(?:^|[;\s])height:var\(--kas-control-height,44px\)/);
    assert.match(rule,/min-height:var\(--kas-control-height,44px\)/);
    assert.match(rule,/box-sizing:border-box/);
  }
  assert.doesNotMatch(timeline,/timeline-story-controls/);
  assert.doesNotMatch(css,/\.timeline-story-controls/);
  assert.match(timeline,/root: rail/);
  assert.match(timeline,/rail\.scrollBy/);
});

test("public hero renders immediately with no duplicate timeline heading or navigation-dependent sizing",()=>{
  const hero=read("components/public/PublicHero.js");
  const page=read("app/page.js");
  const css=read("app/public-design.css");
  const timeline=read("components/timeline/TimelineClient.js");
  assert.doesNotMatch(hero,/data-enter/);
  assert.equal((page.match(/<PublicHero\b/g)||[]).length,1);
  assert.match(page,/title="Kegiatan warga\." description="Ruang informasi kegiatan warga dan dokumentasi lingkungan\."/);
  assert.doesNotMatch(timeline,/<header className="hero-header timeline-hero"/);
  assert.match(css,/^\.public-home-hero-wrap, body:has\(\.public-site-header\)/m);
  assert.match(css,/^\.public-home-hero-wrap\s*\{[^}]*padding-top:0!important/m);
  assert.match(timeline,/\{loading \? <TimelineSkeleton/);
});

test("desktop cash payment and arrears extend vertically while mobile pagination remains",()=>{
  const client=read("components/public/PublicPageClient.js");
  const payment=read("components/public/tabs/PaymentStatusTab.js");
  const arrears=read("components/public/tabs/ArrearsTab.js");
  const skeleton=read("components/public/PublicRouteSkeleton.js");
  const css=read("app/public-design.css");
  assert.match(client,/const desktopQuery = "\(min-width: 768px\)"/);
  assert.match(client,/const desktopPaymentChunk = 40/);
  assert.match(client,/const desktopArrearsChunk = 20/);
  assert.match(client,/const perPagePay = 20/);
  assert.match(client,/const perPageInsight = 5/);
  assert.match(client,/useSyncExternalStore\(subscribeDesktop, getDesktopSnapshot, getServerDesktopSnapshot\)/);
  assert.match(client,/setLoadedPayment\(desktopPaymentChunk\);\s*setSelectedPeriod\(period\)/);
  for(const [source,list] of [[payment,"paymentList"],[arrears,"insightResult"]]){
    assert.ok(source.includes("isDesktop ? "+list+".slice(0, loadedCount)"));
    assert.ok(source.includes("isDesktop && loadedCount < "+list+".length"));
    assert.match(source,/!isDesktop && totalPage/);
    assert.match(source,/onClick=\{onLoadMore\}>Muat lebih banyak/);
  }
  assert.match(skeleton,/public-kas-skeleton-grid[\s\S]*?length: 40/);
  assert.match(css,/@media\(width < 768px\)\s*\{\s*\.public-kas-skeleton-grid > :nth-child\(n\+11\)\s*\{ display:none; \}/);
});

test("desktop PDF report fills available viewport without changing mobile viewer",()=>{
  const css=read("app/public-design.css");
  assert.match(css,/\.public-report-viewer\s*\{[^}]*height:clamp\(320px,70dvh,900px\)/);
  const desktop=css.match(/@media\(min-width:768px\)\s*\{([\s\S]*?)\n\}/)[1];
  assert.match(desktop,/\.public-report-page\s*\{[^}]*display:flex[^}]*flex-direction:column[^}]*height:100dvh/);
  assert.match(desktop,/\.public-report-card\s*\{[^}]*flex:1 1 auto[^}]*min-height:0/);
  assert.match(desktop,/\.public-report-viewer\s*\{[^}]*flex:1 1 0[^}]*min-height:0[^}]*height:auto/);
  assert.match(read("app/report/page.js"),/defaultScale=\{SpecialZoomLevel.PageFit\}/);
});

test("desktop behavior follows the public navigation breakpoint",()=>{
  const nav=read("components/public/PublicBottomNav.css");
  const client=read("components/public/PublicPageClient.js");
  const css=read("app/public-design.css");
  assert.match(nav,/@media\(min-width:768px\)/);
  assert.match(client,/const desktopQuery = "\(min-width: 768px\)"/);
  assert.match(css,/@media\(min-width:768px\)\s*\{[\s\S]*?\.public-report-viewer\s*\{[^}]*flex:1 1 0/);
  assert.match(css,/@media\(min-width:1024px\)\s*\{[^}]*repeat\(4,minmax\(0,1fr\)\)/);
});

test("all public page titles share one responsive font size and compact introduction",()=>{
  const css=read("app/public-design.css");
  const hero=read("components/public/PublicHero.module.css");
  assert.match(css,/:root\s*\{\s*--public-page-title-size:22px/);
  assert.match(css,/@media\(min-width:768px\)\s*\{\s*:root\s*\{\s*--public-page-title-size:26px/);
  assert.match(hero,/\.hero h1\s*\{[^}]*font-size:var\(--public-page-title-size,22px\)/);
  assert.doesNotMatch(hero,/\.hero:global\(\.public-kas-hero\) h1/);
  for(const selector of [/\.public-login-card h1\s*\{([^}]+)\}/,/\.public-report-heading h1\s*\{([^}]+)\}/]){
    assert.match(css.match(selector)[1],/font-size:var\(--public-page-title-size,22px\)/);
  }
  assert.match(hero,/\.hero p\s*\{[^}]*font-size:12px/);
  assert.doesNotMatch(hero,/\.hero:global\(\.public-kas-hero\)/);
});

test("public header and page introductions use the same gutters and stable compact spacing",()=>{
  const css=read("app/public-design.css");
  const nav=read("components/public/PublicBottomNav.css");
  const hero=read("components/public/PublicHero.module.css");
  assert.match(css,/:root\s*\{[^}]*--public-gutter:clamp\(16px,3vw,32px\)[^}]*--public-max:1100px/);
  assert.match(css,/\.public-home-hero-wrap\s*\{[^}]*box-sizing:border-box/);
  assert.match(css,/\.public-home-hero-wrap, body:[^\n]*padding-inline:var\(--public-gutter,16px\)!important/);
  assert.match(nav,/\.public-header-inner\s*\{[^}]*max-width:var\(--public-max,1100px\)[^}]*padding:12px var\(--public-gutter,16px\)/);
  assert.match(hero,/\.hero\s*\{[^}]*gap:4px[^}]*padding:16px 0 8px/);
  assert.match(nav,/\.public-brand strong\s*\{[^}]*font-size:15px/);
  assert.match(nav,/\.public-brand small\s*\{[^}]*font-size:12px/);
});

test("payment and arrears share native full-width scroll snap without pagination buttons",()=>{
  const css=read("app/public-design.css");
  const pagination=read("components/public/PublicKasPagination.js");
  assert.doesNotMatch(pagination,/<button|PublicIcon|onTouchMove|onTouchEnd|preventDefault\(\).*touch/);
  assert.match(pagination,/if \(!scrollEnabled\) return renderPage\(items\)/);
  assert.match(pagination,/aria-live="polite"/);
  assert.doesNotMatch(pagination,/>Geser kiri \/ kanan</);
  assert.match(pagination,/Array.from\(\{ length: totalPages \}/);
  assert.match(pagination,/items.slice\(index \* pageSize, \(index \+ 1\) \* pageSize\)/);
  assert.match(pagination,/onScroll=\{handleScroll\}/);
  assert.match(pagination,/ArrowLeft/);
  assert.match(pagination,/prefers-reduced-motion: reduce/);
  assert.match(pagination,/new ResizeObserver\(sync\)/);
  assert.match(pagination,/position.current.page !== page \|\| position.current.width !== width/);
  assert.match(pagination,/if \(!active \|\| !viewport.clientWidth\) return/);
  const rail=css.match(/\.public-kas-swipe-viewport\s*\{([^}]+)\}/)[1];
  for(const rule of ["overflow-x:auto","scroll-snap-type:x mandatory","touch-action:pan-x pan-y pinch-zoom","overscroll-behavior-x:contain"]) assert.ok(rail.includes(rule),rule);
  assert.match(css,/\.public-kas-swipe-page\s*\{[^}]*flex:0 0 100%[^}]*scroll-snap-align:start[^}]*scroll-snap-stop:always/);
  assert.doesNotMatch(css,/kasSwipeEnterNext|kasSwipeEnterPrevious|public-kas-swipe-drag/);
  const payment=read("components/public/tabs/PaymentStatusTab.js");
  const arrears=read("components/public/tabs/ArrearsTab.js");
  assert.match(payment,/enabled=\{!isDesktop && totalPagePay>1\} active=\{active\} page=\{page\} totalPages=\{totalPagePay\} onPageChange=\{setPaySlideIndex\} key=\{selectedPeriod\} items=\{items\} pageSize=\{perPagePay\}/);
  assert.match(arrears,/enabled=\{!isDesktop && totalPageInsight>1\} active=\{active\} page=\{page\} totalPages=\{totalPageInsight\} onPageChange=\{setInsightSlideIndex\} items=\{items\} pageSize=\{perPageInsight\}/);
});
test("native swipe page calculation follows the nearest page and never wraps",()=>{
  for(const [offset,width,count,expected] of [[0,320,3,0],[159,320,3,0],[160,320,3,1],[320,320,3,1],[479,320,3,1],[480,320,3,2],[640,320,3,2],[999,320,3,2],[-20,320,3,0],[20,0,3,0],[320,320,1,0],[375,375,5,1]]) assert.equal(getKasScrollPage(offset,width,count),expected);
  assert.equal(getKasSwipePage(0,3,-1),0);
  assert.equal(getKasSwipePage(0,3,1),1);
  assert.equal(getKasSwipePage(2,3,1),2);
  assert.equal(getKasSwipePage(2,3,-1),1);
});
test("mobile expense details keep date and amount compact and notes wrapping",()=>{
  const source=read("components/public/tabs/InsightTab.js");
  const css=read("app/public-design.css");
  for(const [label,expression] of [["Tanggal","formatDate(expense.date)"],["Keterangan","renderCashflowNote(expense.note, expense.receipt_url)"],["Nominal","formatMoney(expense.amount)"]]){
    assert.ok(source.includes('role="cell">{'+expression+'}'));
    assert.ok(source.includes('scope="col">'+label+'</th>'));
  }
  const mobile=css.slice(css.lastIndexOf("@media (width < 768px)"));
  assert.match(mobile,/\.insight-detail-table tbody tr\s*\{[^}]*display:flex[^}]*flex-wrap:wrap/);
  const cell=mobile.match(/\.detail-table\.insight-detail-table tbody tr td\s*\{([^}]+)\}/)[1];
  for(const rule of ["display:block!important","width:auto!important","white-space:normal!important","overflow:visible!important","overflow-wrap:anywhere!important"]) assert.ok(cell.includes(rule));
  assert.match(mobile,/\.detail-table\.insight-detail-table tbody tr td:first-child\s*\{[^}]*width:auto!important[^}]*white-space:nowrap!important/);
  assert.match(mobile,/\.detail-table\.insight-detail-table tbody tr td:nth-child\(2\)\s*\{[^}]*width:100%!important/);
  assert.match(mobile,/\.detail-table\.insight-detail-table tbody tr td:last-child\s*\{[^}]*width:auto!important/);
  assert.match(mobile,/\.insight-detail-modal-section\s*\{[^}]*min-height:0[^}]*overflow-y:auto/);
  assert.match(source,/onOpenReceipt\(receiptUrl, note\)/);
});

test("public header uses the existing residence emblem and a responsive readable wordmark",()=>{
  const source=read("components/public/PublicBottomNav.js");
  const css=read("components/public/PublicBottomNav.css");
  assert.match(source,/<img className="public-brand-logo" src="\/logo\.png" alt="" width=\{44\} height=\{44\}/);
  assert.match(source,/<strong>Amarta Residence<\/strong>/);
  assert.match(source,/<small>Blok E <span aria-hidden="true">·<\/span> Portal Warga<\/small>/);
  assert.match(css,/\.public-brand\s*\{[^}]*grid-template-columns:44px minmax\(0,1fr\)[^}]*align-items:center/);
  assert.match(css,/\.public-brand-logo\s*\{[^}]*width:44px[^}]*height:44px[^}]*object-fit:contain/);
  assert.match(css,/\.public-brand-copy\s*\{[^}]*min-width:0/);
  assert.doesNotMatch(css.match(/\.public-brand\s*\{([^}]+)\}/)[1],/overflow:hidden|white-space:nowrap|text-overflow/);
});

test("resident receipt and proof submission use the same flat themed primary action",()=>{
  const receipt=read("components/public/ResidentDetailModal.js");
  const proof=read("components/public/PaymentProofUploadForm.js");
  const css=read("app/public-design.css");
  for(const source of [receipt,proof]) assert.match(source,/className="public-primary-button public-resident-action"/);
  assert.doesNotMatch(proof,/submitButtonStyle|boxShadow|rgba\(16, 185, 129/);
  assert.equal((proof.match(/border: "1px solid var\(--border\)"/g)||[]).length,2);
  assert.match(proof,/type="submit"[\s\S]*?disabled=\{blocked\}/);
  assert.match(receipt,/disabled=\{isLoading \|\| \(!receiptData && !receiptError\)\}/);
  const rule=css.match(/\.public-primary-button\.public-resident-action\s*\{([^}]+)\}/)[1];
  for(const property of ["width:100%","padding:14px 16px","border-radius:10px","background:var(--primary)","color:var(--tab-active-text)","font-size:15px","font-weight:700","box-shadow:none"]) assert.ok(rule.includes(property),property);
  assert.doesNotMatch(rule,/gradient|rgba/);
});
