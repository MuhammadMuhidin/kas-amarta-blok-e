"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import ArrearsTab from "@/components/public/tabs/ArrearsTab";
import CashflowTab from "@/components/public/tabs/CashflowTab";
import InsightTab from "@/components/public/tabs/InsightTab";
import PaymentStatusTab from "@/components/public/tabs/PaymentStatusTab";
import KasLoadingView from "@/components/public/KasLoadingView";
import PublicTabs from "@/components/public/PublicTabs";
import ReceiptPreviewModal from "@/components/public/ReceiptPreviewModal";
import ResidentDetailModal from "@/components/public/ResidentDetailModal";
import useAnimatedNumber from "@/hooks/public/useAnimatedNumber";
import usePublicSummary from "@/hooks/public/usePublicSummary";
import {
  buildInsightResult,
  buildPaymentList,
  calculateBalanceDelta,
  calculateBalanceDeltaAmount,
  calculateCashflowTotals,
  calculateExpenseDelta,
  calculateExpenseDeltaAmount,
  countPaidInLastPeriod,
  filterCashflows,
} from "@/lib/public/publicCalculations";
import { formatCashflowNote } from "@/lib/public/publicFormatters";

const perPagePay = 20;
const perPageInsight = 4;
const chunk = 20;
const desktopPaymentChunk = 40;
const desktopArrearsChunk = 20;
const desktopQuery = "(min-width: 1024px)";

function subscribeDesktop(callback) {
  const media = window.matchMedia(desktopQuery);
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}
function getDesktopSnapshot() {
  return window.matchMedia(desktopQuery).matches;
}
function getServerDesktopSnapshot() {
  return false;
}

export default function PublicPageClient() {
  const router = useRouter();
  const isDesktop = useSyncExternalStore(subscribeDesktop, getDesktopSnapshot, getServerDesktopSnapshot);
  const { data, insight, loading, error, selectedPeriod, setSelectedPeriod, reload } = usePublicSummary();

  const [activeTab, setActiveTab] = useState("payment");
  const [searchTerm, setSearchTerm] = useState("");
  const [loadedCashflow, setLoadedCashflow] = useState(20);
  const [loadedPayment, setLoadedPayment] = useState(desktopPaymentChunk);
  const [loadedArrears, setLoadedArrears] = useState(desktopArrearsChunk);
  const [showInsightModal, setShowInsightModal] = useState(false);
  const [modalType, setModalType] = useState("last");
  const [paySlideIndex, setPaySlideIndex] = useState(0);
  const [insightSlideIndex, setInsightSlideIndex] = useState(0);
  const [selectedResident, setSelectedResident] = useState(null);
  const [selectedReceipt, setSelectedReceipt] = useState(null);
  const [receiptPreviewError, setReceiptPreviewError] = useState(false);

  function downloadPDF() {
    router.push("/report");
  }

  function openReceiptPreview(receiptUrl, note = "") {
    setReceiptPreviewError(false);
    setSelectedReceipt({ url: receiptUrl, note: formatCashflowNote(note) });
  }

  function closeReceiptPreview() {
    setSelectedReceipt(null);
    setReceiptPreviewError(false);
  }

  const visiblePeriods = useMemo(() => {
    const now = new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Jakarta" }));
    const cutoff = new Date(now);
    cutoff.setMonth(cutoff.getMonth() - 5);
    const cutoffStr = cutoff.toISOString().slice(0, 7);
    return data.periods.filter((p) => p.slice(0, 7) >= cutoffStr).sort();
  }, [data.periods]);

  const paymentList = useMemo(
    () => buildPaymentList({
      persons: data.persons,
      payments: data.payments,
      paymentConfirmations: data.payment_confirmations,
      selectedPeriod,
    }),
    [data.persons, data.payments, data.payment_confirmations, selectedPeriod],
  );

  const totalPagePay = Math.max(1, Math.ceil(paymentList.length / perPagePay));

  const filteredCashflow = useMemo(
    () => filterCashflows(data.cashflows, searchTerm),
    [data.cashflows, searchTerm],
  );

  const totals = useMemo(
    () => calculateCashflowTotals(data.cashflows),
    [data.cashflows],
  );

  const animatedIncome = useAnimatedNumber(activeTab === "cashflow" ? totals.inc : 0);
  const animatedExpense = useAnimatedNumber(activeTab === "cashflow" ? totals.exp : 0);
  const animatedNet = useAnimatedNumber(activeTab === "cashflow" ? totals.net : 0);
  const animatedLastMonthExpense = useAnimatedNumber(activeTab === "insight" ? insight?.lastMonth?.expenseTotal || 0 : 0);
  const animatedLastMonthRemaining = useAnimatedNumber(activeTab === "insight" ? insight?.lastMonth?.remaining || 0 : 0);
  const animatedCurrentIncomePlusLastRemaining = useAnimatedNumber(activeTab === "insight" ? insight?.summary?.currentIncomePlusLastRemaining || 0 : 0);
  const animatedCurrentMonthExpense = useAnimatedNumber(activeTab === "insight" ? insight?.currentMonth?.expenseTotal || 0 : 0);
  const animatedCurrentBalance = useAnimatedNumber(activeTab === "insight" ? insight?.summary?.currentBalance || 0 : 0);

  const expenseDelta = useMemo(() => calculateExpenseDelta(insight), [insight]);
  const expenseDeltaAmount = useMemo(() => calculateExpenseDeltaAmount(insight), [insight]);
  const balanceDelta = useMemo(() => calculateBalanceDelta(insight), [insight]);
  const balanceDeltaAmount = useMemo(() => calculateBalanceDeltaAmount(insight), [insight]);

  const paidInLastPeriodCount = useMemo(
    () => countPaidInLastPeriod({ payments: data.payments, periods: data.periods }),
    [data.payments, data.periods],
  );

  const insightResult = useMemo(
    () => buildInsightResult({ persons: data.persons, payments: data.payments, periods: data.periods }),
    [data.persons, data.payments, data.periods],
  );

  const totalPageInsight = Math.max(1, Math.ceil(insightResult.length / perPageInsight));

  if (loading) {
    return <KasLoadingView />;
  }

  if (error) {
    return (
      <div className="page-wrap public-kas-page">
        <div className="insight-card">{error}</div>
      </div>
    );
  }

  return (
    <>
      <div className="page-wrap public-kas-page">
        <PublicTabs activeTab={activeTab} setActiveTab={setActiveTab} />

        <PaymentStatusTab
          active={activeTab === "payment"}
          periods={visiblePeriods}
          selectedPeriod={selectedPeriod}
          setSelectedPeriod={period => {
            setLoadedPayment(desktopPaymentChunk);
            setSelectedPeriod(period);
          }}
          isDesktop={isDesktop}
          loadedCount={loadedPayment}
          onLoadMore={() => setLoadedPayment(count => count + desktopPaymentChunk)}
          paymentList={paymentList}
          totalPagePay={totalPagePay}
          perPagePay={perPagePay}
          paySlideIndex={paySlideIndex}
          setPaySlideIndex={setPaySlideIndex}
          setSelectedResident={setSelectedResident}
        />

        <CashflowTab
          active={activeTab === "cashflow"}
          searchTerm={searchTerm}
          setSearchTerm={setSearchTerm}
          setLoadedCashflow={setLoadedCashflow}
          animatedIncome={animatedIncome}
          animatedExpense={animatedExpense}
          animatedNet={animatedNet}
          filteredCashflow={filteredCashflow}
          loadedCashflow={loadedCashflow}
          chunk={chunk}
          onOpenReceipt={openReceiptPreview}
        />

        <ArrearsTab
          active={activeTab === "arrears"}
          insightResult={insightResult}
          isDesktop={isDesktop}
          loadedCount={loadedArrears}
          onLoadMore={() => setLoadedArrears(count => count + desktopArrearsChunk)}
          totalPageInsight={totalPageInsight}
          perPageInsight={perPageInsight}
          insightSlideIndex={insightSlideIndex}
          setInsightSlideIndex={setInsightSlideIndex}
        />

        <InsightTab
          active={activeTab === "insight"}
          insight={insight}
          paidInLastPeriodCount={paidInLastPeriodCount}
          showInsightModal={showInsightModal}
          setShowInsightModal={setShowInsightModal}
          modalType={modalType}
          setModalType={setModalType}
          expenseDelta={expenseDelta}
          expenseDeltaAmount={expenseDeltaAmount}
          balanceDelta={balanceDelta}
          balanceDeltaAmount={balanceDeltaAmount}
          animatedLastMonthExpense={animatedLastMonthExpense}
          animatedLastMonthRemaining={animatedLastMonthRemaining}
          animatedCurrentIncomePlusLastRemaining={animatedCurrentIncomePlusLastRemaining}
          animatedCurrentMonthExpense={animatedCurrentMonthExpense}
          animatedCurrentBalance={animatedCurrentBalance}
          onDownloadPDF={downloadPDF}
          onOpenReceipt={openReceiptPreview}
        />

        <ResidentDetailModal
          resident={selectedResident}
          payments={data.payments}
          paymentConfirmations={data.payment_confirmations}
          selectedPeriod={selectedPeriod}
          onSubmitted={reload}
          onClose={() => setSelectedResident(null)}
        />

        <ReceiptPreviewModal
          receipt={selectedReceipt}
          hasError={receiptPreviewError}
          onError={() => setReceiptPreviewError(true)}
          onClose={closeReceiptPreview}
        />
      </div>
    </>
  );
}
