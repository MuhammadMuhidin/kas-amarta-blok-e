"use client";

import { isWaivedPeriod } from "@/lib/paymentPeriods.mjs";
import { useMemo } from "react";
import {
  buildDepositPaymentIntegrity,
  buildPaymentCashflowIntegrity,
  buildSuspiciousData,
  buildTrashAdvanceReimbursementIntegrity,
  buildTrashMismatch,
} from "@/lib/adminMonitoring";
import { addMonths, sortDeposits } from "@/lib/depositUtils";
import {
  calculatePersonalStats,
  filterPersonal,
  searchPersonal,
  sortPersonal,
} from "@/lib/personalUtils";

export default function useAdminDerivedState({
  personal,
  payments,
  trashRecords,
  deposits,
  cashflows,
  appConfig,
  depositForm,
  memberFilter,
  memberSearch,
  currentPeriod,
  normalize,
}) {
  const nextSixPeriods = useMemo(
    () => Array.from({ length: 6 }).map((_, index) => addMonths(currentPeriod, index + 1)),
    [currentPeriod],
  );

  const selectedDepositPerson = useMemo(
    () => personal.find((item) => item.id === depositForm.person_id),
    [personal, depositForm.person_id],
  );

  const selectedDepositPeriods = useMemo(
    () => {
      const bookedPeriods = selectedDepositPerson
        ? new Set(
            deposits
              .filter(
                (item) =>
                  normalize(item.person_id) === normalize(selectedDepositPerson.id)
                  && normalize(item.status) !== "cancelled",
              )
              .map((item) => normalize(item.period)),
          )
        : new Set();
      return !depositForm.end_period
        ? []
        : nextSixPeriods.filter((period) => period <= depositForm.end_period && !bookedPeriods.has(period) && !isWaivedPeriod(selectedDepositPerson, period));
    },
    [depositForm.end_period, nextSixPeriods, deposits, selectedDepositPerson, normalize],
  );

  const activePersons = useMemo(
    () => sortPersonal(personal.filter((item) => item.active === "Y")),
    [personal],
  );

  const depositAmount = useMemo(
    () => Number(appConfig?.monthly_fee || 0),
    [appConfig],
  );

  const pendingCurrentDeposits = useMemo(
    () => deposits.filter((item) => item.period === currentPeriod && item.status !== "paid" && !isWaivedPeriod(personal.find((person) => person.id === item.person_id), item.period)),
    [deposits, currentPeriod, personal],
  );

  const stats = useMemo(() => calculatePersonalStats(personal), [personal]);
  const monitoringStartPeriod = appConfig?.start_monitoring_date || "";

  const trashMismatch = useMemo(
    () => buildTrashMismatch({ personal, payments, trashRecords, monitoringStartPeriod, normalize }),
    [personal, payments, trashRecords, monitoringStartPeriod, normalize],
  );

  const paymentCashflowIntegrity = useMemo(
    () => buildPaymentCashflowIntegrity({ payments, cashflows, appConfig, monitoringStartPeriod, normalize }),
    [payments, cashflows, appConfig, monitoringStartPeriod, normalize],
  );

  const trashAdvanceReimbursementIntegrity = useMemo(
    () => buildTrashAdvanceReimbursementIntegrity({ personal, payments, trashRecords, cashflows, monitoringStartPeriod, normalize }),
    [personal, payments, trashRecords, cashflows, monitoringStartPeriod, normalize],
  );

  const depositPaymentIntegrity = useMemo(
    () => buildDepositPaymentIntegrity({ deposits, personal, payments, monitoringStartPeriod, normalize }),
    [deposits, personal, payments, monitoringStartPeriod, normalize],
  );

  const suspiciousData = useMemo(
    () => buildSuspiciousData({ personal, payments, cashflows, trashRecords, deposits, normalize }),
    [personal, payments, cashflows, trashRecords, deposits, normalize],
  );

  const monitoringIssueCount = useMemo(
    () => trashMismatch.length + paymentCashflowIntegrity.length + trashAdvanceReimbursementIntegrity.length + depositPaymentIntegrity.length + suspiciousData.length,
    [trashMismatch, paymentCashflowIntegrity, trashAdvanceReimbursementIntegrity, depositPaymentIntegrity, suspiciousData],
  );

  const filteredPersonal = useMemo(
    () => filterPersonal(sortPersonal(personal), memberFilter),
    [personal, memberFilter],
  );

  const searchedPersonal = useMemo(
    () => searchPersonal(filteredPersonal, memberSearch),
    [filteredPersonal, memberSearch],
  );

  const sortedDeposits = useMemo(
    () => sortDeposits(deposits, currentPeriod, normalize),
    [deposits, currentPeriod, normalize],
  );

  return {
    nextSixPeriods,
    selectedDepositPeriods,
    activePersons,
    selectedDepositPerson,
    depositAmount,
    pendingCurrentDeposits,
    stats,
    trashMismatch,
    paymentCashflowIntegrity,
    trashAdvanceReimbursementIntegrity,
    depositPaymentIntegrity,
    suspiciousData,
    monitoringIssueCount,
    filteredPersonal,
    searchedPersonal,
    sortedDeposits,
  };
}
