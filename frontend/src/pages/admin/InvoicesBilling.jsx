import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import AdminLayout from "../../components/AdminLayout";
import api from "../../services/api";
import {
  fetchInvoicesList,
  fetchStudentsList,
  generateMonthlyInvoices,
} from "../../services/adminService";

const STATUS_STYLES = {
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

const formatMonth = (value) => {
  if (!value) return "—";
  const raw = String(value).slice(0, 10);
  const [y, m] = raw.split("-");
  if (!y || !m) return raw;
  const d = new Date(Number(y), Number(m) - 1, 1);
  return d.toLocaleDateString("en-US", { month: "short", year: "numeric" });
};

const getCurrentMonthValue = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
};

const normalizeMonthKey = (value) => String(value || "").slice(0, 7);
const getStatus = (inv) => String(inv?.status || "unpaid").toLowerCase();
const isVoid = (inv) => getStatus(inv) === "void";
const isUnsettled = (inv) => ["unpaid", "partial"].includes(getStatus(inv));
const computeRemaining = (inv) => {
  if (isVoid(inv)) return 0;
  return Math.max(
    0,
    Number(inv?.total_amount ?? 0) - Number(inv?.paid_amount ?? 0)
  );
};

const InvoicesBilling = () => {
  const navigate = useNavigate();

  const [invoices, setInvoices] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyInvoiceId, setBusyInvoiceId] = useState(null);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");

  const currentMonthKey = useMemo(() => getCurrentMonthValue(), []);
  const [viewMode, setViewMode] = useState("current"); // "current" | "all"
  const [expandedMonths, setExpandedMonths] = useState(() => ({
    [getCurrentMonthValue()]: true,
  }));

  const [statusFilter, setStatusFilter] = useState("");
  const [studentFilter, setStudentFilter] = useState("");
  const [monthFilter, setMonthFilter] = useState("");
  const [search, setSearch] = useState("");

  const [generateOpen, setGenerateOpen] = useState(false);
  const [targetMonthInput, setTargetMonthInput] = useState(getCurrentMonthValue);
  const [generating, setGenerating] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const params = {};
      if (statusFilter) params.status = statusFilter;
      if (studentFilter) params.student_id = studentFilter;
      if (monthFilter) params.billing_month = `${monthFilter}-01`;

      const [invData, stuRes] = await Promise.all([
        fetchInvoicesList(params),
        fetchStudentsList({ page: 1, limit: 300 }).catch(() => ({ students: [] })),
      ]);

      setInvoices(Array.isArray(invData) ? invData : []);
      setStudents(Array.isArray(stuRes?.students) ? stuRes.students : []);
    } catch (err) {
      setError(
        err?.response?.data?.error ||
          err?.response?.data?.message ||
          "Failed to load invoices."
      );
    } finally {
      setLoading(false);
    }
  }, [statusFilter, studentFilter, monthFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const studentLookup = useMemo(() => {
    const map = new Map();
    for (const s of students) map.set(Number(s.id), s);
    return map;
  }, [students]);

  const visibleInvoices = useMemo(() => {
    const q = search.trim().toLowerCase();
    return invoices.filter((inv) => {
      const mKey = normalizeMonthKey(inv.billing_month);
      if (viewMode === "current" && mKey !== currentMonthKey) return false;

      if (!q) return true;
      const stu =
        inv?.student ||
        inv?.Student ||
        studentLookup.get(Number(inv.student_id)) ||
        {};
      return [
        inv?.invoice_number,
        inv?.status,
        inv?.billing_month,
        stu?.full_name,
        stu?.student_id_no,
      ].some((v) => String(v ?? "").toLowerCase().includes(q));
    });
  }, [invoices, viewMode, currentMonthKey, search, studentLookup]);

  const groupedByMonth = useMemo(() => {
    const map = new Map();
    for (const inv of visibleInvoices) {
      const key = normalizeMonthKey(inv.billing_month) || "unknown";
      if (!map.has(key)) {
        map.set(key, {
          monthKey: key,
          items: [],
          billed: 0,
          paid: 0,
          remaining: 0,
          pendingCount: 0,
        });
      }
      const g = map.get(key);
      g.items.push(inv);
      if (!isVoid(inv)) {
        g.billed += Number(inv.total_amount ?? 0);
      }
      g.paid += Number(inv.paid_amount ?? 0);
      g.remaining += computeRemaining(inv);
      if (isUnsettled(inv)) g.pendingCount += 1;
    }
    return Array.from(map.values()).sort((a, b) =>
      b.monthKey.localeCompare(a.monthKey)
    );
  }, [visibleInvoices]);

  const summary = useMemo(
    () =>
      visibleInvoices.reduce(
        (acc, inv) => {
          if (!isVoid(inv)) {
            acc.totalBilled += Number(inv.total_amount ?? 0);
          }
          acc.totalPaid += Number(inv.paid_amount ?? 0);
          acc.remaining += computeRemaining(inv);
          return acc;
        },
        { totalBilled: 0, totalPaid: 0, remaining: 0 }
      ),
    [visibleInvoices]
  );

  const handleDiscardVoid = async (inv) => {
    try {
      setBusyInvoiceId(inv.id);
      setError("");
      setFeedback("");
      await api.patch(`/invoices/${inv.id}/void`);
      setFeedback(`Discarded (voided) invoice ${inv.invoice_number}.`);
      await loadData();
    } catch (err) {
      setError(
        err?.response?.data?.error ||
          "Could not discard invoice (add PATCH /api/v1/invoices/:id/void on backend)."
      );
    } finally {
      setBusyInvoiceId(null);
    }
  };

  const handleGenerate = async (e) => {
    e.preventDefault();
    if (!targetMonthInput) return;
    try {
      setGenerating(true);
      setError("");
      setFeedback("");
      const res = await generateMonthlyInvoices({
        target_month: `${targetMonthInput}-01`,
      });
      const data = res?.data || res || {};
      setFeedback(
        `${data.message || "Billing cycle complete"}: ${data.generated ?? 0} generated, ${
          data.skipped_due_to_existing ?? 0
        } skipped.`
      );
      setGenerateOpen(false);
      setExpandedMonths((prev) => ({ ...prev, [targetMonthInput]: true }));
      await loadData();
    } catch (err) {
      setError(
        err?.response?.data?.error ||
          err?.response?.data?.message ||
          "Failed to generate invoices."
      );
    } finally {
      setGenerating(false);
    }
  };

  return (
    <AdminLayout subtitle="Invoices & Billing">
      <section className="bg-white rounded-xl border border-slate-200 p-4 sm:p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-['Poppins',sans-serif] text-lg sm:text-2xl font-bold text-slate-900">
            Invoices &amp; Billing
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-slate-500">
            Generate monthly bills, jump to Payments to record full/partial settlements, or void unpaid invoices.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={loadData}
            disabled={loading}
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-700 cursor-pointer"
          >
            Refresh
          </button>
          <button
            type="button"
            onClick={() => setGenerateOpen(true)}
            className="rounded-lg bg-[#1F4E79] px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#2E75B6] cursor-pointer"
          >
            Generate Invoices
          </button>
        </div>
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
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs sm:text-sm text-[#E74C3C] font-medium"
        >
          {error}
        </div>
      )}

      <section className="grid grid-cols-3 gap-3 sm:gap-5">
        <div className="bg-white rounded-xl border border-slate-200 p-3.5 sm:p-5 shadow-2xs min-w-0">
          <p className="text-[11px] sm:text-xs font-medium text-slate-500 truncate">
            Total Billed
          </p>
          <p className="mt-1 font-['Poppins',sans-serif] text-base sm:text-2xl font-bold text-[#1F4E79] truncate">
            {loading ? "..." : formatPKR(summary.totalBilled)}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-3.5 sm:p-5 shadow-2xs min-w-0">
          <p className="text-[11px] sm:text-xs font-medium text-slate-500 truncate">
            Paid Amount
          </p>
          <p className="mt-1 font-['Poppins',sans-serif] text-base sm:text-2xl font-bold text-[#27AE60] truncate">
            {loading ? "..." : formatPKR(summary.totalPaid)}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-3.5 sm:p-5 shadow-2xs min-w-0">
          <p className="text-[11px] sm:text-xs font-medium text-slate-500 truncate">
            Remaining
          </p>
          <p className="mt-1 font-['Poppins',sans-serif] text-base sm:text-2xl font-bold text-[#E74C3C] truncate">
            {loading ? "..." : formatPKR(summary.remaining)}
          </p>
        </div>
      </section>

      <section className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="px-4 sm:px-6 pt-4 pb-3 border-b border-slate-100 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setViewMode("current");
              setMonthFilter("");
            }}
            className={`rounded-lg px-3.5 py-2 text-xs sm:text-sm font-semibold cursor-pointer ${
              viewMode === "current"
                ? "bg-[#1F4E79] text-white"
                : "bg-slate-100 text-slate-700"
            }`}
          >
            This Month ({formatMonth(`${currentMonthKey}-01`)})
          </button>

          <button
            type="button"
            onClick={() => setViewMode("all")}
            className={`rounded-lg px-3.5 py-2 text-xs sm:text-sm font-semibold cursor-pointer ${
              viewMode === "all"
                ? "bg-[#1F4E79] text-white"
                : "bg-slate-100 text-slate-700"
            }`}
          >
            All Months
          </button>
        </div>

        <div className="p-4 sm:px-6 border-b border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <input
            type="text"
            placeholder="Find by student ID, name, or invoice #..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="rounded-lg border border-slate-300 px-3.5 py-2 text-xs sm:text-sm"
          />

          <select
            value={studentFilter}
            onChange={(e) => setStudentFilter(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-xs sm:text-sm bg-white"
          >
            <option value="">All Students</option>
            {students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.full_name} ({s.student_id_no})
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-xs sm:text-sm bg-white"
          >
            <option value="">All Statuses</option>
            <option value="unpaid">Unpaid</option>
            <option value="partial">Partial</option>
            <option value="paid">Paid</option>
            <option value="void">Void</option>
          </select>

          <input
            type="month"
            value={monthFilter}
            onChange={(e) => {
              const val = e.target.value;
              setMonthFilter(val);
              if (val) {
                setViewMode("all");
                setExpandedMonths((prev) => ({ ...prev, [val]: true }));
              }
            }}
            className="rounded-lg border border-slate-300 px-3 py-2 text-xs sm:text-sm bg-white"
          />
        </div>

        {loading ? (
          <p className="py-10 text-center text-xs sm:text-sm text-slate-500">
            Loading invoices...
          </p>
        ) : groupedByMonth.length === 0 ? (
          <p className="py-10 text-center text-xs sm:text-sm text-slate-500">
            No invoices match the current view.
          </p>
        ) : (
          <div>
            {groupedByMonth.map((group) => {
              const isOpen =
                viewMode === "current" || Boolean(expandedMonths[group.monthKey]);

              return (
                <div
                  key={group.monthKey}
                  className="border-b border-slate-200 last:border-b-0"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedMonths((prev) => ({
                        ...prev,
                        [group.monthKey]: !prev[group.monthKey],
                      }))
                    }
                    className="w-full px-4 sm:px-6 py-3.5 bg-slate-50/80 hover:bg-slate-100/80 flex flex-wrap items-center justify-between gap-2 text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="font-['Poppins',sans-serif] text-sm font-bold text-[#1F4E79]">
                        {formatMonth(`${group.monthKey}-01`)}
                      </span>
                      <span className="text-xs text-slate-500">
                        {group.items.length} invoice(s)
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 sm:gap-4 text-xs">
                      <span>
                        Billed: <strong>{formatPKR(group.billed)}</strong>
                      </span>
                      <span className="text-[#27AE60]">
                        Paid: <strong>{formatPKR(group.paid)}</strong>
                      </span>
                      <span className="text-[#E74C3C]">
                        Remaining: <strong>{formatPKR(group.remaining)}</strong>
                      </span>
                      <span className="font-bold text-slate-400">
                        {isOpen ? "−" : "+"}
                      </span>
                    </div>
                  </button>

                  {isOpen && (
                    <>
                      <div className="sm:hidden divide-y divide-slate-100">
                        {group.items.map((inv) => {
                          const stu =
                            inv?.student ||
                            inv?.Student ||
                            studentLookup.get(Number(inv.student_id)) ||
                            {};
                          const st = getStatus(inv);
                          const rem = computeRemaining(inv);
                          const busy = busyInvoiceId === inv.id;

                          return (
                            <div key={inv.id} className="p-4 space-y-2.5">
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <p className="text-sm font-bold text-slate-900 truncate">
                                    {stu.full_name || `Student #${inv.student_id}`}
                                  </p>
                                  <p className="text-xs text-slate-500 truncate">
                                    {inv.invoice_number} · {stu.student_id_no || "—"}
                                  </p>
                                </div>
                                <span
                                  className={`rounded-md border px-2 py-0.5 text-[11px] font-bold uppercase ${
                                    STATUS_STYLES[st] || STATUS_STYLES.unpaid
                                  }`}
                                >
                                  {st}
                                </span>
                              </div>
                              <div className="flex justify-between text-xs text-slate-600">
                                <span>Total: {formatPKR(inv.total_amount)}</span>
                                <span>Remaining: {formatPKR(rem)}</span>
                              </div>
                              <div className="flex gap-2">
                                {isUnsettled(inv) && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      navigate(
                                        `/admin/payments?invoice=${encodeURIComponent(
                                          inv.invoice_number
                                        )}`
                                      )
                                    }
                                    className="flex-1 rounded-lg bg-[#1F4E79] py-1.5 text-xs font-semibold text-white cursor-pointer"
                                  >
                                    Pay in Payments
                                  </button>
                                )}
                                {st === "unpaid" && (
                                  <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() => handleDiscardVoid(inv)}
                                    className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-[#E74C3C] disabled:opacity-50 cursor-pointer"
                                  >
                                    Discard
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      <div className="hidden sm:block overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="border-b border-slate-200 bg-white text-xs font-semibold text-slate-600">
                              <th className="py-3 px-6">Invoice #</th>
                              <th className="py-3 px-4">Student</th>
                              <th className="py-3 px-4">Total</th>
                              <th className="py-3 px-4">Paid</th>
                              <th className="py-3 px-4">Remaining</th>
                              <th className="py-3 px-4">Status</th>
                              <th className="py-3 px-6 text-right">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 text-sm">
                            {group.items.map((inv) => {
                              const stu =
                                inv?.student ||
                                inv?.Student ||
                                studentLookup.get(Number(inv.student_id)) ||
                                {};
                              const st = getStatus(inv);
                              const rem = computeRemaining(inv);
                              const busy = busyInvoiceId === inv.id;

                              return (
                                <tr
                                  key={inv.id}
                                  className="hover:bg-slate-50/80"
                                >
                                  <td className="py-3 px-6 font-semibold text-slate-900">
                                    {inv.invoice_number}
                                  </td>
                                  <td className="py-3 px-4 text-slate-700">
                                    {stu.full_name ||
                                      `Student #${inv.student_id}`}
                                    {stu.student_id_no ? (
                                      <span className="ml-1.5 text-xs text-slate-400">
                                        ({stu.student_id_no})
                                      </span>
                                    ) : null}
                                  </td>
                                  <td className="py-3 px-4 text-slate-800">
                                    {formatPKR(inv.total_amount)}
                                  </td>
                                  <td className="py-3 px-4 text-[#27AE60] font-medium">
                                    {formatPKR(inv.paid_amount)}
                                  </td>
                                  <td className="py-3 px-4 text-[#E74C3C] font-medium">
                                    {formatPKR(rem)}
                                  </td>
                                  <td className="py-3 px-4">
                                    <span
                                      className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-bold uppercase ${
                                        STATUS_STYLES[st] || STATUS_STYLES.unpaid
                                      }`}
                                    >
                                      {st}
                                    </span>
                                  </td>
                                  <td className="py-3 px-6 text-right space-x-2 whitespace-nowrap">
                                    {isUnsettled(inv) && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          navigate(
                                            `/admin/payments?invoice=${encodeURIComponent(
                                              inv.invoice_number
                                            )}`
                                          )
                                        }
                                        className="rounded-lg bg-[#1F4E79] px-3 py-1 text-xs font-semibold text-white hover:bg-[#2E75B6] cursor-pointer"
                                      >
                                        Pay
                                      </button>
                                    )}
                                    {st === "unpaid" && (
                                      <button
                                        type="button"
                                        disabled={busy}
                                        onClick={() => handleDiscardVoid(inv)}
                                        className="rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-semibold text-[#E74C3C] disabled:opacity-50 cursor-pointer"
                                      >
                                        Discard
                                      </button>
                                    )}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {generateOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          onClick={() => setGenerateOpen(false)}
        >
          <div
            className="bg-white rounded-xl border border-slate-200 max-w-md w-full p-6 shadow-lg space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-['Poppins',sans-serif] text-base font-bold text-slate-900">
                Generate Monthly Invoices
              </h3>
              <button
                type="button"
                onClick={() => setGenerateOpen(false)}
                className="text-xs font-semibold text-slate-500 cursor-pointer"
              >
                Close
              </button>
            </div>

            <form
              onSubmit={handleGenerate}
              className="space-y-4 text-xs sm:text-sm"
            >
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Billing Month
                </label>
                <input
                  required
                  type="month"
                  value={targetMonthInput}
                  onChange={(e) => setTargetMonthInput(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setGenerateOpen(false)}
                  className="rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={generating}
                  className="rounded-lg bg-[#1F4E79] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2E75B6] disabled:opacity-60 cursor-pointer"
                >
                  {generating ? "Generating..." : "Run Billing Cycle"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};

export default InvoicesBilling;