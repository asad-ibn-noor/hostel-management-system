import { useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { clearAuthStorage, getStoredUser } from "../utils/authStorage";
import { fetchStudentDashboardData } from "../services/studentPortalService";

const STUDENT_NAV = [
  { label: "My Dashboard", to: "/student/dashboard" },
  { label: "Available Rooms", to: "/student/rooms"},
  { label: "Fees & Invoices", to: "/student/invoices",},
  { label: "Payment History", to: "/student/payments",},
];

const formatPKR = (amount) => {
  const num = Number(amount ?? 0);
  if (Number.isNaN(num)) return "PKR 0.00";
  return `PKR ${num.toLocaleString("en-PK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  });
};

const formatBillingMonth = (billingMonth) => {
  if (!billingMonth) return "—";
  const date = new Date(billingMonth);
  if (Number.isNaN(date.getTime())) return String(billingMonth);
  return date.toLocaleDateString("en-US", {
    month: "short",
    year: "numeric",
  });
};

const StudentDashboard = () => {
  const navigate = useNavigate();
  const storedUser = getStoredUser();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [dashboardData, setDashboardData] = useState({
    student: null,
    invoices: [],
    payments: [],
  });

  const todayLabel = new Date().toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  useEffect(() => {
    let active = true;

    const loadData = async () => {
      try {
        setLoading(true);
        setError("");
        const result = await fetchStudentDashboardData(storedUser);
        if (active) {
          setDashboardData(result);
        }
      } catch (err) {
        if (active) {
          setError(
            err?.response?.data?.error ||
              err?.response?.data?.message ||
              "Unable to load student records from the database."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadData();
    return () => {
      active = false;
    };
  }, []);

  const handleLogout = () => {
    clearAuthStorage();
    navigate("/login", { replace: true });
  };

  const { student, invoices, payments } = dashboardData;

  const fullName = student?.full_name || storedUser?.email || "Student";
  const studentIdNo = student?.student_id_no || "Pending ID";
  const residentStatus = student?.status
    ? `${student.status.charAt(0).toUpperCase()}${student.status.slice(1).replace("_", " ")}`
    : "Active";

  const unpaidOrPartial = invoices.filter((inv) =>
    ["unpaid", "partial"].includes(String(inv.status || "").toLowerCase())
  );

  const currentDue = unpaidOrPartial.reduce((sum, inv) => {
    const total = Number(inv.total_amount ?? 0);
    const paid = Number(inv.paid_amount ?? 0);
    return sum + Math.max(0, total - paid);
  }, 0);

  const totalPaid = payments
    .filter((p) => String(p.status || "").toLowerCase() === "completed")
    .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);

  const latestPayment = payments[0] || null;
  const latestInvoice = invoices[0] || null;

  const initials = fullName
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
      {/* Top Bar */}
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
                <p className="text-xs font-bold text-slate-800 leading-tight">
                  {fullName}
                </p>
                <p className="text-[11px] text-slate-500">{studentIdNo}</p>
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

      {/* Sidebar + Workspace */}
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
            <p className="font-semibold text-white">{studentIdNo}</p>
            <p className="mt-0.5 text-[11px] text-blue-200">
              Status: {residentStatus}
            </p>
          </div>
        </aside>

        <main className="flex-1 p-4 sm:p-7 max-w-6xl w-full mx-auto space-y-6">
          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-[#E74C3C] font-medium"
            >
              {error}
            </div>
          )}

          {/* Welcome Banner */}
          <section className="bg-white rounded-xl border border-slate-200 p-6 shadow-2xs">
            <h2 className="font-['Poppins',sans-serif] text-xl sm:text-2xl font-bold text-slate-900">
              Assalam-o-Alaikum, {fullName}!
            </h2>
            <p className="mt-2 text-xs sm:text-sm text-slate-600 flex flex-wrap items-center gap-x-2 gap-y-1">
              <span>Student ID: {studentIdNo}</span>
              {student?.contact && (
                <>
                  <span className="text-slate-300">|</span>
                  <span>Contact: {student.contact}</span>
                </>
              )}
              <span className="text-slate-300">|</span>
              <span>Status:</span>
              <span className="inline-flex items-center rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-xs font-semibold text-[#27AE60]">
                {residentStatus}
              </span>
            </p>
          </section>

          {/* 2-Column Summary Cards */}
          <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Student Account & Room Availability Card */}
            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-2xs flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 text-[#1F4E79]">
                  <span aria-hidden="true">🎓</span>
                  <h3 className="font-['Poppins',sans-serif] text-base font-bold text-slate-800">
                    Student Profile &amp; Housing
                  </h3>
                </div>

                {loading ? (
                  <p className="mt-4 text-sm text-slate-500">
                    Loading student profile...
                  </p>
                ) : (
                  <div className="mt-4 space-y-3 text-xs sm:text-sm">
                    <div>
                      <p className="text-xs font-medium text-slate-500">
                        Full Name &amp; ID
                      </p>
                      <p className="font-bold text-slate-900 mt-0.5">
                        {fullName} ({studentIdNo})
                      </p>
                    </div>

                    {student?.gender && (
                      <div>
                        <p className="text-xs font-medium text-slate-500">
                          Gender
                        </p>
                        <p className="font-semibold text-slate-800 capitalize mt-0.5">
                          {student.gender}
                        </p>
                      </div>
                    )}

                    {student?.emergency_contact_name && (
                      <div>
                        <p className="text-xs font-medium text-slate-500">
                          Emergency Contact
                        </p>
                        <p className="font-semibold text-slate-800 mt-0.5">
                          {student.emergency_contact_name}
                          {student.emergency_contact_phone
                            ? ` (${student.emergency_contact_phone})`
                            : ""}
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between text-xs sm:text-sm">
                <Link
                  to="/student/rooms"
                  className="font-semibold text-[#2E75B6] hover:text-[#1F4E79]"
                >
                  Browse Available Rooms
                </Link>
                <span className="text-slate-400">&rsaquo;</span>
              </div>
            </div>

            {/* Financial Status */}
            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-2xs flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 text-[#1F4E79]">
                  <span aria-hidden="true">💳</span>
                  <h3 className="font-['Poppins',sans-serif] text-base font-bold text-slate-800">
                    Financial Status
                  </h3>
                </div>

                {loading ? (
                  <p className="mt-4 text-sm text-slate-500">
                    Loading financial status...
                  </p>
                ) : (
                  <div className="mt-4 space-y-4">
                    <div>
                      <p className="text-xs font-medium text-slate-500">
                        Current Due
                      </p>
                      <div className="mt-1 flex items-center gap-2.5">
                        <span
                          className={`font-['Poppins',sans-serif] text-2xl font-bold ${
                            currentDue === 0
                              ? "text-[#27AE60]"
                              : "text-[#E74C3C]"
                          }`}
                        >
                          {formatPKR(currentDue)}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            currentDue === 0
                              ? "bg-emerald-50 text-[#27AE60] border border-emerald-200"
                              : "bg-red-50 text-[#E74C3C] border border-red-200"
                          }`}
                        >
                          {currentDue === 0
                            ? "All Paid"
                            : `${unpaidOrPartial.length} Due`}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 text-xs sm:text-sm">
                      <div>
                        <p className="text-xs font-medium text-slate-500">
                          Total Paid
                        </p>
                        <p className="font-semibold text-slate-800 mt-0.5">
                          {latestPayment
                            ? `Last payment on ${formatDate(latestPayment.payment_date)}`
                            : latestInvoice
                            ? `Latest: ${latestInvoice.invoice_number}`
                            : "No payments recorded"}
                        </p>
                      </div>
                      <p className="text-sm font-bold text-slate-900">
                        {formatPKR(totalPaid)}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between text-xs sm:text-sm">
                <span className="text-slate-500">
                  Quick action:{" "}
                  <Link
                    to="/student/payments"
                    className="font-semibold text-[#2E75B6] hover:text-[#1F4E79]"
                  >
                    View Billing History
                  </Link>
                </span>
                <span className="text-slate-400">&rsaquo;</span>
              </div>
            </div>
          </section>

          {/* Full-Width Invoices & Fee Records */}
          <section className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
            <div className="px-6 py-5 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <span aria-hidden="true">🧾</span>
                <h3 className="font-['Poppins',sans-serif] text-base font-bold text-slate-800">
                  Invoices &amp; Fee Records
                </h3>
              </div>
              <p className="mt-1 text-xs sm:text-sm text-slate-500">
                Monthly hostel fee invoices from your database record
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                    <th className="py-3.5 px-6">Invoice</th>
                    <th className="py-3.5 px-4">Billing Month</th>
                    <th className="py-3.5 px-4">Total Amount</th>
                    <th className="py-3.5 px-4">Paid Amount</th>
                    <th className="py-3.5 px-4">Due Date</th>
                    <th className="py-3.5 px-6">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                  {loading ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-500">
                        Loading invoices...
                      </td>
                    </tr>
                  ) : invoices.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-500">
                        No invoices found for your account.
                      </td>
                    </tr>
                  ) : (
                    invoices.map((inv) => {
                      const statusLower = String(inv.status || "").toLowerCase();
                      const badgeStyle =
                        statusLower === "paid"
                          ? "bg-emerald-50 text-[#27AE60] border-emerald-200"
                          : statusLower === "partial"
                          ? "bg-amber-50 text-amber-700 border-amber-200"
                          : "bg-red-50 text-[#E74C3C] border-red-200";

                      return (
                        <tr
                          key={inv.id}
                          className="hover:bg-slate-50/80 transition"
                        >
                          <td className="py-3.5 px-6 font-semibold text-slate-800">
                            {inv.invoice_number || `INV-${inv.id}`}
                          </td>
                          <td className="py-3.5 px-4 text-slate-600">
                            {formatBillingMonth(inv.billing_month)}
                          </td>
                          <td className="py-3.5 px-4 font-semibold text-slate-800">
                            {formatPKR(inv.total_amount)}
                          </td>
                          <td className="py-3.5 px-4 text-slate-600">
                            {formatPKR(inv.paid_amount)}
                          </td>
                          <td className="py-3.5 px-4 text-slate-600">
                            Due: {formatDate(inv.due_date)}
                          </td>
                          <td className="py-3.5 px-6">
                            <span
                              className={`inline-flex items-center rounded-md border px-2.5 py-0.5 text-[11px] font-bold uppercase ${badgeStyle}`}
                            >
                              {inv.status || "unpaid"}
                            </span>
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
    </div>
  );
};

export default StudentDashboard;