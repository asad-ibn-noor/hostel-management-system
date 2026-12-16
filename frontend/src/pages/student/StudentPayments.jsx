import { useEffect, useMemo, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { clearAuthStorage, getStoredUser } from "../../utils/authStorage";
import { fetchMyPayments } from "../../services/paymentService";

const STUDENT_NAV = [
  { label: "My Dashboard", to: "/student/dashboard" },
  { label: "Available Rooms", to: "/student/rooms" },
  { label: "Fees & Invoices", to: "/student/invoices" },
  { label: "Payment History", to: "/student/payments" },
];

const formatPKR = (value) => {
  const num = Number(value ?? 0);
  if (Number.isNaN(num)) return "PKR 0.00";
  return `PKR ${num.toLocaleString("en-PK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

const formatDate = (value) => {
  if (!value) return "—";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return String(value);
  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  });
};

const StudentPayments = () => {
  const navigate = useNavigate();
  const storedUser = getStoredUser();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [methodFilter, setMethodFilter] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedPayment, setSelectedPayment] = useState(null);

  const todayLabel = new Date().toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  const loadPayments = async () => {
    try {
      setLoading(true);
      setError("");
      const data = await fetchMyPayments();
      setPayments(data);
    } catch (err) {
      setError(
        err?.response?.data?.error ||
          err?.response?.data?.message ||
          "Failed to load your payment history from the server."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPayments();
  }, []);

  const handleLogout = () => {
    clearAuthStorage();
    navigate("/login", { replace: true });
  };

  const paymentMethods = useMemo(() => {
    const methods = new Set(
      payments
        .map((p) => p.payment_method)
        .filter((m) => m !== undefined && m !== null && String(m).trim() !== "")
    );
    return ["ALL", ...Array.from(methods)];
  }, [payments]);

  const completedTotal = useMemo(() => {
    return payments
      .filter((p) => String(p.status || "").toLowerCase() === "completed")
      .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
  }, [payments]);

  const filteredPayments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return payments.filter((pay) => {
      const matchesMethod =
        methodFilter === "ALL" ||
        String(pay.payment_method || "") === String(methodFilter);
      if (!matchesMethod) return false;

      if (!q) return true;

      const payNum = String(pay.payment_number || `PAY-${pay.id}`).toLowerCase();
      const ref = String(pay.transaction_reference || "").toLowerCase();
      const method = String(pay.payment_method || "").toLowerCase();
      const notes = String(pay.notes || "").toLowerCase();

      return (
        payNum.includes(q) ||
        ref.includes(q) ||
        method.includes(q) ||
        notes.includes(q)
      );
    });
  }, [payments, methodFilter, searchQuery]);

  const displayName =
    payments[0]?.student?.full_name || storedUser?.email || "Student";
  const studentIdNo = payments[0]?.student?.student_id_no || null;

  const initials = displayName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  const navLinkClass = ({ isActive }) =>
    `flex items-center gap-3 rounded-lg px-4 py-2.5 text-sm font-medium transition ${
      isActive
        ? "bg-[#2E75B6] text-white shadow-2xs"
        : "text-blue-100 hover:bg-white/10 hover:text-white"
    }`;

  return (
    <div className="min-h-screen bg-[#F5F7FA] text-slate-800 font-['Inter',sans-serif] flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 sm:px-8 py-3">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen((prev) => !prev)}
              className="lg:hidden rounded-lg border border-slate-300 px-2.5 py-1.5 text-slate-700 hover:bg-slate-50"
              aria-label="Toggle sidebar"
            >
              ☰
            </button>

            <div className="h-10 w-10 rounded-lg bg-[#1F4E79] text-white font-['Poppins',sans-serif] font-bold text-xs flex flex-col items-center justify-center shrink-0">
              <span>IUB</span>
              <span className="text-[8px] tracking-wider text-blue-200">HMS</span>
            </div>

            <div>
              <h1 className="font-['Poppins',sans-serif] text-sm sm:text-base font-bold text-[#1F4E79] leading-tight">
                The Islamia University of Bahawalpur
              </h1>
              <p className="text-xs text-slate-500">
                Hostel Management System | Student Portal
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 sm:gap-5">
            <div className="hidden md:flex items-center gap-2.5 text-xs text-slate-600">
              <span>{todayLabel}</span>
              <span className="rounded-md bg-blue-50 border border-blue-200 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-[#2E75B6]">
                STUDENT
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-full bg-[#1F4E79] text-white font-['Poppins',sans-serif] font-semibold text-xs flex items-center justify-center shrink-0">
                {initials || "ST"}
              </div>
              <div className="hidden sm:block text-left">
                <p className="text-xs font-bold text-slate-800 leading-tight truncate max-w-[160px]">
                  {displayName}
                </p>
                <p className="text-[11px] text-slate-500">
                  {studentIdNo || "Student"}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-red-50 hover:text-[#E74C3C] hover:border-red-200 transition cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </div>
      </header>

      {/* Body Layout */}
      <div className="flex-1 flex relative">
        {sidebarOpen && (
          <div
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 z-20 bg-slate-900/40 lg:hidden"
          />
        )}

        <aside
          className={`fixed inset-y-0 left-0 z-20 w-64 bg-[#1F4E79] text-white pt-20 lg:pt-5 px-3.5 pb-6 flex flex-col justify-between transition-transform duration-200 lg:static lg:translate-x-0 ${
            sidebarOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <nav className="space-y-1.5">
            {STUDENT_NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={navLinkClass}
              >
                <span aria-hidden="true">{item.icon}</span>
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>

          <div className="rounded-lg bg-white/10 border border-white/15 p-3 text-xs text-blue-100">
            <p className="font-semibold text-white">Payment Records</p>
            <p className="mt-0.5 text-[11px] text-blue-200">
              All logged transactions from your student account.
            </p>
          </div>
        </aside>

        <main className="flex-1 p-4 sm:p-7 max-w-6xl w-full mx-auto space-y-6">
          {/* Header Banner */}
          <section className="bg-white rounded-xl border border-slate-200 p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h2 className="font-['Poppins',sans-serif] text-xl sm:text-2xl font-bold text-slate-900">
                Payment History
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-slate-500">
                Review recorded hostel fee payments, methods, and transaction references
              </p>
            </div>

            <Link
              to="/student/invoices"
              className="inline-flex items-center justify-center rounded-lg bg-[#1F4E79] px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#2E75B6] transition self-start sm:self-auto"
            >
              View Invoices
            </Link>
          </section>

          {/* Summary Cards */}
          <section className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs">
              <p className="text-xs font-medium text-slate-500">
                Total Completed Payments
              </p>
              <p className="mt-1.5 font-['Poppins',sans-serif] text-2xl font-bold text-[#27AE60]">
                {formatPKR(completedTotal)}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Verified hostel fee payments
              </p>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs">
              <p className="text-xs font-medium text-slate-500">
                Total Transactions
              </p>
              <p className="mt-1.5 font-['Poppins',sans-serif] text-2xl font-bold text-[#1F4E79]">
                {payments.length}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {payments.length > 0
                  ? `Latest payment on ${formatDate(
                      payments[0].payment_date || payments[0].created_at
                    )}`
                  : "No payments recorded yet"}
              </p>
            </div>
          </section>

          {/* Filter & Search Bar */}
          <section className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="w-full sm:w-56">
              <label
                htmlFor="payment-method-filter"
                className="block text-xs font-semibold text-slate-600 mb-1"
              >
                Payment Method
              </label>
              <select
                id="payment-method-filter"
                value={methodFilter}
                onChange={(e) => setMethodFilter(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm text-slate-800 focus:border-[#2E75B6] focus:outline-none focus:ring-2 focus:ring-[#2E75B6]/20"
              >
                {paymentMethods.map((method) => (
                  <option key={method} value={method}>
                    {method === "ALL" ? "All Methods" : method}
                  </option>
                ))}
              </select>
            </div>

            <div className="w-full sm:w-72">
              <label
                htmlFor="payment-search"
                className="block text-xs font-semibold text-slate-600 mb-1"
              >
                Search Payment or Reference
              </label>
              <input
                id="payment-search"
                type="text"
                placeholder="e.g. PAY-..., reference, notes..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs sm:text-sm text-slate-800 placeholder:text-slate-400 focus:border-[#2E75B6] focus:outline-none focus:ring-2 focus:ring-[#2E75B6]/20"
              />
            </div>
          </section>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-[#E74C3C] font-medium flex items-center justify-between gap-4"
            >
              <span>{error}</span>
              <button
                type="button"
                onClick={loadPayments}
                className="rounded-lg border border-red-300 bg-white px-3 py-1 text-xs font-semibold text-[#E74C3C] hover:bg-red-100 transition cursor-pointer shrink-0"
              >
                Retry
              </button>
            </div>
          )}

          {/* Payments Table */}
          <section className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-['Poppins',sans-serif] text-base font-bold text-slate-800">
                Transaction History
              </h3>
              <span className="text-xs text-slate-500">
                Showing {filteredPayments.length} of {payments.length}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                    <th className="py-3.5 px-6">Payment #</th>
                    <th className="py-3.5 px-4">Date</th>
                    <th className="py-3.5 px-4">Amount</th>
                    <th className="py-3.5 px-4">Method</th>
                    <th className="py-3.5 px-4">Reference</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-6">Info</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                  {loading ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-slate-500">
                        Loading payment history from database...
                      </td>
                    </tr>
                  ) : filteredPayments.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-slate-500">
                        No payment records found.
                      </td>
                    </tr>
                  ) : (
                    filteredPayments.map((pay) => {
                      const payCode = pay.payment_number || `PAY-${pay.id}`;
                      const statusLower = String(pay.status || "").toLowerCase();
                      const badgeClass =
                        statusLower === "completed"
                          ? "bg-emerald-50 text-[#27AE60] border-emerald-200"
                          : "bg-slate-100 text-slate-700 border-slate-200";

                      return (
                        <tr
                          key={pay.id}
                          className="hover:bg-slate-50/80 transition"
                        >
                          <td className="py-3.5 px-6 font-semibold text-slate-800">
                            {payCode}
                          </td>
                          <td className="py-3.5 px-4 text-slate-600">
                            {formatDate(pay.payment_date || pay.created_at)}
                          </td>
                          <td className="py-3.5 px-4 font-semibold text-slate-800">
                            {formatPKR(pay.amount)}
                          </td>
                          <td className="py-3.5 px-4 text-slate-700 capitalize">
                            {String(pay.payment_method || "—").replace(/_/g, " ")}
                          </td>
                          <td className="py-3.5 px-4 text-slate-600">
                            {pay.transaction_reference || "—"}
                          </td>
                          <td className="py-3.5 px-4">
                            <span
                              className={`inline-flex items-center rounded-md border px-2.5 py-0.5 text-[11px] font-bold uppercase ${badgeClass}`}
                            >
                              {pay.status || "completed"}
                            </span>
                          </td>
                          <td className="py-3.5 px-6">
                            <button
                              type="button"
                              onClick={() => setSelectedPayment(pay)}
                              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-[#2E75B6] hover:text-[#1F4E79] transition cursor-pointer"
                            >
                              View Note
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </main>
      </div>

      {/* Payment Detail Modal */}
      {selectedPayment && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          onClick={() => setSelectedPayment(null)}
        >
          <div
            className="bg-white rounded-xl border border-slate-200 max-w-md w-full p-6 shadow-lg space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-[#2E75B6]">
                  Payment Record
                </p>
                <h3 className="font-['Poppins',sans-serif] text-lg font-bold text-slate-900">
                  {selectedPayment.payment_number || `PAY-${selectedPayment.id}`}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPayment(null)}
                className="text-slate-400 hover:text-slate-700 text-lg leading-none cursor-pointer"
                aria-label="Close modal"
              >
                ✕
              </button>
            </div>

            <dl className="space-y-2.5 text-xs sm:text-sm">
              <div className="flex justify-between">
                <dt className="text-slate-500">Payment Date</dt>
                <dd className="font-semibold text-slate-800">
                  {formatDate(
                    selectedPayment.payment_date || selectedPayment.created_at
                  )}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Amount Paid</dt>
                <dd className="font-semibold text-[#27AE60]">
                  {formatPKR(selectedPayment.amount)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Method</dt>
                <dd className="font-semibold text-slate-800 capitalize">
                  {String(selectedPayment.payment_method || "—").replace(
                    /_/g,
                    " "
                  )}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Transaction Ref</dt>
                <dd className="font-semibold text-slate-800">
                  {selectedPayment.transaction_reference || "None"}
                </dd>
              </div>
              <div className="border-t border-slate-100 pt-2.5">
                <dt className="text-slate-500 mb-1">Notes</dt>
                <dd className="rounded-lg bg-slate-50 border border-slate-200 p-3 text-slate-700">
                  {selectedPayment.notes || "No additional notes recorded."}
                </dd>
              </div>
            </dl>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedPayment(null)}
                className="rounded-lg bg-[#1F4E79] px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#2E75B6] transition cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StudentPayments;