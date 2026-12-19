import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import WardenLayout from "../../components/WardenLayout";
import api from "../../services/api";

const formatPKR = (value) => {
  const num = Number(value ?? 0);
  if (Number.isNaN(num)) return "PKR 0";
  return `PKR ${num.toLocaleString("en-PK", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
};

const formatDateTime = (value) => {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-PK", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const WardenDashboard = () => {
  const [activeVisitors, setActiveVisitors] = useState([]);
  const [recentPayments, setRecentPayments] = useState([]);
  const [unsettledInvoicesCount, setUnsettledInvoicesCount] = useState(0);
  const [recentPaymentsTotal, setRecentPaymentsTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadOverview = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [visitorsRes, paymentsRes, invoicesRes] = await Promise.all([
        api.get("/visitors/active").catch(() => ({ data: [] })),
        api.get("/payments").catch(() => ({ data: [] })),
        api.get("/invoices").catch(() => ({ data: [] })),
      ]);

      const visitors = Array.isArray(visitorsRes.data) ? visitorsRes.data : [];
      const payments = Array.isArray(paymentsRes.data) ? paymentsRes.data : [];
      const invoices = Array.isArray(invoicesRes.data) ? invoicesRes.data : [];

      setActiveVisitors(visitors);
      setRecentPayments(payments.slice(0, 5));
      setRecentPaymentsTotal(
        payments
          .slice(0, 5)
          .reduce((sum, p) => sum + (Number(p?.amount) || 0), 0),
      );
      setUnsettledInvoicesCount(
        invoices.filter((inv) =>
          ["unpaid", "partial"].includes(
            String(inv.status || "").toLowerCase(),
          ),
        ).length,
      );
    } catch (err) {
      setError(
        err?.response?.data?.error ||
          err?.response?.data?.message ||
          "Failed to load warden overview.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  return (
    <WardenLayout subtitle="Warden Operations">
      {/* Header & Controls */}
      <section className="bg-white rounded-xl border border-slate-200 p-4 sm:p-6 shadow-2xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="min-w-0">
          <h2 className="font-['Poppins',sans-serif] text-lg sm:text-2xl font-bold text-slate-900 leading-snug">
            Warden Overview &amp; Gate Controls
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-slate-500">
            Active visitors, pending invoices, recent payments, and daily actions
          </p>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={loadOverview}
            disabled={loading}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:border-[#2E75B6] disabled:opacity-60 transition cursor-pointer"
          >
            Refresh
          </button>
          <Link
            to="/warden/visitors"
            className="rounded-lg bg-[#1F4E79] px-3 py-2 text-xs font-semibold text-white hover:bg-[#2E75B6] transition text-center"
          >
            Log Visitor
          </Link>
          <Link
            to="/warden/payments"
            className="col-span-2 sm:col-span-auto rounded-lg bg-[#2E75B6] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1F4E79] transition text-center"
          >
            Record Payment
          </Link>
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs sm:text-sm text-[#E74C3C] font-medium flex items-center justify-between gap-3"
        >
          <span className="min-w-0">{error}</span>
          <button
            type="button"
            onClick={loadOverview}
            className="rounded-lg border border-red-300 bg-white px-3 py-1 text-xs font-semibold text-[#E74C3C] cursor-pointer shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {/* KPI Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-5">
        <div className="bg-white rounded-xl border border-slate-200 p-3.5 sm:p-5 shadow-2xs min-w-0">
          <p className="text-[11px] sm:text-xs font-medium text-slate-500">
            Active Visitors
          </p>
          <p className="mt-1 font-['Poppins',sans-serif] text-lg sm:text-2xl font-bold text-[#27AE60] truncate">
            {loading ? "..." : activeVisitors.length}
          </p>
          <Link
            to="/warden/visitors"
            className="mt-1 inline-block text-[11px] sm:text-xs font-semibold text-[#2E75B6] hover:text-[#1F4E79]"
          >
            Manage gate log &rarr;
          </Link>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-3.5 sm:p-5 shadow-2xs min-w-0">
          <p className="text-[11px] sm:text-xs font-medium text-slate-500">
            Pending Invoices
          </p>
          <p className="mt-1 font-['Poppins',sans-serif] text-lg sm:text-2xl font-bold text-[#E74C3C] truncate">
            {loading ? "..." : unsettledInvoicesCount}
          </p>
          <Link
            to="/warden/invoices"
            className="mt-1 inline-block text-[11px] sm:text-xs font-semibold text-[#2E75B6] hover:text-[#1F4E79]"
          >
            Unpaid &amp; partial bills &rarr;
          </Link>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-3.5 sm:p-5 shadow-2xs min-w-0">
          <p className="text-[11px] sm:text-xs font-medium text-slate-500">
            Recent Payments (Top 5)
          </p>
          <p className="mt-1 font-['Poppins',sans-serif] text-lg sm:text-2xl font-bold text-[#1F4E79] truncate">
            {loading ? "..." : formatPKR(recentPaymentsTotal)}
          </p>
          <Link
            to="/warden/payments"
            className="mt-1 inline-block text-[11px] sm:text-xs font-semibold text-[#2E75B6] hover:text-[#1F4E79]"
          >
            {recentPayments.length} recorded &rarr;
          </Link>
        </div>
      </section>

      {/* Active Visitors Table */}
      <section className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="px-4 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h3 className="font-['Poppins',sans-serif] text-sm sm:text-base font-bold text-slate-800">
              Visitors Currently Inside
            </h3>
            <p className="text-xs text-slate-500">
              Guests awaiting check-out at the hostel gate
            </p>
          </div>
          <Link
            to="/warden/visitors"
            className="text-xs font-semibold text-[#2E75B6] hover:text-[#1F4E79] shrink-0"
          >
            View all
          </Link>
        </div>

        {loading ? (
          <p className="py-8 text-center text-xs sm:text-sm text-slate-500">
            Loading active visitors...
          </p>
        ) : activeVisitors.length === 0 ? (
          <p className="py-8 text-center text-xs sm:text-sm text-slate-500">
            No visitors are currently checked in.
          </p>
        ) : (
          <>
            <div className="sm:hidden divide-y divide-slate-100">
              {activeVisitors.slice(0, 6).map((v) => (
                <div key={v.id} className="p-4 space-y-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-semibold text-slate-800 truncate">
                      {v.visitor_name}
                    </p>
                    <span className="text-xs text-slate-500 shrink-0">
                      {formatDateTime(v.check_in)}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 truncate">
                    {v.visitingStudent?.full_name ||
                      `Student #${v.visiting_student_id}`}
                  </p>
                  <p className="text-xs text-slate-500 truncate">{v.purpose}</p>
                </div>
              ))}
            </div>

            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-6">Visitor</th>
                    <th className="py-3 px-4">Visiting Student</th>
                    <th className="py-3 px-4">Purpose</th>
                    <th className="py-3 px-6 text-right">Check-In</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {activeVisitors.slice(0, 6).map((v) => (
                    <tr key={v.id} className="hover:bg-slate-50/80 transition">
                      <td className="py-3 px-6 font-semibold text-slate-800">
                        {v.visitor_name}
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        {v.visitingStudent?.full_name ||
                          `Student #${v.visiting_student_id}`}
                      </td>
                      <td className="py-3 px-4 text-slate-600">{v.purpose}</td>
                      <td className="py-3 px-6 text-right text-xs text-slate-600 whitespace-nowrap">
                        {formatDateTime(v.check_in)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      {/* Recent Payments Table */}
      <section className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="px-4 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h3 className="font-['Poppins',sans-serif] text-sm sm:text-base font-bold text-slate-800">
              Recent Payments
            </h3>
            <p className="text-xs text-slate-500">
              Latest recorded student fee settlements
            </p>
          </div>
          <Link
            to="/warden/payments"
            className="text-xs font-semibold text-[#2E75B6] hover:text-[#1F4E79] shrink-0"
          >
            View all
          </Link>
        </div>

        {loading ? (
          <p className="py-8 text-center text-xs sm:text-sm text-slate-500">
            Loading recent payments...
          </p>
        ) : recentPayments.length === 0 ? (
          <p className="py-8 text-center text-xs sm:text-sm text-slate-500">
            No payments recorded yet.
          </p>
        ) : (
          <>
            <div className="sm:hidden divide-y divide-slate-100">
              {recentPayments.map((p) => (
                <div
                  key={p.id}
                  className="p-4 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-800 truncate">
                      {p.payment_number}
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      {p.student?.full_name || `Student #${p.student_id}`} ·{" "}
                      {String(p.payment_method || "").replace("_", " ")}
                    </p>
                  </div>
                  <span className="text-xs font-bold text-[#27AE60] shrink-0">
                    {formatPKR(p.amount)}
                  </span>
                </div>
              ))}
            </div>

            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-6">Payment #</th>
                    <th className="py-3 px-4">Student</th>
                    <th className="py-3 px-4">Method</th>
                    <th className="py-3 px-6 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {recentPayments.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/80 transition">
                      <td className="py-3 px-6 font-semibold text-slate-800">
                        {p.payment_number}
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        {p.student?.full_name || `Student #${p.student_id}`}
                      </td>
                      <td className="py-3 px-4 text-slate-600 capitalize">
                        {String(p.payment_method || "").replace("_", " ")}
                      </td>
                      <td className="py-3 px-6 text-right font-semibold text-[#27AE60] whitespace-nowrap">
                        {formatPKR(p.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </WardenLayout>
  );
};

export default WardenDashboard;