import { useEffect, useMemo, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { clearAuthStorage, getStoredUser } from "../../utils/authStorage";
import { fetchMyInvoices } from "../../services/invoiceService";

const STUDENT_NAV = [
  { label: "My Dashboard", to: "/student/dashboard" },
  { label: "Available Rooms", to: "/student/rooms" },
  { label: "Fees & Invoices", to: "/student/invoices" },
  { label: "Payment History", to: "/student/payments" },
];

const STATUS_TABS = ["ALL", "UNPAID", "PARTIAL", "PAID"];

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

const formatBillingMonth = (value) => {
  if (!value) return "—";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return String(value);
  return parsed.toLocaleDateString("en-US", {
    month: "short",
    year: "numeric",
  });
};

const StudentInvoices = () => {
  const navigate = useNavigate();
  const storedUser = getStoredUser();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedInvoice, setSelectedInvoice] = useState(null);

  const todayLabel = new Date().toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  const loadInvoices = async () => {
    try {
      setLoading(true);
      setError("");
      const data = await fetchMyInvoices();
      setInvoices(data);
    } catch (err) {
      setError(
        err?.response?.data?.error ||
          err?.response?.data?.message ||
          "Failed to load your invoices from the server."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInvoices();
  }, []);

  const handleLogout = () => {
    clearAuthStorage();
    navigate("/login", { replace: true });
  };

  const summary = useMemo(() => {
    let totalBilled = 0;
    let totalPaid = 0;
    let totalDue = 0;

    for (const inv of invoices) {
      const billed = Number(inv.total_amount ?? 0) || 0;
      const paid = Number(inv.paid_amount ?? 0) || 0;
      const remaining = Math.max(0, billed - paid);

      totalBilled += billed;
      totalPaid += paid;
      if (String(inv.status || "").toLowerCase() !== "paid") {
        totalDue += remaining;
      }
    }

    return { totalBilled, totalPaid, totalDue };
  }, [invoices]);

  const filteredInvoices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return invoices.filter((inv) => {
      const statusUpper = String(inv.status || "UNPAID").toUpperCase();
      if (statusFilter !== "ALL" && statusUpper !== statusFilter) {
        return false;
      }

      if (!q) return true;

      const invNum = String(inv.invoice_number || `INV-${inv.id}`).toLowerCase();
      const monthStr = formatBillingMonth(inv.billing_month).toLowerCase();
      const rawMonth = String(inv.billing_month || "").toLowerCase();

      return (
        invNum.includes(q) ||
        monthStr.includes(q) ||
        rawMonth.includes(q) ||
        statusUpper.toLowerCase().includes(q)
      );
    });
  }, [invoices, statusFilter, searchQuery]);

  const displayName =
    invoices[0]?.student?.full_name || storedUser?.email || "Student";
  const studentIdNo = invoices[0]?.student?.student_id_no || null;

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

  const getStatusBadge = (status) => {
    const normalized = String(status || "unpaid").toLowerCase();
    if (normalized === "paid") {
      return "bg-emerald-50 text-[#27AE60] border-emerald-200";
    }
    if (normalized === "partial") {
      return "bg-amber-50 text-amber-700 border-amber-200";
    }
    return "bg-red-50 text-[#E74C3C] border-red-200";
  };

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
            <p className="font-semibold text-white">Billing &amp; Invoices</p>
            <p className="mt-0.5 text-[11px] text-blue-200">
              Payments are recorded by hostel staff.
            </p>
          </div>
        </aside>

        <main className="flex-1 p-4 sm:p-7 max-w-6xl w-full mx-auto space-y-6">
          {/* Header Banner */}
          <section className="bg-white rounded-xl border border-slate-200 p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h2 className="font-['Poppins',sans-serif] text-xl sm:text-2xl font-bold text-slate-900">
                Fees &amp; Invoices
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-slate-500">
                View your monthly hostel fee invoices, due dates, and balances
              </p>
            </div>

            <Link
              to="/student/payments"
              className="inline-flex items-center justify-center rounded-lg bg-[#1F4E79] px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#2E75B6] transition self-start sm:self-auto"
            >
              View Payment History
            </Link>
          </section>

          {/* Summary Cards */}
          <section className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs">
              <p className="text-xs font-medium text-slate-500">
                Total Billed
              </p>
              <p className="mt-1.5 font-['Poppins',sans-serif] text-xl font-bold text-[#1F4E79]">
                {formatPKR(summary.totalBilled)}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Across {invoices.length}{" "}
                {invoices.length === 1 ? "invoice" : "invoices"}
              </p>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs">
              <p className="text-xs font-medium text-slate-500">Total Paid</p>
              <p className="mt-1.5 font-['Poppins',sans-serif] text-xl font-bold text-[#27AE60]">
                {formatPKR(summary.totalPaid)}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Credited toward billed fees
              </p>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs">
              <p className="text-xs font-medium text-slate-500">
                Outstanding Due
              </p>
              <p
                className={`mt-1.5 font-['Poppins',sans-serif] text-xl font-bold ${
                  summary.totalDue === 0 ? "text-[#27AE60]" : "text-[#E74C3C]"
                }`}
              >
                {formatPKR(summary.totalDue)}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {summary.totalDue === 0
                  ? "No pending balance"
                  : "Balance remaining on open invoices"}
              </p>
            </div>
          </section>

          {/* Filter & Search Bar */}
          <section className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 shadow-2xs flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="flex flex-wrap gap-2">
              {STATUS_TABS.map((tab) => {
                const active = statusFilter === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setStatusFilter(tab)}
                    className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                      active
                        ? "bg-[#1F4E79] text-white"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    }`}
                  >
                    {tab === "ALL" ? "All Invoices" : tab}
                  </button>
                );
              })}
            </div>

            <div className="w-full md:w-72">
              <input
                type="text"
                placeholder="Search invoice # or month..."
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
                onClick={loadInvoices}
                className="rounded-lg border border-red-300 bg-white px-3 py-1 text-xs font-semibold text-[#E74C3C] hover:bg-red-100 transition cursor-pointer shrink-0"
              >
                Retry
              </button>
            </div>
          )}

          {/* Invoices Table */}
          <section className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-['Poppins',sans-serif] text-base font-bold text-slate-800">
                Invoice Records
              </h3>
              <span className="text-xs text-slate-500">
                Showing {filteredInvoices.length} of {invoices.length}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                    <th className="py-3.5 px-6">Invoice #</th>
                    <th className="py-3.5 px-4">Billing Month</th>
                    <th className="py-3.5 px-4">Total Amount</th>
                    <th className="py-3.5 px-4">Paid Amount</th>
                    <th className="py-3.5 px-4">Due Date</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-6">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                  {loading ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-slate-500">
                        Loading invoices from database...
                      </td>
                    </tr>
                  ) : filteredInvoices.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-slate-500">
                        No invoices match your current filter.
                      </td>
                    </tr>
                  ) : (
                    filteredInvoices.map((inv) => {
                      const invCode = inv.invoice_number || `INV-${inv.id}`;
                      const billed = Number(inv.total_amount ?? 0) || 0;
                      const paid = Number(inv.paid_amount ?? 0) || 0;
                      const balance = Math.max(0, billed - paid);

                      return (
                        <tr
                          key={inv.id}
                          className="hover:bg-slate-50/80 transition"
                        >
                          <td className="py-3.5 px-6 font-semibold text-slate-800">
                            {invCode}
                          </td>
                          <td className="py-3.5 px-4 text-slate-600">
                            {formatBillingMonth(inv.billing_month)}
                          </td>
                          <td className="py-3.5 px-4 font-semibold text-slate-800">
                            {formatPKR(billed)}
                          </td>
                          <td className="py-3.5 px-4 text-slate-600">
                            {formatPKR(paid)}
                          </td>
                          <td className="py-3.5 px-4 text-slate-600">
                            {formatDate(inv.due_date)}
                          </td>
                          <td className="py-3.5 px-4">
                            <span
                              className={`inline-flex items-center rounded-md border px-2.5 py-0.5 text-[11px] font-bold uppercase ${getStatusBadge(
                                inv.status
                              )}`}
                            >
                              {inv.status || "unpaid"}
                            </span>
                          </td>
                          <td className="py-3.5 px-6">
                            <button
                              type="button"
                              onClick={() =>
                                setSelectedInvoice({ ...inv, balance })
                              }
                              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-[#2E75B6] hover:text-[#1F4E79] transition cursor-pointer"
                            >
                              View Breakdown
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

      {/* Invoice Breakdown Modal */}
      {selectedInvoice && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          onClick={() => setSelectedInvoice(null)}
        >
          <div
            className="bg-white rounded-xl border border-slate-200 max-w-md w-full p-6 shadow-lg space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-[#2E75B6]">
                  Invoice Details
                </p>
                <h3 className="font-['Poppins',sans-serif] text-lg font-bold text-slate-900">
                  {selectedInvoice.invoice_number || `INV-${selectedInvoice.id}`}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedInvoice(null)}
                className="text-slate-400 hover:text-slate-700 text-lg leading-none cursor-pointer"
                aria-label="Close modal"
              >
                ✕
              </button>
            </div>

            <dl className="space-y-2.5 text-xs sm:text-sm">
              <div className="flex justify-between">
                <dt className="text-slate-500">Billing Month</dt>
                <dd className="font-semibold text-slate-800">
                  {formatBillingMonth(selectedInvoice.billing_month)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Issue Date</dt>
                <dd className="font-semibold text-slate-800">
                  {formatDate(selectedInvoice.issue_date)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Due Date</dt>
                <dd className="font-semibold text-slate-800">
                  {formatDate(selectedInvoice.due_date)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Total Amount</dt>
                <dd className="font-semibold text-slate-800">
                  {formatPKR(selectedInvoice.total_amount)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Paid Amount</dt>
                <dd className="font-semibold text-[#27AE60]">
                  {formatPKR(selectedInvoice.paid_amount)}
                </dd>
              </div>
              <div className="flex justify-between border-t border-slate-100 pt-2.5">
                <dt className="font-semibold text-slate-700">Remaining Balance</dt>
                <dd className="font-bold text-[#1F4E79]">
                  {formatPKR(selectedInvoice.balance)}
                </dd>
              </div>
            </dl>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedInvoice(null)}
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

export default StudentInvoices;