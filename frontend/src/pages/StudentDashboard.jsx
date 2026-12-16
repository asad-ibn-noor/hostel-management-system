import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import StudentLayout from "../components/StudentLayout";
import {
  getStoredUser,
  getUserDisplayMeta,
  updateStoredUser,
} from "../utils/authStorage";
import { fetchStudentDashboardData } from "../services/studentPortalService";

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
  const storedUser = getStoredUser();
  const displayMeta = getUserDisplayMeta(storedUser);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [dashboardData, setDashboardData] = useState({
    student: null,
    invoices: [],
    payments: [],
  });

  useEffect(() => {
    let active = true;

    const loadData = async () => {
      try {
        setLoading(true);
        setError("");
        const result = await fetchStudentDashboardData(storedUser);
        if (!active) return;

        setDashboardData(result);

        if (result?.student) {
          const patch = {};
          if (result.student.full_name) patch.full_name = result.student.full_name;
          if (result.student.student_id_no) {
            patch.student_id_no = result.student.student_id_no;
          }
          if (Object.keys(patch).length > 0) {
            updateStoredUser(patch);
          }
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

  const { student, invoices, payments } = dashboardData;

  const fullName = student?.full_name || displayMeta.fullName;
  const studentIdNo =
    student?.student_id_no || displayMeta.idCode || "Pending ID";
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

  return (
    <StudentLayout subtitle="Student Dashboard">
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
            <h3 className="font-['Poppins',sans-serif] text-base font-bold text-slate-800">
              Student Profile &amp; Housing
            </h3>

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
                    <p className="text-xs font-medium text-slate-500">Gender</p>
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
            <h3 className="font-['Poppins',sans-serif] text-base font-bold text-slate-800">
              Financial Status
            </h3>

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
                        currentDue === 0 ? "text-[#27AE60]" : "text-[#E74C3C]"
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
          <h3 className="font-['Poppins',sans-serif] text-base font-bold text-slate-800">
            Invoices &amp; Fee Records
          </h3>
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
    </StudentLayout>
  );
};

export default StudentDashboard;