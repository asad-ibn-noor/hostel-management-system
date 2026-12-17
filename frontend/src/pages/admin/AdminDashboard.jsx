import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AdminLayout from "../../components/AdminLayout";
import {
  approveStudentApplication,
  createFeeStructureItem,
  createPaymentRecord,
  createRoomItem,
  createWardenAccount,
  exportDashboardCsv,
  fetchAdminOverview,
  generateMonthlyInvoices,
  rejectStudentApplication,
} from "../../services/adminService";

const formatPKR = (value) => {
  const num = Number(value ?? 0);
  if (Number.isNaN(num)) return "PKR 0";
  return `PKR ${num.toLocaleString("en-PK", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
};

const formatHour = (hour) => {
  const h = Number(hour);
  if (Number.isNaN(h)) return "—";
  const period = h >= 12 ? "PM" : "AM";
  const twelve = h % 12 === 0 ? 12 : h % 12;
  return `${twelve}:00 ${period}`;
};

const AdminDashboard = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [exporting, setExporting] = useState(false);
  const [actionBusyId, setActionBusyId] = useState(null);

  const [overview, setOverview] = useState({
    overall: {
      total_capacity: 0,
      total_occupied: 0,
      total_available: 0,
      occupancy_rate: "0%",
    },
    breakdown: [],
    paymentsStats: { total_revenue: 0, pending_dues: 0, monthly_trend: [] },
    visitorStats: { dailyCounts: [], peakHours: [] },
    pendingStudents: [],
  });

  const [activeModal, setActiveModal] = useState(null);
  const [submittingModal, setSubmittingModal] = useState(false);

  const [wardenForm, setWardenForm] = useState({
    full_name: "",
    employee_id_no: "",
    email: "",
    password: "",
    contact: "",
    designation: "Warden",
  });

  const [roomForm, setRoomForm] = useState({
    room_number: "",
    block: "",
    floor: "1",
    room_type: "double",
    capacity: "2",
  });

  const ROOM_TYPE_CAPACITY = {
    single: 1,
    double: 2,
    triple: 3,
  };

  const [feeForm, setFeeForm] = useState({
    room_type: "double",
    monthly_fee: "",
    effective_from: new Date().toISOString().slice(0, 10),
    effective_to: "",
  });

  const [invoiceForm, setInvoiceForm] = useState({
    month_picker: new Date().toISOString().slice(0, 7),
  });

  const [paymentForm, setPaymentForm] = useState({
    invoice_id: "",
    student_id: "",
    amount: "",
    payment_method: "bank_transfer",
    transaction_reference: "",
    notes: "",
  });

  const loadOverview = async () => {
    try {
      setLoading(true);
      setError("");
      const data = await fetchAdminOverview();
      setOverview(data);
    } catch (err) {
      setError(
        err?.response?.data?.error ||
          err?.response?.data?.message ||
          "Unable to load administrator dashboard statistics.",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOverview();
  }, []);

  const handleExportCsv = async () => {
    try {
      setExporting(true);
      setError("");
      setFeedback("");
      const blob = await exportDashboardCsv();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute(
        "download",
        `Hostel_Dashboard_Report_${new Date().toISOString().slice(0, 10)}.csv`,
      );
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      setFeedback("CSV report downloaded.");
    } catch (err) {
      setError(err?.response?.data?.error || "Failed to export CSV report.");
    } finally {
      setExporting(false);
    }
  };

  const handleApprove = async (userId) => {
    try {
      setActionBusyId(userId);
      setError("");
      setFeedback("");
      await approveStudentApplication(userId);
      setFeedback("Student account approved.");
      await loadOverview();
    } catch (err) {
      setError(err?.response?.data?.error || "Failed to approve student.");
    } finally {
      setActionBusyId(null);
    }
  };

  const handleReject = async (userId) => {
    try {
      setActionBusyId(userId);
      setError("");
      setFeedback("");
      await rejectStudentApplication(userId);
      setFeedback("Student application rejected and removed.");
      await loadOverview();
    } catch (err) {
      setError(err?.response?.data?.error || "Failed to reject student.");
    } finally {
      setActionBusyId(null);
    }
  };

  const handleModalSubmit = async (e) => {
    e.preventDefault();
    try {
      setSubmittingModal(true);
      setError("");
      setFeedback("");

      if (activeModal === "warden") {
        await createWardenAccount(wardenForm);
        setFeedback("Warden account created.");
        setWardenForm({
          full_name: "",
          employee_id_no: "",
          email: "",
          password: "",
          contact: "",
          designation: "Warden",
        });
      } else if (activeModal === "room") {
        await createRoomItem({
          ...roomForm,
          floor: Number(roomForm.floor) || 1,
          capacity: Number(roomForm.capacity) || 1,
        });
        setFeedback("Room created.");
        setRoomForm({
          room_number: "",
          block: "",
          floor: "1",
          room_type: "double",
          capacity: "2",
        });
      } else if (activeModal === "fee") {
        await createFeeStructureItem({
          room_type: feeForm.room_type,
          monthly_fee: Number(feeForm.monthly_fee),
          effective_from: feeForm.effective_from,
          effective_to: feeForm.effective_to || null,
        });
        setFeedback("Fee structure created.");
      } else if (activeModal === "invoices") {
        const targetMonth = `${invoiceForm.month_picker}-01`;
        const { data } = await generateMonthlyInvoices({
          target_month: targetMonth,
        });
        setFeedback(
          `Billing cycle complete: ${data?.generated ?? 0} generated, ${
            data?.skipped_due_to_existing ?? 0
          } skipped.`,
        );
      } else if (activeModal === "payment") {
        await createPaymentRecord({
          invoice_id: Number(paymentForm.invoice_id),
          student_id: Number(paymentForm.student_id),
          amount: Number(paymentForm.amount),
          payment_method: paymentForm.payment_method,
          transaction_reference: paymentForm.transaction_reference || null,
          idempotency_key: `pay-${Date.now()}-${Math.random()
            .toString(36)
            .slice(2, 8)}`,
          notes: paymentForm.notes || null,
        });
        setFeedback("Payment recorded.");
        setPaymentForm({
          invoice_id: "",
          student_id: "",
          amount: "",
          payment_method: "bank_transfer",
          transaction_reference: "",
          notes: "",
        });
      }

      setActiveModal(null);
      await loadOverview();
    } catch (err) {
      setError(
        err?.response?.data?.error ||
          err?.response?.data?.message ||
          "Action failed.",
      );
    } finally {
      setSubmittingModal(false);
    }
  };

  const { overall, breakdown, paymentsStats, visitorStats, pendingStudents } =
    overview;
  const latestVisitors = visitorStats.dailyCounts?.[0]?.visitor_count ?? 0;
  const peakHour = visitorStats.peakHours?.[0]?.hour_of_day;

  return (
    <AdminLayout subtitle="System Administration">
      <section className="bg-white rounded-xl border border-slate-200 p-6 shadow-2xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h2 className="font-['Poppins',sans-serif] text-xl sm:text-2xl font-bold text-slate-900">
            Admin Overview &amp; System Controls
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-slate-500">
            Occupancy, revenue, pending dues, visitor trends, and core actions
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveModal("warden")}
            className="rounded-lg bg-[#1F4E79] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#2E75B6] transition cursor-pointer"
          >
            Create Warden
          </button>
          <button
            type="button"
            onClick={() => setActiveModal("room")}
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:border-[#2E75B6] transition cursor-pointer"
          >
            Add Room
          </button>
          <button
            type="button"
            onClick={() => setActiveModal("fee")}
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:border-[#2E75B6] transition cursor-pointer"
          >
            Fee Structure
          </button>
          <button
            type="button"
            onClick={() => setActiveModal("invoices")}
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:border-[#2E75B6] transition cursor-pointer"
          >
            Generate Invoices
          </button>
          <button
            type="button"
            onClick={() => setActiveModal("payment")}
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:border-[#2E75B6] transition cursor-pointer"
          >
            Record Payment
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={exporting}
            className="rounded-lg bg-[#2E75B6] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1F4E79] disabled:opacity-60 transition cursor-pointer"
          >
            {exporting ? "Exporting..." : "Export CSV"}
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
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs sm:text-sm text-[#E74C3C] font-medium flex items-center justify-between gap-4"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={loadOverview}
            className="rounded-lg border border-red-300 bg-white px-3 py-1 text-xs font-semibold text-[#E74C3C] cursor-pointer shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs">
          <p className="text-xs font-medium text-slate-500">Bed Occupancy</p>
          <p className="mt-1.5 font-['Poppins',sans-serif] text-2xl font-bold text-[#1F4E79]">
            {loading
              ? "..."
              : `${overall.total_occupied ?? 0} / ${overall.total_capacity ?? 0}`}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {overall.occupancy_rate ?? "0%"} full ·{" "}
            {overall.total_available ?? 0} available
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs">
          <p className="text-xs font-medium text-slate-500">Total Revenue</p>
          <p className="mt-1.5 font-['Poppins',sans-serif] text-2xl font-bold text-[#27AE60]">
            {loading ? "..." : formatPKR(paymentsStats.total_revenue)}
          </p>
          <p className="mt-1 text-xs text-slate-500">Completed payments</p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs">
          <p className="text-xs font-medium text-slate-500">Pending Dues</p>
          <p className="mt-1.5 font-['Poppins',sans-serif] text-2xl font-bold text-[#E74C3C]">
            {loading ? "..." : formatPKR(paymentsStats.pending_dues)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Unpaid &amp; partial bills
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs">
          <p className="text-xs font-medium text-slate-500">Recent Visitors</p>
          <p className="mt-1.5 font-['Poppins',sans-serif] text-2xl font-bold text-[#1F4E79]">
            {loading ? "..." : latestVisitors}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {peakHour !== undefined && peakHour !== null
              ? `Peak hour: ${formatHour(peakHour)}`
              : "7-day visitor summary"}
          </p>
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-6 shadow-2xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
            <h3 className="font-['Poppins',sans-serif] text-base font-bold text-slate-800">
              Occupancy by Block
            </h3>
            <Link
              to="/admin/rooms"
              className="text-xs font-semibold text-[#2E75B6] hover:text-[#1F4E79]"
            >
              Room Inventory
            </Link>
          </div>

          {loading ? (
            <p className="mt-4 text-sm text-slate-500">Loading blocks...</p>
          ) : breakdown.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">
              No block breakdown records yet.
            </p>
          ) : (
            <div className="mt-4 space-y-4">
              {breakdown.map((blk) => {
                const occ = Number(blk.occupied_beds ?? 0);
                const cap = Number(blk.total_capacity ?? 0);
                const avail = Number(
                  blk.available_beds ?? Math.max(0, cap - occ),
                );
                const pct =
                  cap > 0 ? Math.min(100, Math.round((occ / cap) * 100)) : 0;

                return (
                  <div key={blk.block_name} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="text-slate-800">{blk.block_name}</span>
                      <span className="text-slate-600">
                        {occ} / {cap} ({avail} open · {pct}%)
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#2E75B6]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h3 className="font-['Poppins',sans-serif] text-base font-bold text-slate-800">
                Pending Student Approvals
              </h3>
              <p className="text-xs text-slate-500">
                Approve or reject pending student accounts
              </p>
            </div>
            <span className="rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
              {pendingStudents.length} Pending
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-6">Student</th>
                  <th className="py-3 px-4">Student ID</th>
                  <th className="py-3 px-4">Email</th>
                  <th className="py-3 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                {loading ? (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-slate-500">
                      Loading pending applications...
                    </td>
                  </tr>
                ) : pendingStudents.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-slate-500">
                      No pending student applications.
                    </td>
                  </tr>
                ) : (
                  pendingStudents.map((item) => {
                    const userId = item.id;
                    const name = item.Student?.full_name || item.email;
                    const idNo = item.Student?.student_id_no || "—";
                    const busy = actionBusyId === userId;

                    return (
                      <tr
                        key={userId}
                        className="hover:bg-slate-50/80 transition"
                      >
                        <td className="py-3 px-6 font-semibold text-slate-800">
                          {name}
                        </td>
                        <td className="py-3 px-4 text-slate-600">{idNo}</td>
                        <td className="py-3 px-4 text-slate-600">
                          {item.email}
                        </td>
                        <td className="py-3 px-6 text-right space-x-2 whitespace-nowrap">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleApprove(userId)}
                            className="rounded-lg bg-[#27AE60] px-3 py-1 text-xs font-semibold text-white disabled:opacity-60 cursor-pointer"
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleReject(userId)}
                            className="rounded-lg border border-red-200 bg-red-50 px-3 py-1 text-xs font-semibold text-[#E74C3C] disabled:opacity-60 cursor-pointer"
                          >
                            Reject
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-2xs">
          <h3 className="font-['Poppins',sans-serif] text-base font-bold text-slate-800 border-b border-slate-100 pb-3">
            Monthly Revenue Trend
          </h3>
          {loading ? (
            <p className="mt-4 text-sm text-slate-500">Loading trend...</p>
          ) : paymentsStats.monthly_trend.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">
              No monthly completed payment history yet.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-slate-100 text-xs sm:text-sm">
              {paymentsStats.monthly_trend.map((entry) => (
                <li
                  key={entry.month}
                  className="py-2.5 flex items-center justify-between"
                >
                  <span className="font-medium text-slate-700">
                    {entry.month}
                  </span>
                  <span className="font-bold text-[#27AE60]">
                    {formatPKR(entry.revenue)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-2xs">
          <h3 className="font-['Poppins',sans-serif] text-base font-bold text-slate-800 border-b border-slate-100 pb-3">
            Daily Visitor Counts (Last 7 Days)
          </h3>
          {loading ? (
            <p className="mt-4 text-sm text-slate-500">Loading visitors...</p>
          ) : visitorStats.dailyCounts.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">
              No visitor entries recorded yet.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-slate-100 text-xs sm:text-sm">
              {visitorStats.dailyCounts.map((day) => (
                <li
                  key={day.date}
                  className="py-2.5 flex items-center justify-between"
                >
                  <span className="font-medium text-slate-700">{day.date}</span>
                  <span className="font-bold text-[#1F4E79]">
                    {day.visitor_count} visitors
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {activeModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          onClick={() => setActiveModal(null)}
        >
          <div
            className="bg-white rounded-xl border border-slate-200 max-w-md w-full p-6 shadow-lg space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-['Poppins',sans-serif] text-base font-bold text-slate-900">
                {activeModal === "warden" && "Create Warden Account"}
                {activeModal === "room" && "Add New Room"}
                {activeModal === "fee" && "Create Fee Structure"}
                {activeModal === "invoices" && "Generate Monthly Invoices"}
                {activeModal === "payment" && "Record Invoice Payment"}
              </h3>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                Close
              </button>
            </div>

            <form
              onSubmit={handleModalSubmit}
              className="space-y-3 text-xs sm:text-sm"
            >
              {activeModal === "warden" && (
                <>
                  <input
                    required
                    placeholder="Full Name"
                    value={wardenForm.full_name}
                    onChange={(e) =>
                      setWardenForm({
                        ...wardenForm,
                        full_name: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  />
                  <input
                    required
                    placeholder="Employee ID No (e.g. EMP-2026-004)"
                    value={wardenForm.employee_id_no}
                    onChange={(e) =>
                      setWardenForm({
                        ...wardenForm,
                        employee_id_no: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  />
                  <input
                    required
                    type="email"
                    placeholder="Email Address"
                    value={wardenForm.email}
                    onChange={(e) =>
                      setWardenForm({ ...wardenForm, email: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  />
                  <input
                    required
                    type="password"
                    placeholder="Initial Password"
                    value={wardenForm.password}
                    onChange={(e) =>
                      setWardenForm({ ...wardenForm, password: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  />
                  <input
                    placeholder="Contact Phone"
                    value={wardenForm.contact}
                    onChange={(e) =>
                      setWardenForm({ ...wardenForm, contact: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  />
                </>
              )}

              {activeModal === "room" && (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Room Number
                    </label>
                    <input
                      required
                      placeholder="e.g. 101"
                      value={roomForm.room_number}
                      onChange={(e) =>
                        setRoomForm({
                          ...roomForm,
                          room_number: e.target.value,
                        })
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Block
                      </label>
                      <input
                        required
                        placeholder="e.g. A"
                        value={roomForm.block}
                        onChange={(e) =>
                          setRoomForm({ ...roomForm, block: e.target.value })
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Floor
                      </label>
                      <input
                        required
                        type="number"
                        min="0"
                        placeholder="e.g. 1"
                        value={roomForm.floor}
                        onChange={(e) =>
                          setRoomForm({ ...roomForm, floor: e.target.value })
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-2"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Room Type
                    </label>
                    <select
                      value={roomForm.room_type}
                      onChange={(e) => {
                        const nextType = e.target.value;
                        const autoCap = ROOM_TYPE_CAPACITY[nextType];
                        setRoomForm({
                          ...roomForm,
                          room_type: nextType,
                          capacity: autoCap
                            ? String(autoCap)
                            : roomForm.capacity || "4",
                        });
                      }}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 bg-white"
                    >
                      <option value="single">Single (1 Bed)</option>
                      <option value="double">Double (2 Beds)</option>
                      <option value="triple">Triple (3 Beds)</option>
                    </select>
                  </div>
                </>
              )}

              {activeModal === "fee" && (
                <>
                  <select
                    value={feeForm.room_type}
                    onChange={(e) =>
                      setFeeForm({ ...feeForm, room_type: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 bg-white"
                  >
                    <option value="single">Single</option>
                    <option value="double">Double</option>
                    <option value="triple">Triple</option>
                  </select>
                  <input
                    required
                    type="number"
                    min="1"
                    step="0.01"
                    placeholder="Monthly Fee (PKR)"
                    value={feeForm.monthly_fee}
                    onChange={(e) =>
                      setFeeForm({ ...feeForm, monthly_fee: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  />
                  <input
                    required
                    type="date"
                    value={feeForm.effective_from}
                    onChange={(e) =>
                      setFeeForm({ ...feeForm, effective_from: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  />
                  <input
                    type="date"
                    value={feeForm.effective_to}
                    onChange={(e) =>
                      setFeeForm({ ...feeForm, effective_to: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  />
                </>
              )}

              {activeModal === "invoices" && (
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-600">
                    Billing Month (Generates for the 1st of selected month)
                  </label>
                  <input
                    required
                    type="month"
                    value={invoiceForm.month_picker}
                    onChange={(e) =>
                      setInvoiceForm({ month_picker: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  />
                </div>
              )}

              {activeModal === "payment" && (
                <>
                  <input
                    required
                    type="number"
                    placeholder="Invoice ID"
                    value={paymentForm.invoice_id}
                    onChange={(e) =>
                      setPaymentForm({
                        ...paymentForm,
                        invoice_id: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  />
                  <input
                    required
                    type="number"
                    placeholder="Student ID"
                    value={paymentForm.student_id}
                    onChange={(e) =>
                      setPaymentForm({
                        ...paymentForm,
                        student_id: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  />
                  <input
                    required
                    type="number"
                    min="1"
                    step="0.01"
                    placeholder="Amount (PKR)"
                    value={paymentForm.amount}
                    onChange={(e) =>
                      setPaymentForm({ ...paymentForm, amount: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  />
                  <select
                    value={paymentForm.payment_method}
                    onChange={(e) =>
                      setPaymentForm({
                        ...paymentForm,
                        payment_method: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 bg-white"
                  >
                    <option value="bank_transfer">Bank Transfer</option>
                    <option value="cash">Cash</option>
                    <option value="online">Online</option>
                  </select>
                  <input
                    placeholder="Transaction Reference (optional)"
                    value={paymentForm.transaction_reference}
                    onChange={(e) =>
                      setPaymentForm({
                        ...paymentForm,
                        transaction_reference: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  />
                </>
              )}

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingModal}
                  className="rounded-lg bg-[#1F4E79] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2E75B6] disabled:opacity-60 cursor-pointer"
                >
                  {submittingModal ? "Saving..." : "Submit"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};

export default AdminDashboard;
