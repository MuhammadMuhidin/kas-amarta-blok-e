"use client";

import AdminSubtabs from "@/components/admin/AdminSubtabs";
import LoadingButtonContent from "@/components/admin/LoadingButtonContent";
import PaymentProofReviewCard from "@/components/admin/PaymentProofReviewCard";
import { readJson, sendJson } from "@/components/admin/adminClientApi";
import Toast from "@/components/Toast";
import { getCurrentPeriod } from "@/lib/depositUtils";
import {
  START_PAYMENT_PERIOD, isValidPeriod, listPaymentPeriods,
  getEffectiveStartPeriod, getPersonArrears, isWaivedPeriod,
} from "@/lib/paymentPeriods.mjs";
import { useEffect, useMemo, useRef, useState } from "react";

const PAYMENT_REMINDER_MESSAGE = [
  "Assalamu’alaikum bapak/ibu warga Amarta Residence 2 Blok E.",
  "",
  "Izin mengingatkan bahwa pembayaran kas dan sampah bulan ini jatuh tempo hari ini. Bagi bapak/ibu yang masih memiliki kewajiban pembayaran (tidak termasuk periode yang telah dibebaskan), mohon dapat segera melakukan pembayaran.",
  "",
  "Terima kasih 🙏",
  "",
  "_Pesan ini dikirim secara otomatis._",
].join("\n");

function formatPeriod(period) {
  if (!period || period === "-") return "-";
  try {
    const normalized = String(period).slice(0, 7);
    if (!isValidPeriod(normalized)) return String(period);
    return new Date(`${normalized}-01`).toLocaleDateString("en-US", {
      month: "long",
      year: "numeric",
    });
  } catch {
    return String(period);
  }
}

function isDepositPaid(deposit, normalize) {
  return normalize(deposit.status).toLowerCase() === "paid"
    && normalize(deposit.paid_at) !== ""
    && normalize(deposit.payment_id) !== "";
}

function WakeLockInfo({ wakeLock }) {
  if (!wakeLock) return null;
  const message = wakeLock.supported
    ? wakeLock.locked
      ? "The screen will stay active during the process. Do not switch apps until it finishes."
      : "Trying to keep the screen active. Do not lock the screen until the process finishes."
    : "This device/browser does not support screen wake lock. Do not lock the screen until the process finishes.";
  return <div style={styles.wakeLock}>{message}</div>;
}

function useModalScrollLock(open) {
  useEffect(() => {
    if (!open || typeof document === "undefined") return undefined;
    const previousBodyOverflow = document.body.style.overflow;
    const previousDocumentOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousBodyOverflow;
      document.documentElement.style.overflow = previousDocumentOverflow;
    };
  }, [open]);
}

function usePaymentToast() {
  const [toast, setToast] = useState({ show: false, type: "info", message: "" });

  function showToast(type, message) {
    setToast({ show: true, type, message });
    setTimeout(() => {
      setToast((current) => current.message === message
        ? { ...current, show: false }
        : current);
    }, 2800);
  }

  return { toast, showToast };
}

function PaymentReminderCard({ sendingReminder, showPreview, setShowPreview, sendReminder }) {
  useModalScrollLock(showPreview);

  function closePreview() {
    if (!sendingReminder) setShowPreview(false);
  }

  return (
    <div className="admin-card">
      <h3 style={{ marginTop: 0 }}>WhatsApp Monthly Reminder</h3>
      <p style={styles.description}>
        Preview the monthly cash and trash payment reminder before sending it to the resident group.
      </p>
      <button
        type="button"
        className="admin-btn"
        disabled={sendingReminder}
        onClick={() => setShowPreview(true)}
      >
        <LoadingButtonContent loading={sendingReminder} loadingText="Sending reminder...">
          Preview & Send Monthly Reminder
        </LoadingButtonContent>
      </button>

      {showPreview && (
        <div
          className="modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="payment-reminder-title"
          onClick={closePreview}
        >
          <div
            className="modal-box"
            style={{ width: "min(100%,560px)" }}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="modal-header">
              <div style={styles.modalHeader}>
                <div>
                  <div id="payment-reminder-title" className="modal-title">
                    Preview WhatsApp Reminder
                  </div>
                  <div className="modal-section">
                    This message will be sent to the resident group.
                  </div>
                </div>
                <button
                  type="button"
                  style={styles.closeButton}
                  disabled={sendingReminder}
                  onClick={closePreview}
                  aria-label="Close modal"
                >
                  ×
                </button>
              </div>
            </div>
            <pre style={styles.preview}>{PAYMENT_REMINDER_MESSAGE}</pre>
            <div style={styles.modalActions}>
              <button
                type="button"
                className="admin-small-btn"
                disabled={sendingReminder}
                onClick={closePreview}
                style={styles.secondaryButton}
              >
                Cancel
              </button>
              <button
                type="button"
                className="admin-btn"
                disabled={sendingReminder}
                onClick={sendReminder}
                style={{ width: "auto", minWidth: 150 }}
              >
                <LoadingButtonContent loading={sendingReminder} loadingText="Sending...">
                  Send Reminder
                </LoadingButtonContent>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function SelectedResidentsPanel({ selectedResidents, loadingPayment, onReset, arrearsByHouse, personal, payments, normalize, onWaiveArrears, showToast }) {
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [waiveSubmitting, setWaiveSubmitting] = useState(false);
  const waiveSubmittingRef = useRef(false);
  const [waiveModal, setWaiveModal] = useState(null); // { person, arrears, checkedPeriods, reason, reasonError }
  const selectedCount = selectedResidents.length;

  useEffect(() => {
    if (!confirmingReset) return undefined;
    const timeoutId = setTimeout(() => setConfirmingReset(false), 3000);
    return () => clearTimeout(timeoutId);
  }, [confirmingReset]);

  useEffect(() => {
    if (selectedCount === 0 || loadingPayment) setConfirmingReset(false);
  }, [selectedCount, loadingPayment]);

  function handleResetClick() {
    if (loadingPayment) return;
    if (!confirmingReset) {
      setConfirmingReset(true);
      return;
    }
    onReset();
    setConfirmingReset(false);
  }

  function openWaiveModal(person, arrears) {
    if (!person || !arrears?.length) return;
    setWaiveModal({
      person: { id: person.id, house: person.house, name: person.name },
      arrears: Array.isArray(arrears) ? arrears : [],
      checkedPeriods: Array.isArray(arrears) ? arrears : [],
      reason: "",
      reasonError: false,
    });
  }

  function closeWaiveModal() {
    if (waiveSubmittingRef.current) return;
    setWaiveModal(null);
  }

  function handlePeriodToggle(period, checked) {
    if (!waiveModal || waiveSubmittingRef.current) return;
    const periodStr = String(period || "");
    const current = Array.isArray(waiveModal.checkedPeriods) ? waiveModal.checkedPeriods : [];
    const updated = checked
      ? [...current, periodStr]
      : current.filter((p) => String(p) !== periodStr);
    setWaiveModal({ ...waiveModal, checkedPeriods: updated });
  }

  async function handleWaiveConfirm() {
    if (!waiveModal || waiveSubmittingRef.current) return;
    const { person, checkedPeriods, reason } = waiveModal;
    const safePerson = person || {};
    const safeReason = String(reason || "").trim();
    const safePeriods = Array.isArray(checkedPeriods) ? checkedPeriods : [];
    if (!safeReason || !safePeriods.length || !safePerson.id) {
      if (!safeReason) setWaiveModal({ ...waiveModal, reasonError: true });
      return;
    }
    waiveSubmittingRef.current = true;
    setWaiveSubmitting(true);
    try {
      await onWaiveArrears(safePerson.id, safePeriods, safeReason);
      showToast("success", `Tunggakan ${safePeriods.length} periode dibebaskan untuk ${safePerson.house || ""}`);
      setWaiveModal(null);
    } catch (err) {
      showToast("error", err?.message || "Gagal membebaskan tunggakan");
    } finally {
      waiveSubmittingRef.current = false;
      setWaiveSubmitting(false);
    }
  }

  return (
    <section className="admin-selected-residents-card" aria-live="polite">
      <div className="admin-selected-residents-header">
        <div className="admin-selected-residents-heading">
          <span>Selected houses</span>
          <strong>{selectedCount} {selectedCount === 1 ? "house" : "houses"}</strong>
        </div>
        {selectedCount > 0 && (
          <button
            type="button"
            className={confirmingReset
              ? "admin-selected-residents-reset admin-reset-confirm-btn"
              : "admin-selected-residents-reset"}
            disabled={loadingPayment || waiveSubmitting}
            onClick={handleResetClick}
          >
            {confirmingReset ? "Confirm reset" : "Reset Selection"}
          </button>
        )}
      </div>
      {selectedCount > 0 ? (
        <ul className="admin-selected-residents-list">
          {selectedResidents.map((person) => {
            const arrears = arrearsByHouse?.get(person.id);
            const arrearsCount = arrears ? arrears.arrears.length : 0;
            return (
              <li key={person.id} className="admin-selected-residents-item">
                <div className="admin-selected-residents-identity">
                  <strong>{person.house}</strong> — {person.name}
                </div>
                {arrearsCount > 0 && (
                  <>
                    <div className="admin-selected-residents-arrears">
                      Tunggakan {arrearsCount} bulan
                    </div>
                    <button
                      type="button"
                      className="admin-selected-residents-waive"
                      disabled={loadingPayment || waiveSubmitting}
                      onClick={() => openWaiveModal(person, arrears.arrears)}
                      aria-label={`Bebaskan tunggakan ${person.house}`}
                    >
                      <svg className="admin-selected-residents-waive-icon" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" />
                        <path d="m9 12 2 2 4-4" />
                      </svg>
                      <span className="admin-selected-residents-waive-copy">
                        <strong>Bebaskan</strong>
                        <span>Bebaskan tunggakan terpilih</span>
                      </span>
                    </button>
                  </>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="admin-selected-residents-empty">
          The names of the selected residents will appear here.
        </div>
      )}

      {waiveModal && waiveModal.person && Array.isArray(waiveModal.arrears) && waiveModal.arrears.length > 0 && (
        <div
          className="modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="waive-modal-title"
          onClick={closeWaiveModal}
        >
          <div
            className="modal-box"
            style={styles.waiveModalBox}
            onClick={(event) => event.stopPropagation()}
          >
            <div style={styles.waiveModalHeader}>
              <div>
                <div id="waive-modal-title" style={styles.waiveModalTitle}>
                  Bebaskan Tunggakan
                </div>
                <div style={styles.waiveModalSubtitle}>
                  {String(waiveModal.person.house || "")} — {String(waiveModal.person.name || "")}
                </div>
              </div>
              <button
                type="button"
                style={styles.waiveModalClose}
                disabled={loadingPayment || waiveSubmitting}
                onClick={closeWaiveModal}
                aria-label="Tutup modal"
              >
                ×
              </button>
            </div>
            <div style={styles.waiveModalBody}>
              <p style={styles.waiveModalDescription}>
                Centang periode yang ingin dibebaskan. Alasan wajib diisi untuk audit trail.
              </p>
              <div style={styles.waivePeriodList}>
                {waiveModal.arrears.map((period) => {
                  const periodStr = String(period || "");
                  return (
                    <label key={periodStr} style={styles.waivePeriodLabel}>
                      <input
                        type="checkbox"
                        name="waive-period"
                        disabled={waiveSubmitting}
                        checked={waiveModal.checkedPeriods?.includes(periodStr) ?? true}
                        onChange={(e) => handlePeriodToggle(periodStr, e.target.checked)}
                        value={periodStr}
                        style={styles.waiveCheckbox}
                        aria-label={`Bebaskan ${formatPeriod(periodStr)}`}
                      />
                      <span style={styles.waivePeriodText}>
                        {formatPeriod(periodStr)}
                      </span>
                    </label>
                  );
                })}
              </div>
              <div style={styles.waiveReasonField}>
                <label htmlFor="waive-reason" style={styles.label}>
                  Alasan pembebasan <span style={{ color: "var(--admin-error)" }}>*</span>
                </label>
                <textarea
                  id="waive-reason"
                  style={styles.textarea}
                  rows={4}
                  maxLength={2000}
                  disabled={waiveSubmitting}
                  placeholder="Contoh: Keputusan RW No. 5/2026 - dibebaskan karena..."
                  required
                  value={String(waiveModal.reason || "")}
                  onChange={(e) => setWaiveModal({ ...waiveModal, reason: e.target.value })}
                />
                {waiveModal.reasonError && (
                  <span style={styles.errorText}>Alasan wajib diisi</span>
                )}
              </div>
            </div>
            <div style={styles.waiveModalActions}>
              <button
                type="button"
                className="admin-small-btn"
                disabled={loadingPayment || waiveSubmitting}
                onClick={closeWaiveModal}
                style={styles.waiveBtnSecondary}
              >
                Batal
              </button>
              <button
                type="button"
                className="admin-btn"
                disabled={loadingPayment || waiveSubmitting || !String(waiveModal.reason || "").trim() || !waiveModal.checkedPeriods?.length}
                onClick={handleWaiveConfirm}
                style={styles.waiveBtnPrimary}
              >
                {waiveSubmitting ? "Memproses..." : "Bebaskan"}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

function PaymentProgressBar({ progress }) {
  if (!progress?.total) return null;
  const percent = Math.min(
    100,
    Math.max(0, Math.round((progress.current / progress.total) * 100)),
  );
  return (
    <section className="payment-bulk-progress-card" style={styles.progressCard} aria-live="polite">
      <div style={styles.progressHeader}>
        <span>Recording payments</span>
        <strong>{progress.current}/{progress.total}</strong>
      </div>
      <div className="booking-multipay-progress-track">
        <div className="booking-multipay-progress-fill" style={{ width: `${percent}%` }} />
      </div>
      <div style={styles.progressMeta}>
        Processing {progress.current} of {progress.total} selected houses.
      </div>
    </section>
  );
}

function RecordPaymentPanel({
  configError,
  recordPayment,
  payment,
  setPayment,
  personal,
  payments,
  selected,
  toggleHouse,
  resetSelected,
  normalize,
  isHousePaidForPeriod,
  loadingPayment,
  paymentProgress,
  wakeLock,
  deposits,
  depositsLoading,
  depositsError,
  onRetryDeposits,
  showToast,
  onWaiverSaved,
}) {
  const currentPeriod = getCurrentPeriod();
  const pendingCurrentDeposits = useMemo(() => deposits.filter((deposit) => (
    !isWaivedPeriod(personal.find((person) => person.id === deposit.person_id), deposit.period)
      && normalize(deposit.period) === currentPeriod
      && !isDepositPaid(deposit, normalize)
  )), [deposits, currentPeriod, normalize, personal]);

  const selectedResidents = useMemo(() => personal
    .filter((person) => selected.includes(person.id))
    .sort((a, b) => normalize(a.house).localeCompare(normalize(b.house), undefined, { numeric: true })),
  [personal, selected]);

  function isPaidForPeriod(person, period) {
    return payments.some((pay) => {
      const samePeriod = normalize(pay.period).slice(0, 7) === period;
      const samePerson = normalize(pay.person_id) === normalize(person.id);
      const sameHouse = normalize(pay.person_house) === normalize(person.house);
      return samePeriod && (samePerson || sameHouse);
    });
  }

  const availablePaymentPeriods = useMemo(() => {
    const allPeriods = listPaymentPeriods(START_PAYMENT_PERIOD, currentPeriod);

    // Keep only periods where at least one active person is eligible and unpaid.
    return allPeriods.filter((period) => personal
      .filter((person) => person.active === "Y")
      .some((person) => {
        const joinPeriod = normalize(person.join_date).slice(0, 7);
        const effectiveStartPeriod = getEffectiveStartPeriod(joinPeriod);
        return isValidPeriod(effectiveStartPeriod)
          && period >= effectiveStartPeriod
          && !isWaivedPeriod(person, period)
          && !isPaidForPeriod(person, period);
      }));
  }, [personal, payments, currentPeriod, normalize]);

  // Unpaid house count per period (for dropdown labels).
  const unpaidCountByPeriod = useMemo(() => {
    const map = new Map();
    availablePaymentPeriods.forEach((period) => {
      const count = personal.filter((person) => {
        if (person.active !== "Y") return false;
        const joinPeriod = normalize(person.join_date).slice(0, 7);
        const effectiveStartPeriod = getEffectiveStartPeriod(joinPeriod);
        return isValidPeriod(effectiveStartPeriod)
          && period >= effectiveStartPeriod
          && !isWaivedPeriod(person, period)
          && !isPaidForPeriod(person, period);
      }).length;
      map.set(period, count);
    });
    return map;
  }, [availablePaymentPeriods, personal, payments, currentPeriod, normalize]);

  // Arrears: unpaid past periods (before the selected period) per house.
  const selectedPeriod = normalize(payment.period);
  const arrearsByHouse = useMemo(() => {
    const untilPeriod = selectedPeriod || currentPeriod;
    const map = new Map();
    personal.filter((person) => person.active === "Y").forEach((person) => {
      const arrears = getPersonArrears(person, payments, untilPeriod, normalize);
      if (arrears.length > 0) map.set(person.id, { house: person.house, arrears });
    });
    return map;
  }, [personal, payments, selectedPeriod, currentPeriod, normalize]);

  async function handleWaiveArrears(personId, periods, reason) {
    const person = personal.find((p) => p.id === personId);
    if (!person) throw new Error("Warga tidak ditemukan");
    const response = await sendJson("/api/sheets/personal", "PATCH", {
      id: personId,
      field: "waived_periods",
      value: periods,
      reason,
    });
    if (!response?.ok || !Array.isArray(response.value)) {
      throw new Error("Respons pembebasan tunggakan tidak valid");
    }
    onWaiverSaved(personId, response.value);
  }

  const selectedCount = selectedResidents.length;
  const hasPendingCurrentDeposit = pendingCurrentDeposits.length > 0;
  const disabled = loadingPayment
    || depositsLoading
    || Boolean(depositsError)
    || hasPendingCurrentDeposit
    || selectedCount === 0;
  const loadingText = paymentProgress?.total
    ? `Recording payment ${paymentProgress.current}/${paymentProgress.total}...`
    : "Recording...";
  const label = selectedCount === 0
    ? "Select houses first"
    : `Record ${selectedCount} ${selectedCount === 1 ? "Payment" : "Payments"}`;

  return (
    <div id="payment-record-panel" role="tabpanel">
      {configError && <div className="admin-error-box">{configError}</div>}
      {depositsError && (
        <div className="admin-error-box" style={styles.retryBox}>
          <span>{depositsError}</span>
          <button type="button" className="admin-small-btn" onClick={onRetryDeposits}>
            Retry
          </button>
        </div>
      )}
      {hasPendingCurrentDeposit && (
        <div className="admin-error-box">
          Complete {pendingCurrentDeposits.length} current-month booking payments with Pay Now
          before recording manual payments.
        </div>
      )}
      <div className="admin-card">
        <h3>Bulk Payment</h3>
        <form onSubmit={recordPayment} className="admin-form">
          <select
            className="admin-input"
            value={payment.period}
            disabled={loadingPayment}
            onChange={(event) => setPayment({ ...payment, period: event.target.value })}
          >
            <option value="">Select unpaid period</option>
            {availablePaymentPeriods.map((period) => (
              <option key={period} value={period}>{formatPeriod(period)} ({unpaidCountByPeriod.get(period) || 0} unpaid)</option>
            ))}
          </select>
          <input
            className="admin-input admin-readonly-input"
            type="number"
            value={payment.amount}
            readOnly
            aria-readonly="true"
          />
          <div className="admin-house-list">
            {personal
              .filter((person) => person.active === "Y")
              .sort((a, b) => normalize(a.house).localeCompare(normalize(b.house), undefined, { numeric: true }))
              .map((person) => {
                const period = normalize(payment.period);
                const joinPeriod = normalize(person.join_date).slice(0, 7);
                const effectiveStartPeriod = getEffectiveStartPeriod(joinPeriod);
                const alreadyPaid = isHousePaidForPeriod(person);
                const notJoined = period && effectiveStartPeriod && period < effectiveStartPeriod;
                const waived = isWaivedPeriod(person, period);
                const disabledChip = loadingPayment || alreadyPaid || waived || notJoined;
                const chipClass = [
                  "admin-checkbox-chip",
                  selected.includes(person.id) ? "admin-checkbox-chip-active" : "",
                  disabledChip ? "admin-checkbox-chip-disabled" : "",
                ].filter(Boolean).join(" ");
                const title = loadingPayment
                  ? "Bulk payment is being processed"
                  : alreadyPaid
                    ? "Already paid for this period"
                    : waived ? "Payment waived for this period"
                    : notJoined
                      ? "Not joined yet for this period"
                      : "";

                return (
                  <label key={person.id} title={title} className={chipClass}>
                    <input
                      type="checkbox"
                      className="admin-checkbox-input"
                      checked={selected.includes(person.id) && !waived}
                      disabled={disabledChip}
                      onChange={() => toggleHouse(person.id)}
                    />
                    <div className="admin-house-chip-content">
                      <div className="admin-house-chip-house">{person.house}</div>
                      {alreadyPaid && <div className="admin-house-chip-paid">Paid</div>}
                      {waived && !alreadyPaid && <div className="admin-house-chip-paid">Waived</div>}
                      {notJoined && <div className="admin-house-chip-paid">Not joined</div>}
                    </div>
                  </label>
                );
              })}
          </div>
          <SelectedResidentsPanel
            selectedResidents={selectedResidents}
            loadingPayment={loadingPayment}
            onReset={resetSelected}
            arrearsByHouse={arrearsByHouse}
            personal={personal}
            payments={payments}
            normalize={normalize}
            onWaiveArrears={handleWaiveArrears}
            showToast={showToast}
          />
          {loadingPayment && <PaymentProgressBar progress={paymentProgress} />}
          <button className="admin-btn" disabled={disabled}>
            <LoadingButtonContent loading={loadingPayment} loadingText={loadingText}>
              {depositsLoading ? "Checking booking payments..." : label}
            </LoadingButtonContent>
          </button>
          {loadingPayment && <WakeLockInfo wakeLock={wakeLock} />}
        </form>
      </div>
    </div>
  );
}

export default function PaymentTab(props) {
  const [activePanel, setActivePanel] = useState("record");
  const [deposits, setDeposits] = useState([]);
  const [depositsLoaded, setDepositsLoaded] = useState(false);
  const [depositsLoading, setDepositsLoading] = useState(false);
  const [depositsError, setDepositsError] = useState("");
  const [depositLoadVersion, setDepositLoadVersion] = useState(0);
  const [showReminderPreview, setShowReminderPreview] = useState(false);
  const [sendingReminder, setSendingReminder] = useState(false);
  const pendingProofCount = props.pendingProofCount ?? 0;
  const depositRequestRef = useRef(null);
  const { toast, showToast } = usePaymentToast();

  useEffect(() => {
    if (activePanel !== "record" || depositsLoaded) return undefined;

    depositRequestRef.current?.abort();
    const controller = new AbortController();
    depositRequestRef.current = controller;
    setDepositsLoading(true);
    setDepositsError("");

    readJson("/api/sheets/deposit", { signal: controller.signal })
      .then((data) => {
        if (controller.signal.aborted || depositRequestRef.current !== controller) return;
        setDeposits(Array.isArray(data) ? data : []);
        setDepositsLoaded(true);
      })
      .catch((error) => {
        if (error?.name === "AbortError" || controller.signal.aborted) return;
        if (depositRequestRef.current !== controller) return;
        setDeposits([]);
        setDepositsError(error.message || "Failed to check current booking payments");
      })
      .finally(() => {
        if (!controller.signal.aborted && depositRequestRef.current === controller) {
          setDepositsLoading(false);
        }
      });

    return () => controller.abort();
  }, [activePanel, depositsLoaded, depositLoadVersion]);

  useEffect(() => () => depositRequestRef.current?.abort(), []);

  function retryDeposits() {
    setDepositsLoaded(false);
    setDepositsError("");
    setDepositLoadVersion((value) => value + 1);
  }

  async function sendPaymentReminder() {
    if (sendingReminder) return;
    try {
      setSendingReminder(true);
      await sendJson("/api/waha/payment-reminder", "POST", {
        message: PAYMENT_REMINDER_MESSAGE,
      });
      setShowReminderPreview(false);
      showToast("success", "WhatsApp payment reminder queued successfully.");
    } catch (error) {
      showToast("error", error.message || "Failed to send WhatsApp payment reminder.");
    } finally {
      setSendingReminder(false);
    }
  }

  return (
    <>
      <Toast show={toast.show} type={toast.type} message={toast.message} />
      <AdminSubtabs
        value={activePanel}
        onChange={setActivePanel}
        ariaLabel="Payment navigation"
        items={[
          { value: "record", label: "Record Payment", panelId: "payment-record-panel" },
          { value: "proofs", label: "Payment Proofs", badge: pendingProofCount, panelId: "payment-proofs-panel" },
          { value: "reminder", label: "Reminder", panelId: "payment-reminder-panel" },
        ]}
      />

      {activePanel === "record" && (
        <RecordPaymentPanel
          {...props}
          payments={props.payments || []}
          deposits={deposits}
          depositsLoading={depositsLoading}
          depositsError={depositsError}
          onRetryDeposits={retryDeposits}
          showToast={showToast}
        />
      )}

      {activePanel === "proofs" && (
        <div id="payment-proofs-panel" role="tabpanel">
          <PaymentProofReviewCard
            onReviewed={() => { props.onPaymentProofReviewed?.(); }}
            onToast={showToast}
          />
        </div>
      )}

      {activePanel === "reminder" && (
        <div id="payment-reminder-panel" role="tabpanel">
          <PaymentReminderCard
            sendingReminder={sendingReminder}
            showPreview={showReminderPreview}
            setShowPreview={setShowReminderPreview}
            sendReminder={sendPaymentReminder}
          />
        </div>
      )}
    </>
  );
}

const styles = {
  description: {
    margin: "0 0 14px",
    color: "var(--admin-muted)",
    fontSize: 14,
    lineHeight: 1.5,
  },
  retryBox: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    flexWrap: "wrap",
  },
  modalHeader: {
    width: "100%",
    display: "flex",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 14,
  },
  closeButton: {
    width: 34,
    height: 34,
    borderRadius: 999,
    border: "1px solid var(--admin-border)",
    background: "var(--admin-row)",
    color: "var(--admin-text)",
    fontSize: 22,
    lineHeight: 1,
    fontWeight: 800,
    cursor: "pointer",
    flexShrink: 0,
  },
  preview: {
    margin: "12px 0 16px",
    padding: 14,
    borderRadius: 12,
    border: "1px solid var(--admin-border)",
    background: "var(--admin-row)",
    color: "var(--admin-text)",
    whiteSpace: "pre-wrap",
    lineHeight: 1.6,
    fontFamily: "inherit",
    fontSize: 14,
  },
  modalActions: {
    display: "flex",
    justifyContent: "flex-end",
    gap: 10,
    flexWrap: "wrap",
  },
  secondaryButton: {
    background: "var(--admin-row)",
    color: "var(--admin-text)",
    border: "1px solid var(--admin-border)",
  },
  progressCard: {
    display: "grid",
    gap: 8,
    padding: 12,
    borderRadius: 14,
    border: "1px solid var(--admin-border)",
    background: "var(--admin-row)",
  },
  progressHeader: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    color: "var(--admin-text)",
    fontSize: 13,
    fontWeight: 800,
  },
  progressMeta: {
    color: "var(--admin-muted)",
    fontSize: 12,
    fontWeight: 700,
    lineHeight: 1.5,
  },
  wakeLock: {
    marginTop: -4,
    padding: "10px 12px",
    borderRadius: 12,
    border: "1px solid var(--admin-border)",
    background: "var(--admin-row)",
    color: "var(--admin-muted)",
    fontSize: 12,
  },
  waiveModalBox: {
    width: "min(100%, 520px)",
    borderRadius: 16,
    background: "var(--admin-bg)",
    boxShadow: "0 20px 60px rgba(0,0,0,0.3), 0 8px 24px rgba(0,0,0,0.2)",
    animation: "modalSlideIn 0.2s ease-out",
    maxHeight: "90vh",
    display: "flex",
    flexDirection: "column",
  },
  waiveModalHeader: {
    display: "flex",
    alignItems: "flex-start",
    justifyContent: "space-between",
    padding: "20px 24px",
    borderBottom: "1px solid var(--admin-border)",
    gap: 16,
  },
  waiveModalTitle: {
    fontSize: 18,
    fontWeight: 700,
    color: "var(--admin-text)",
    margin: 0,
    lineHeight: 1.3,
  },
  waiveModalSubtitle: {
    fontSize: 14,
    color: "var(--admin-muted)",
    marginTop: 4,
    fontWeight: 500,
  },
  waiveModalClose: {
    width: 40,
    height: 40,
    borderRadius: 12,
    border: "1px solid var(--admin-border)",
    background: "var(--admin-row)",
    color: "var(--admin-text)",
    fontSize: 24,
    lineHeight: 1,
    fontWeight: 700,
    cursor: "pointer",
    flexShrink: 0,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    transition: "background 0.15s, border-color 0.15s",
  },
  waiveModalBody: {
    padding: "20px 24px",
    display: "grid",
    gap: 20,
    overflow: "auto",
    flex: 1,
  },
  waiveModalDescription: {
    margin: 0,
    fontSize: 13,
    color: "var(--admin-muted)",
    lineHeight: 1.5,
  },
  waivePeriodList: {
    display: "grid",
    gap: 8,
  },
  waivePeriodLabel: {
    display: "flex",
    alignItems: "center",
    gap: 14,
    padding: "14px 16px",
    borderRadius: 12,
    border: "1px solid var(--admin-border)",
    background: "var(--admin-row)",
    color: "var(--admin-text)",
    fontSize: 15,
    cursor: "pointer",
    transition: "background 0.15s, border-color 0.15s",
    minHeight: 52,
  },
  waiveCheckbox: {
    width: 22,
    height: 22,
    accentColor: "var(--admin-primary)",
    cursor: "pointer",
    flexShrink: 0,
  },
  waivePeriodText: {
    fontSize: 15,
    fontWeight: 500,
    color: "var(--admin-text)",
  },
  waiveReasonField: {
    display: "grid",
    gap: 8,
    marginTop: 4,
  },
  label: {
    fontSize: 13,
    fontWeight: 600,
    color: "var(--admin-text)",
  },
  textarea: {
    width: "100%",
    padding: "12px 14px",
    borderRadius: 12,
    border: "1px solid var(--admin-border)",
    background: "var(--admin-bg)",
    color: "var(--admin-text)",
    fontFamily: "inherit",
    fontSize: 15,
    lineHeight: 1.6,
    resize: "vertical",
    boxSizing: "border-box",
    minHeight: 100,
    transition: "border-color 0.15s, box-shadow 0.15s",
  },
  errorText: {
    fontSize: 12,
    color: "var(--admin-error)",
    fontWeight: 500,
  },
  waiveModalActions: {
    display: "flex",
    justifyContent: "flex-end",
    gap: 12,
    padding: "16px 24px 20px",
    borderTop: "1px solid var(--admin-border)",
    flexWrap: "wrap",
  },
  waiveBtnSecondary: {
    padding: "12px 24px",
    borderRadius: 10,
    fontSize: 14,
    fontWeight: 600,
    minWidth: 100,
    minHeight: 48,
  },
  waiveBtnPrimary: {
    padding: "12px 28px",
    borderRadius: 10,
    fontSize: 14,
    fontWeight: 700,
    minWidth: 140,
    minHeight: 48,
  },
};
