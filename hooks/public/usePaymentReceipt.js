import { useEffect, useState } from "react";
import { buildReceiptData, findReceiptPayment, validAmount } from "@/lib/public/paymentReceipt.mjs";

async function fetchReceiptPart(path, paymentId, signal) {
  const res = await fetch(`${path}?payment_id=${encodeURIComponent(paymentId)}`, { cache: "no-store", signal });
  if (!res.ok) throw new Error("Data kuitansi belum dapat dimuat.");
  const data = await res.json();
  if (data?.ok !== true) throw new Error("Respons data kuitansi tidak valid.");
  return data;
}

export function usePaymentReceipt({ resident, selectedPeriod, payments }) {
  const payment = findReceiptPayment({ resident, selectedPeriod, payments });
  const paymentId = payment?.id || "";
  const [details, setDetails] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const matching = details?.paymentId === paymentId && details?.attempt === attempt;
  const eligible = Boolean(resident?.paid && !resident?.waived && !resident?.notApplicable);

  useEffect(() => {
    if (!paymentId) return undefined;
    const controller = new AbortController();
    const { signal } = controller;
    setDetails({ paymentId, attempt, status: "loading" });
    Promise.all([
      fetchReceiptPart("/api/public/payment-proof", paymentId, signal),
      fetchReceiptPart("/api/public/trash-amount", paymentId, signal),
    ]).then(([proofResult, trashResult]) => {
      if (signal.aborted) return;
      if (!Object.prototype.hasOwnProperty.call(proofResult, "proof") ||
          (proofResult.proof !== null && (!proofResult.proof?.id || proofResult.proof.status !== "approved")) ||
          !validAmount(trashResult.trash_amount)) {
        throw new Error("Data kuitansi tidak lengkap.");
      }
      setDetails({ paymentId, attempt, status: "ready", proof: proofResult.proof, trashAmount: Number(trashResult.trash_amount) });
    }).catch(() => {
      if (!signal.aborted) setDetails({ paymentId, attempt, status: "error" });
    });
    return () => controller.abort();
  }, [paymentId, attempt]);

  const isLoading = Boolean(paymentId && (!matching || details.status === "loading"));
  const receiptData = matching ? buildReceiptData({ resident, selectedPeriod, payments, details }) : null;
  const error = eligible && !isLoading && !receiptData ? "Data kuitansi belum lengkap atau gagal dimuat. Coba lagi." : "";
  return { receiptData, isLoading, error, retry: () => setAttempt((value) => value + 1) };
}
