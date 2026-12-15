"use client";

import PublicIcon from "@/components/public/PublicIcon";
import PaymentProofUploadForm from "@/components/public/PaymentProofUploadForm";
import { usePaymentReceipt } from "@/hooks/public/usePaymentReceipt";
import { downloadSinglePaymentReceiptMinimalist } from "@/components/admin/exportMembersJpg";
import {
  canUploadPaymentProof,
  getPaymentConfirmationStatus,
  getRegisteredServices,
  getSelectedPeriodStatus,
} from "@/lib/public/publicCalculations";

function getProofHelperText(resident) {
  const status = String(resident?.paymentConfirmation?.status || "").toLowerCase();

  if (status === "pending") return "Bukti sedang dicek admin.";

  if (status === "rejected") {
    const reason = String(resident?.paymentConfirmation?.reject_reason || "").trim();
    return reason
      ? `Bukti sebelumnya ditolak: ${reason}. Silakan kirim ulang.`
      : "Bukti sebelumnya ditolak. Silakan kirim ulang.";
  }

  return "Sudah transfer? Upload bukti di sini.";
}

function getConfirmationStyle(resident) {
  const status = String(resident?.paymentConfirmation?.status || "").toLowerCase();

  if (resident?.paid || status === "approved") {
    return { color: "#16a34a", fontWeight: 900 };
  }

  if (status === "pending") {
    return { color: "#2563eb", fontWeight: 900 };
  }

  if (status === "rejected") {
    return { color: "#dc2626", fontWeight: 900 };
  }

  return { fontWeight: 800 };
}

export default function ResidentDetailModal({
  resident,
  selectedPeriod,
  payments,
  paymentConfirmations,
  onSubmitted,
  onClose,
}) {
  const canUpload = canUploadPaymentProof(resident);
  const helperText = getProofHelperText(resident);
  const showUploadSection = resident && !resident.paid && !resident.waived && !resident.notApplicable;

  // Receipt data untuk kuitansi
  const { receiptData, isLoading, error: receiptError, retry: retryReceipt } = usePaymentReceipt({
    resident,
    selectedPeriod,
    payments,
  });

  if (!resident) return null;

  const handleDownloadReceipt = async () => {
    if (!receiptData || isLoading) return;
    try {
      await downloadSinglePaymentReceiptMinimalist({
        period: receiptData.period,
        house: receiptData.house,
        paymentDate: receiptData.paymentDate,
        cashAmount: receiptData.cashAmount,
        trashAmount: receiptData.trashAmount,
        totalAmount: receiptData.totalAmount,
        receiptNo: receiptData.receiptNo,
        paymentId: receiptData.paymentId,
        proofId: receiptData.proofId,
        fileName: receiptData.fileName,
      });
    } catch (error) {
      console.error("Gagal generate kuitansi:", error);
      alert("Gagal membuat kuitansi. Silakan coba lagi.");
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="resident-modal" onClick={(event) => event.stopPropagation()}>
        <div className="resident-header"><div className="resident-house">{resident.house}</div><button type="button" className="public-modal-close" onClick={onClose} aria-label="Tutup detail pembayaran"><PublicIcon name="close"/></button></div>

        <div className="resident-section">
          <div className="resident-label">Layanan terdaftar</div>
          <div className="resident-value">{getRegisteredServices(resident)}</div>
        </div>

        <div className="resident-section">
          <div className="resident-label">Status periode dipilih</div>
          <div className="resident-value">{getSelectedPeriodStatus(resident)}</div>
        </div>

        <div className="resident-section">
          <div className="resident-label">Konfirmasi pembayaran</div>
          <div className="resident-value" style={getConfirmationStyle(resident)}>
            {getPaymentConfirmationStatus(resident)}
          </div>
        </div>

        {resident.paid && !resident.waived && !resident.notApplicable && (
          <button
            type="button"
            className="public-primary-button"
            onClick={receiptError ? retryReceipt : handleDownloadReceipt}
            disabled={isLoading || (!receiptData && !receiptError)}
            style={{
              width: "100%",
              padding: "14px 16px",
              marginTop: 8,
              background: "var(--primary)",
              color: "var(--tab-active-text)",
              border: "none",
              borderRadius: 10,
              fontSize: 15,
              fontWeight: 700,
              cursor: isLoading ? "not-allowed" : "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: 10,
              justifyContent: "center",
              boxShadow: "none",
              opacity: isLoading ? 0.7 : 1,
            }}
          >
            {isLoading ? "Memuat data kuitansi..." : receiptError ? "Coba Lagi" : "Unduh Kuitansi"}
          </button>
        )}

        {receiptError && <p role="alert" style={{ color: "#b91c1c", fontSize: 13, margin: "8px 0" }}>{receiptError}</p>}

        {showUploadSection && (
          <div className="resident-section">
            <div className="resident-label">Upload bukti pembayaran</div>
            <div className="resident-value" style={{ display: "grid", gap: 10 }}>
              <small style={{ fontSize: 14, lineHeight: 1.4 }}>{helperText}</small>
              {canUpload && (
                <PaymentProofUploadForm
                  resident={resident}
                  selectedPeriod={selectedPeriod}
                  onSubmitted={onSubmitted}
                  onClose={onClose}
                />
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
