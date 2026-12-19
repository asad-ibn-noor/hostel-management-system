import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import WardenLayout from "../../components/WardenLayout";
import api from "../../services/api";
import {
  createPaymentRecord,
  fetchInvoicesList,
  fetchPaymentsList,
  fetchStudentsList,
} from "../../services/adminService";

const PAYMENT_STATUS_STYLES = {
  completed: "bg-emerald-50 text-[#27AE60] border-emerald-200",
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  failed: "bg-red-50 text-[#E74C3C] border-red-200",
  reversed: "bg-slate-100 text-slate-600 border-slate-200",
};

const INVOICE_STATUS_STYLES = {
  paid: "bg-emerald-50 text-[#27AE60] border-emerald-200",
  partial: "bg-sky-50 text-[#2E75B6] border-sky-200",
  unpaid: "bg-amber-50 text-amber-700 border-amber-200",
  void: "bg-slate-100 text-slate-600 border-slate-200",
};

const formatPKR = (value) => {
  const num = Number(value ?? 0);
  if (Number.isNaN(num)) return "PKR 0";
  return `PKR ${num.toLocaleString("en-PK", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
};

const computeRemaining = (inv) => {
  const total = Number(inv?.total_amount ?? 0);
  const paid = Number(inv?.paid_amount ?? 0);
  return Math.max(0, Number((total - paid).toFixed(2)));
};

const makeIdempotencyKey = (invoiceId) =>
  `PAY-${invoiceId || "GEN"}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

const getPaymentInvoices = (payment) =>
  Array.isArray(payment?.invoices)
    ? payment.invoices
    : Array.isArray(payment?.Invoices)
    ? payment.Invoices
    : [];

const WardenPayments = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const invoiceParam = searchParams.get("invoice") || "";
  const invoiceIdParam = searchParams.get("invoiceId") || "";

  const [payments, setPayments] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [methodFilter, setMethodFilter] = useState("");

  // Record payment form state
  const [selectedInvoiceId, setSelectedInvoiceId] = useState("");
  const [amount, setAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [transactionRef, setTransactionRef] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Receipt modal
  const [receiptPayment, setReceiptPayment] = useState(null);
  const [receiptError, setReceiptError] = useState("");
  const [receiptFallbackNotice, setReceiptFallbackNotice] = useState("");
  const [loadingReceipt, setLoadingReceipt] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [payRes, invRes, stuRes] = await Promise.all([
        fetchPaymentsList(methodFilter ? { payment_method: methodFilter } : {}),
        fetchInvoicesList(),
        fetchStudentsList({ page: 1, limit: 300 }).catch(() => ({ students: [] })),
      ]);

      setPayments(Array.isArray(payRes) ? payRes : []);
      setInvoices(Array.isArray(invRes) ? invRes : []);
      setStudents(Array.isArray(stuRes?.students) ? stuRes.students : []);
    } catch (err) {
      setError(
        err?.response?.data?.error ||
          err?.response?.data?.message ||
          "Failed to load payment records."
      );
    } finally {
      setLoading(false);
    }
  }, [methodFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const studentLookup = useMemo(() => {
    const map = new Map();
    for (const s of students) map.set(Number(s.id), s);
    return map;
  }, [students]);

  const payableInvoices = useMemo(() => {
    return invoices.filter((inv) => {
      const st = String(inv.status || "").toLowerCase();
      return st !== "paid" && st !== "void" && computeRemaining(inv) > 0;
    });
  }, [invoices]);

  // Pre-select invoice from URL query (?invoice=INV-... or ?invoiceId=...)
  useEffect(() => {
    if (invoices.length === 0) return;

    let match = null;
    if (invoiceIdParam) {
      match = invoices.find((inv) => String(inv.id) === String(invoiceIdParam));
    } else if (invoiceParam) {
      match = invoices.find(
        (inv) =>
          String(inv.invoice_number).toLowerCase() ===
          String(invoiceParam).toLowerCase()
      );
      setSearchQuery(invoiceParam);
    }

    if (match) {
      setSelectedInvoiceId(String(match.id));
      const rem = computeRemaining(match);
      if (rem > 0) setAmount(String(rem));
    }
  }, [invoices, invoiceParam, invoiceIdParam]);

  const selectedInvoice = useMemo(
    () =>
      invoices.find((inv) => String(inv.id) === String(selectedInvoiceId)) ||
      null,
    [invoices, selectedInvoiceId]
  );

  const selectedRemaining = useMemo(
    () => (selectedInvoice ? computeRemaining(selectedInvoice) : 0),
    [selectedInvoice]
  );

  const handleSelectInvoice = (invId) => {
    setSelectedInvoiceId(invId);
    const inv = invoices.find((item) => String(item.id) === String(invId));
    setAmount(inv ? String(computeRemaining(inv)) : "");
    if (invoiceParam || invoiceIdParam) {
      setSearchParams({});
    }
  };

  const handleRecordPayment = async (e) => {
    e.preventDefault();
    if (!selectedInvoice) {
      setError("Please choose an unpaid or partial invoice first.");
      return;
    }

    const numericAmount = Number(amount);
    if (Number.isNaN(numericAmount) || numericAmount <= 0) {
      setError("Payment amount must be greater than 0.");
      return;
    }
    if (numericAmount > selectedRemaining) {
      setError(
        `Amount exceeds remaining balance (${formatPKR(selectedRemaining)}).`
      );
      return;
    }

    try {
      setSubmitting(true);
      setError("");
      setFeedback("");

      const res = await createPaymentRecord({
        invoice_id: selectedInvoice.id,
        student_id: selectedInvoice.student_id,
        amount: numericAmount,
        payment_method: paymentMethod,
        transaction_reference: transactionRef.trim() || null,
        idempotency_key: makeIdempotencyKey(selectedInvoice.id),
        notes: notes.trim() || null,
      });

      const data = res?.data || {};
      setFeedback(
        `Recorded ${data.payment_number || "payment"} (${formatPKR(
          numericAmount
        )}). Invoice status is now ${String(data.new_invoice_status || "").toUpperCase()}.`
      );

      setSelectedInvoiceId("");
      setAmount("");
      setTransactionRef("");
      setNotes("");
      setSearchParams({});
      await loadData();
    } catch (err) {
      setError(
        err?.response?.data?.error ||
          err?.response?.data?.message ||
          "Failed to record payment."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const closeReceiptModal = () => {
    setReceiptPayment(null);
    setReceiptError("");
    setReceiptFallbackNotice("");
  };

  const handleOpenReceipt = async (paymentRow) => {
    const paymentId = typeof paymentRow === "object" ? paymentRow.id : paymentRow;
    const rowData = typeof paymentRow === "object" ? paymentRow : null;

    try {
      setLoadingReceipt(true);
      setReceiptError("");
      setReceiptFallbackNotice("");
      setReceiptPayment(null);

      const { data } = await api.get(`/payments/${paymentId}`);
      setReceiptPayment(data);
    } catch (err) {
      const stu =
        rowData?.student ||
        rowData?.Student ||
        studentLookup.get(Number(rowData?.student_id)) ||
        null;

      if (rowData) {
        setReceiptPayment({
          ...rowData,
          student: stu,
          invoices: [],
        });
        setReceiptFallbackNotice(
          err?.response?.data?.error ||
            "Could not load allocated invoices from the server; showing saved payment summary."
        );
      } else {
        setReceiptError(
          err?.response?.data?.error ||
            err?.response?.data?.message ||
            "Failed to load payment receipt."
        );
      }
    } finally {
      setLoadingReceipt(false);
    }
  };

  const filteredPayments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return payments;
    return payments.filter((p) => {
      const stu =
        p?.student || p?.Student || studentLookup.get(Number(p.student_id)) || {};
      const linkedInvoices = getPaymentInvoices(p);
      return [
        p?.payment_number,
        p?.transaction_reference,
        p?.status,
        stu?.full_name,
        stu?.student_id_no,
        ...linkedInvoices.map((inv) => inv.invoice_number),
      ].some((v) => String(v ?? "").toLowerCase().includes(q));
    });
  }, [payments, searchQuery, studentLookup]);

  const totalCompletedAmount = useMemo(
    () =>
      filteredPayments
        .filter((p) => p.status === "completed")
        .reduce((sum, p) => sum + Number(p.amount ?? 0), 0),
    [filteredPayments]
  );

  const receiptInvoices = receiptPayment
    ? getPaymentInvoices(receiptPayment)
    : [];

  return (
    <WardenLayout subtitle="Payment Records">
      {/* Header */}
      <section className="bg-white rounded-xl border border-slate-200 p-4 sm:p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-['Poppins',sans-serif] text-lg sm:text-2xl font-bold text-slate-900">
            Payments &amp; Allocations
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-slate-500">
            Record full or partial invoice payments, update invoice statuses automatically, and inspect receipts.
          </p>
        </div>

        <button
          type="button"
          onClick={loadData}
          disabled={loading}
          className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-700 hover:border-[#2E75B6] disabled:opacity-60 transition cursor-pointer self-start sm:self-auto"
        >
          Refresh
        </button>
      </section>

      {feedback && (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs sm:text-sm text-[#27AE60] font-medium"
        >
          {feedback}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs sm:text-sm text-[#E74C3C] font-medium flex items-center justify-between gap-3"
        >
          <span className="min-w-0">{error}</span>
          <button
            type="button"
            onClick={() => setError("")}
            className="rounded-lg border border-red-300 bg-white px-3 py-1 text-xs font-semibold text-[#E74C3C] cursor-pointer shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Record Payment Card */}
      <section className="bg-white rounded-xl border border-slate-200 p-4 sm:p-6 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h3 className="font-['Poppins',sans-serif] text-base font-bold text-slate-900">
              Record Invoice Payment
            </h3>
            <p className="text-xs text-slate-500">
              Select an invoice to apply a full or partial payment (sets invoice to{" "}
              <strong>partial</strong> or <strong>paid</strong>).
            </p>
          </div>
          {selectedInvoice && (
            <span
              className={`rounded-md border px-2.5 py-1 text-[11px] font-bold uppercase ${
                INVOICE_STATUS_STYLES[selectedInvoice.status] ||
                INVOICE_STATUS_STYLES.unpaid
              }`}
            >
              {selectedInvoice.invoice_number} · {selectedInvoice.status}
            </span>
          )}
        </div>

        <form onSubmit={handleRecordPayment} className="space-y-4 text-xs sm:text-sm">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
            <div className="lg:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Invoice (Unpaid / Partial)
              </label>
              <select
                required
                value={selectedInvoiceId}
                onChange={(e) => handleSelectInvoice(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 bg-white"
              >
                <option value="">Select invoice to settle...</option>
                {payableInvoices.map((inv) => {
                  const stu =
                    inv?.student ||
                    inv?.Student ||
                    studentLookup.get(Number(inv.student_id)) ||
                    {};
                  const rem = computeRemaining(inv);
                  return (
                    <option key={inv.id} value={inv.id}>
                      {inv.invoice_number} —{" "}
                      {stu.full_name || `Student #${inv.student_id}`} (
                      {stu.student_id_no || "ID"}) · Rem: {formatPKR(rem)}
                    </option>
                  );
                })}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Payment Method
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 bg-white"
              >
                <option value="cash">Cash</option>
                <option value="bank_transfer">Bank Transfer</option>
                <option value="online">Online</option>
              </select>
            </div>
          </div>

          {selectedInvoice && (
            <div className="rounded-lg bg-slate-50 border border-slate-200 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div>
                <span className="text-slate-500">Total: </span>
                <strong>{formatPKR(selectedInvoice.total_amount)}</strong>
                <span className="mx-2 text-slate-300">|</span>
                <span className="text-slate-500">Paid: </span>
                <strong className="text-[#27AE60]">
                  {formatPKR(selectedInvoice.paid_amount)}
                </strong>
                <span className="mx-2 text-slate-300">|</span>
                <span className="text-slate-500">Remaining: </span>
                <strong className="text-[#E74C3C]">
                  {formatPKR(selectedRemaining)}
                </strong>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setAmount(String(selectedRemaining))}
                  className="rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-semibold text-[#27AE60] cursor-pointer"
                >
                  Full Balance
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setAmount(String(Number((selectedRemaining / 2).toFixed(2))))
                  }
                  className="rounded-md border border-blue-200 bg-blue-50 px-2.5 py-1 font-semibold text-[#1F4E79] cursor-pointer"
                >
                  Half (Partial)
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Amount (PKR)
              </label>
              <input
                required
                type="number"
                min="0.01"
                step="0.01"
                max={selectedRemaining || undefined}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Transaction Reference
              </label>
              <input
                type="text"
                value={transactionRef}
                onChange={(e) => setTransactionRef(e.target.value)}
                placeholder="Optional bank/receipt ref"
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Notes
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Optional notes"
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting || !selectedInvoice}
              className="rounded-lg bg-[#27AE60] px-5 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-emerald-600 disabled:opacity-50 transition cursor-pointer"
            >
              {submitting ? "Recording..." : "Record Payment"}
            </button>
          </div>
        </form>
      </section>

      {/* Payment Ledger */}
      <section className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="p-4 sm:px-6 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <h3 className="font-['Poppins',sans-serif] text-base font-bold text-slate-900">
              Payment History
            </h3>
            <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-xs font-semibold text-[#27AE60]">
              Completed: {formatPKR(totalCompletedAmount)}
            </span>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              placeholder="Find by student ID, name, payment #, invoice..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full sm:w-72 rounded-lg border border-slate-300 px-3.5 py-2 text-xs sm:text-sm"
            />
            <select
              value={methodFilter}
              onChange={(e) => setMethodFilter(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs sm:text-sm bg-white"
            >
              <option value="">All Methods</option>
              <option value="cash">Cash</option>
              <option value="bank_transfer">Bank Transfer</option>
              <option value="online">Online</option>
            </select>
          </div>
        </div>

        {loading ? (
          <p className="py-10 text-center text-xs sm:text-sm text-slate-500">
            Loading payments...
          </p>
        ) : filteredPayments.length === 0 ? (
          <p className="py-10 text-center text-xs sm:text-sm text-slate-500">
            No matching payments found.
          </p>
        ) : (
          <>
            {/* Mobile Cards */}
            <div className="sm:hidden divide-y divide-slate-100">
              {filteredPayments.map((p) => {
                const stu =
                  p?.student ||
                  p?.Student ||
                  studentLookup.get(Number(p.student_id)) ||
                  {};
                const st = String(p.status || "pending").toLowerCase();
                return (
                  <div key={p.id} className="p-4 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-900 truncate">
                          {stu.full_name || `Student #${p.student_id}`}
                        </p>
                        <p className="text-xs text-slate-500 truncate">
                          {p.payment_number} · {stu.student_id_no || "—"}
                        </p>
                      </div>
                      <span
                        className={`rounded-md border px-2 py-0.5 text-[11px] font-bold uppercase shrink-0 ${
                          PAYMENT_STATUS_STYLES[st] ||
                          PAYMENT_STATUS_STYLES.pending
                        }`}
                      >
                        {st}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-[#27AE60]">
                        {formatPKR(p.amount)}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleOpenReceipt(p)}
                        className="rounded-lg border border-slate-300 px-2.5 py-1 font-semibold text-slate-700 cursor-pointer"
                      >
                        Receipt
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-6">Payment #</th>
                    <th className="py-3 px-4">Student</th>
                    <th className="py-3 px-4">Method</th>
                    <th className="py-3 px-4">Amount</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-6 text-right">Receipt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredPayments.map((p) => {
                    const stu =
                      p?.student ||
                      p?.Student ||
                      studentLookup.get(Number(p.student_id)) ||
                      {};
                    const st = String(p.status || "pending").toLowerCase();
                    return (
                      <tr key={p.id} className="hover:bg-slate-50/80">
                        <td className="py-3 px-6 font-semibold text-slate-900">
                          {p.payment_number}
                        </td>
                        <td className="py-3 px-4 text-slate-700">
                          {stu.full_name || `Student #${p.student_id}`}
                          {stu.student_id_no ? (
                            <span className="ml-1.5 text-xs text-slate-400">
                              ({stu.student_id_no})
                            </span>
                          ) : null}
                        </td>
                        <td className="py-3 px-4 text-slate-600 capitalize">
                          {String(p.payment_method || "").replace("_", " ")}
                        </td>
                        <td className="py-3 px-4 font-semibold text-[#27AE60]">
                          {formatPKR(p.amount)}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-bold uppercase ${
                              PAYMENT_STATUS_STYLES[st] ||
                              PAYMENT_STATUS_STYLES.pending
                            }`}
                          >
                            {st}
                          </span>
                        </td>
                        <td className="py-3 px-6 text-right">
                          <button
                            type="button"
                            onClick={() => handleOpenReceipt(p)}
                            className="rounded-lg border border-slate-300 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                          >
                            View
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      {/* Receipt Modal */}
      {(receiptPayment || loadingReceipt || receiptError) && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          onClick={closeReceiptModal}
        >
          <div
            className="bg-white rounded-xl border border-slate-200 max-w-md w-full p-6 shadow-lg space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-['Poppins',sans-serif] text-base font-bold text-slate-900">
                Payment Receipt
              </h3>
              <button
                type="button"
                onClick={closeReceiptModal}
                className="text-xs font-semibold text-slate-500 cursor-pointer"
              >
                Close
              </button>
            </div>

            {loadingReceipt ? (
              <p className="text-sm text-slate-500">Loading receipt...</p>
            ) : receiptError ? (
              <p className="text-sm text-[#E74C3C] font-medium">
                {receiptError}
              </p>
            ) : (
              receiptPayment && (
                <div className="space-y-3 text-xs sm:text-sm">
                  {receiptFallbackNotice && (
                    <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                      {receiptFallbackNotice}
                    </p>
                  )}

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <p className="text-slate-400 text-xs">Payment #</p>
                      <p className="font-semibold text-slate-900">
                        {receiptPayment.payment_number}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-400 text-xs">Amount</p>
                      <p className="font-semibold text-[#27AE60]">
                        {formatPKR(receiptPayment.amount)}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-400 text-xs">Student</p>
                      <p className="text-slate-800">
                        {receiptPayment.student?.full_name ||
                          `Student #${receiptPayment.student_id}`}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-400 text-xs">Status</p>
                      <p className="font-semibold uppercase text-slate-800">
                        {receiptPayment.status}
                      </p>
                    </div>
                  </div>

                  <div className="border-t border-slate-100 pt-3">
                    <p className="text-xs font-semibold text-slate-700 mb-1.5">
                      Allocated Invoices
                    </p>
                    {receiptInvoices.length === 0 ? (
                      <p className="text-xs text-slate-500">
                        No invoice allocations attached.
                      </p>
                    ) : (
                      <ul className="divide-y divide-slate-100 text-xs">
                        {receiptInvoices.map((inv) => (
                          <li
                            key={inv.id}
                            className="py-1.5 flex items-center justify-between"
                          >
                            <span>{inv.invoice_number}</span>
                            <span className="font-semibold">
                              {formatPKR(inv.PaymentAllocation?.amount_applied)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              )
            )}
          </div>
        </div>
      )}
    </WardenLayout>
  );
};

export default WardenPayments;