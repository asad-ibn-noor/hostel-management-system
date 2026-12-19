import { useCallback, useEffect, useMemo, useState } from "react";
import WardenLayout from "../../components/WardenLayout";
import api from "../../services/api";
import { fetchStudentsList } from "../../services/adminService";

const ID_PROOF_TYPES = [
  "CNIC",
  "Passport",
  "Student Card",
  "Driver License",
  "Other",
];

const formatDateTime = (value) => {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-PK", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const formatDuration = (checkIn, checkOut) => {
  if (!checkIn) return "—";
  const start = new Date(checkIn).getTime();
  const end = checkOut ? new Date(checkOut).getTime() : Date.now();
  if (Number.isNaN(start) || Number.isNaN(end) || end < start) return "—";
  const mins = Math.floor((end - start) / 60000);
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  return `${hrs}h ${rem}m`;
};

const WardenVisitors = () => {
  const [students, setStudents] = useState([]);
  const [activeVisitors, setActiveVisitors] = useState([]);
  const [historyRows, setHistoryRows] = useState([]);
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalItems: 0,
  });

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [checkingOutId, setCheckingOutId] = useState(null);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");

  // Check-in form state
  const [visitorName, setVisitorName] = useState("");
  const [idProofType, setIdProofType] = useState("CNIC");
  const [idProofNo, setIdProofNo] = useState("");
  const [visitingStudentId, setVisitingStudentId] = useState("");
  const [purpose, setPurpose] = useState("");

  // History filters
  const [statusFilter, setStatusFilter] = useState("");
  const [studentFilter, setStudentFilter] = useState("");
  const [visitorSearch, setVisitorSearch] = useState("");
  const [idProofSearch, setIdProofSearch] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [page, setPage] = useState(1);
  const limit = 10;

  const loadStudents = useCallback(async () => {
    try {
      const stuRes = await fetchStudentsList({ page: 1, limit: 300 });
      setStudents(Array.isArray(stuRes?.students) ? stuRes.students : []);
    } catch {
      setStudents([]);
    }
  }, []);

  const loadVisitors = useCallback(
    async (targetPage = page) => {
      try {
        setLoading(true);
        setError("");

        const params = {
          page: targetPage,
          limit,
        };
        if (statusFilter) params.status = statusFilter;
        if (studentFilter) params.student_id = studentFilter;
        if (visitorSearch.trim()) params.visitor_name = visitorSearch.trim();
        if (idProofSearch.trim()) params.id_proof_no = idProofSearch.trim();
        if (startDate) params.startDate = startDate;
        if (endDate) params.endDate = endDate;

        const [activeRes, historyRes] = await Promise.all([
          api.get("/visitors/active"),
          api.get("/visitors", { params }),
        ]);

        setActiveVisitors(Array.isArray(activeRes.data) ? activeRes.data : []);
        const hist = historyRes.data || {};
        setHistoryRows(Array.isArray(hist.visitors) ? hist.visitors : []);
        setPagination({
          currentPage: Number(hist.currentPage || targetPage),
          totalPages: Math.max(1, Number(hist.totalPages || 1)),
          totalItems: Number(hist.totalItems || 0),
        });
      } catch (err) {
        setError(
          err?.response?.data?.error ||
            err?.response?.data?.message ||
            "Failed to load visitor logs."
        );
      } finally {
        setLoading(false);
      }
    },
    [
      page,
      limit,
      statusFilter,
      studentFilter,
      visitorSearch,
      idProofSearch,
      startDate,
      endDate,
    ]
  );

  useEffect(() => {
    loadStudents();
  }, [loadStudents]);

  useEffect(() => {
    loadVisitors(page);
  }, [loadVisitors, page]);

  const studentLookup = useMemo(() => {
    const map = new Map();
    for (const s of students) map.set(Number(s.id), s);
    return map;
  }, [students]);

  const handleCheckIn = async (e) => {
    e.preventDefault();
    if (
      !visitorName.trim() ||
      !idProofNo.trim() ||
      !visitingStudentId ||
      !purpose.trim()
    ) {
      setError("Please fill out all required visitor fields.");
      return;
    }

    try {
      setSubmitting(true);
      setError("");
      setFeedback("");

      await api.post("/visitors", {
        visitor_name: visitorName.trim(),
        id_proof_type: idProofType,
        id_proof_no: idProofNo.trim(),
        visiting_student_id: Number(visitingStudentId),
        purpose: purpose.trim(),
      });

      setFeedback(`Check-in recorded for ${visitorName.trim()}.`);
      setVisitorName("");
      setIdProofNo("");
      setVisitingStudentId("");
      setPurpose("");
      setPage(1);
      await loadVisitors(1);
    } catch (err) {
      setError(
        err?.response?.data?.error ||
          err?.response?.data?.message ||
          "Failed to log visitor check-in."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleCheckOut = async (visitor) => {
    try {
      setCheckingOutId(visitor.id);
      setError("");
      setFeedback("");

      await api.put(`/visitors/${visitor.id}/checkout`);
      setFeedback(`Checked out ${visitor.visitor_name}.`);
      await loadVisitors(page);
    } catch (err) {
      setError(
        err?.response?.data?.error ||
          err?.response?.data?.message ||
          "Failed to check out visitor."
      );
    } finally {
      setCheckingOutId(null);
    }
  };

  const handleResetFilters = () => {
    setStatusFilter("");
    setStudentFilter("");
    setVisitorSearch("");
    setIdProofSearch("");
    setStartDate("");
    setEndDate("");
    setPage(1);
  };

  const checkedOutOnPage = useMemo(
    () => historyRows.filter((v) => Boolean(v.check_out)).length,
    [historyRows]
  );

  return (
    <WardenLayout subtitle="Visitor Logs">
      {/* Header */}
      <section className="bg-white rounded-xl border border-slate-200 p-4 sm:p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-['Poppins',sans-serif] text-lg sm:text-2xl font-bold text-slate-900">
            Visitor Gate Logs
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-slate-500">
            Log visitor check-ins, check out active guests, and filter historical entries.
          </p>
        </div>

        <button
          type="button"
          onClick={() => loadVisitors(page)}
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

      {/* Summary Cards */}
      <section className="grid grid-cols-3 gap-3 sm:gap-5">
        <div className="bg-white rounded-xl border border-slate-200 p-3.5 sm:p-5 shadow-2xs min-w-0">
          <p className="text-[11px] sm:text-xs font-medium text-slate-500 truncate">
            Currently Inside
          </p>
          <p className="mt-1 font-['Poppins',sans-serif] text-base sm:text-2xl font-bold text-[#27AE60] truncate">
            {loading ? "..." : activeVisitors.length}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-3.5 sm:p-5 shadow-2xs min-w-0">
          <p className="text-[11px] sm:text-xs font-medium text-slate-500 truncate">
            Total Logged
          </p>
          <p className="mt-1 font-['Poppins',sans-serif] text-base sm:text-2xl font-bold text-[#1F4E79] truncate">
            {loading ? "..." : pagination.totalItems}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-3.5 sm:p-5 shadow-2xs min-w-0">
          <p className="text-[11px] sm:text-xs font-medium text-slate-500 truncate">
            Checked Out (Page)
          </p>
          <p className="mt-1 font-['Poppins',sans-serif] text-base sm:text-2xl font-bold text-slate-700 truncate">
            {loading ? "..." : checkedOutOnPage}
          </p>
        </div>
      </section>

      {/* Check-In Form */}
      <section className="bg-white rounded-xl border border-slate-200 p-4 sm:p-6 shadow-2xs space-y-4">
        <div className="border-b border-slate-100 pb-3">
          <h3 className="font-['Poppins',sans-serif] text-base font-bold text-slate-900">
            Log Visitor Check-In
          </h3>
          <p className="text-xs text-slate-500">
            Requires an authenticated staff profile on the backend.
          </p>
        </div>

        <form onSubmit={handleCheckIn} className="space-y-3 text-xs sm:text-sm">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Visitor Name
              </label>
              <input
                required
                type="text"
                value={visitorName}
                onChange={(e) => setVisitorName(e.target.value)}
                placeholder="Full name"
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                ID Proof Type
              </label>
              <select
                value={idProofType}
                onChange={(e) => setIdProofType(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 bg-white"
              >
                {ID_PROOF_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                ID Proof Number
              </label>
              <input
                required
                type="text"
                value={idProofNo}
                onChange={(e) => setIdProofNo(e.target.value)}
                placeholder="e.g. 31202-1234567-1"
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Visiting Student
              </label>
              <select
                required
                value={visitingStudentId}
                onChange={(e) => setVisitingStudentId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 bg-white"
              >
                <option value="">Select student...</option>
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.full_name} ({s.student_id_no})
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Purpose of Visit
              </label>
              <input
                required
                type="text"
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
                placeholder="Parent visit, documents, fee query..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-[#1F4E79] px-5 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#2E75B6] disabled:opacity-50 transition cursor-pointer"
            >
              {submitting ? "Logging..." : "Check In Visitor"}
            </button>
          </div>
        </form>
      </section>

      {/* Active Visitors Inside */}
      <section className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="p-4 sm:px-6 border-b border-slate-200 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <h3 className="font-['Poppins',sans-serif] text-base font-bold text-slate-900">
              Active Visitors Inside
            </h3>
            <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-xs font-semibold text-[#27AE60]">
              {activeVisitors.length} active
            </span>
          </div>
        </div>

        {activeVisitors.length === 0 ? (
          <p className="py-8 text-center text-xs sm:text-sm text-slate-500">
            No visitors are currently inside the hostel.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-6">Visitor</th>
                  <th className="py-3 px-4">ID Proof</th>
                  <th className="py-3 px-4">Visiting Student</th>
                  <th className="py-3 px-4">Purpose</th>
                  <th className="py-3 px-4">Check-In</th>
                  <th className="py-3 px-4">Duration</th>
                  <th className="py-3 px-6 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {activeVisitors.map((v) => {
                  const stu =
                    v.visitingStudent ||
                    studentLookup.get(Number(v.visiting_student_id)) ||
                    {};
                  const busy = checkingOutId === v.id;
                  return (
                    <tr key={v.id} className="hover:bg-slate-50/80">
                      <td className="py-3 px-6 font-semibold text-slate-900">
                        {v.visitor_name}
                      </td>
                      <td className="py-3 px-4 text-slate-600 text-xs">
                        {v.id_proof_type}: {v.id_proof_no}
                      </td>
                      <td className="py-3 px-4 text-slate-700">
                        {stu.full_name || `Student #${v.visiting_student_id}`}
                        {stu.student_id_no ? (
                          <span className="ml-1 text-xs text-slate-400">
                            ({stu.student_id_no})
                          </span>
                        ) : null}
                      </td>
                      <td className="py-3 px-4 text-slate-600 max-w-xs truncate">
                        {v.purpose}
                      </td>
                      <td className="py-3 px-4 text-slate-600 text-xs whitespace-nowrap">
                        {formatDateTime(v.check_in)}
                      </td>
                      <td className="py-3 px-4 text-xs font-semibold text-[#27AE60] whitespace-nowrap">
                        {formatDuration(v.check_in, null)}
                      </td>
                      <td className="py-3 px-6 text-right whitespace-nowrap">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleCheckOut(v)}
                          className="rounded-lg bg-[#E74C3C] px-3 py-1 text-xs font-semibold text-white hover:bg-red-600 disabled:opacity-50 cursor-pointer"
                        >
                          {busy ? "Checking out..." : "Check Out"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Visitor History */}
      <section className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="p-4 sm:px-6 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-['Poppins',sans-serif] text-base font-bold text-slate-900">
            Visitor History
          </h3>
          <button
            type="button"
            onClick={handleResetFilters}
            className="text-xs font-semibold text-[#2E75B6] hover:underline cursor-pointer"
          >
            Reset filters
          </button>
        </div>

        <div className="p-4 sm:px-6 border-b border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 text-xs sm:text-sm">
          <input
            type="text"
            placeholder="Visitor name..."
            value={visitorSearch}
            onChange={(e) => {
              setVisitorSearch(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 px-3 py-2"
          />

          <input
            type="text"
            placeholder="ID proof #..."
            value={idProofSearch}
            onChange={(e) => {
              setIdProofSearch(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 px-3 py-2"
          />

          <select
            value={studentFilter}
            onChange={(e) => {
              setStudentFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 px-3 py-2 bg-white"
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
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 px-3 py-2 bg-white"
          >
            <option value="">All Statuses</option>
            <option value="active">Active (Inside)</option>
            <option value="checked_out">Checked Out</option>
          </select>

          <input
            type="date"
            value={startDate}
            onChange={(e) => {
              setStartDate(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 px-3 py-2 bg-white"
          />

          <input
            type="date"
            value={endDate}
            onChange={(e) => {
              setEndDate(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 px-3 py-2 bg-white"
          />
        </div>

        {loading ? (
          <p className="py-10 text-center text-xs sm:text-sm text-slate-500">
            Loading visitor history...
          </p>
        ) : historyRows.length === 0 ? (
          <p className="py-10 text-center text-xs sm:text-sm text-slate-500">
            No visitor records match the selected filters.
          </p>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-6">Visitor</th>
                    <th className="py-3 px-4">ID Proof</th>
                    <th className="py-3 px-4">Student</th>
                    <th className="py-3 px-4">Check-In</th>
                    <th className="py-3 px-4">Check-Out</th>
                    <th className="py-3 px-4">Staff</th>
                    <th className="py-3 px-6 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {historyRows.map((v) => {
                    const stu =
                      v.visitingStudent ||
                      studentLookup.get(Number(v.visiting_student_id)) ||
                      {};
                    const isInside = !v.check_out;
                    return (
                      <tr key={v.id} className="hover:bg-slate-50/80">
                        <td className="py-3 px-6">
                          <p className="font-semibold text-slate-900">
                            {v.visitor_name}
                          </p>
                          <p className="text-xs text-slate-500 truncate max-w-xs">
                            {v.purpose}
                          </p>
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600">
                          {v.id_proof_type}: {v.id_proof_no}
                        </td>
                        <td className="py-3 px-4 text-slate-700">
                          {stu.full_name || `Student #${v.visiting_student_id}`}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                          {formatDateTime(v.check_in)}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                          {formatDateTime(v.check_out)}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-500">
                          <div>In: {v.loggedByStaff?.full_name || "—"}</div>
                          {v.checkoutByStaff?.full_name ? (
                            <div>Out: {v.checkoutByStaff.full_name}</div>
                          ) : null}
                        </td>
                        <td className="py-3 px-6 text-right whitespace-nowrap">
                          {isInside ? (
                            <span className="inline-flex rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-bold uppercase text-[#27AE60]">
                              Inside
                            </span>
                          ) : (
                            <span className="inline-flex rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 text-[11px] font-bold uppercase text-slate-600">
                              Out · {formatDuration(v.check_in, v.check_out)}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="px-4 sm:px-6 py-3 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
              <span>
                Page {pagination.currentPage} of {pagination.totalPages} (
                {pagination.totalItems} total)
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={pagination.currentPage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="rounded-lg border border-slate-300 px-3 py-1 font-semibold disabled:opacity-40 cursor-pointer"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={pagination.currentPage >= pagination.totalPages}
                  onClick={() =>
                    setPage((p) => Math.min(pagination.totalPages, p + 1))
                  }
                  className="rounded-lg border border-slate-300 px-3 py-1 font-semibold disabled:opacity-40 cursor-pointer"
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </section>
    </WardenLayout>
  );
};

export default WardenVisitors;