import { useCallback, useEffect, useMemo, useState } from "react";
import WardenLayout from "../../components/WardenLayout";
import {
  approveStudentApplication,
  checkoutStudentAccount,
  fetchPendingStudentsList,
  fetchStudentDetails,
  fetchStudentsDirectory,
  rejectStudentApplication,
  updateStudentRecord,
} from "../../services/adminService";

const formatRoomLabel = (student) => {
  const activeAlloc = student?.Allocations?.[0] || student?.allocation;
  const room = activeAlloc?.Room || activeAlloc?.room;
  if (!room) return "Unassigned";
  return (
    `${room.block || ""}${room.block ? "-" : ""}${room.room_number || ""}`.trim() ||
    "Assigned"
  );
};

const WardenStudents = () => {
  const [activeTab, setActiveTab] = useState("approvals"); // "approvals" | "directory"

  // Pending approvals state
  const [pendingStudents, setPendingStudents] = useState([]);
  const [loadingPending, setLoadingPending] = useState(true);
  const [pendingSearch, setPendingSearch] = useState("");
  const [pendingBusyId, setPendingBusyId] = useState(null);

  // Directory state
  const [students, setStudents] = useState([]);
  const [loadingDirectory, setLoadingDirectory] = useState(true);
  const [directorySearch, setDirectorySearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [directoryBusyId, setDirectoryBusyId] = useState(null);

  // Details & Edit modals
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [loadingDetails, setLoadingDetails] = useState(false);

  const [editingStudent, setEditingStudent] = useState(null);
  const [editForm, setEditForm] = useState({
    full_name: "",
    gender: "",
    contact: "",
    emergency_contact_name: "",
    emergency_contact_phone: "",
    status: "active",
  });
  const [savingEdit, setSavingEdit] = useState(false);

  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");

  const loadPending = useCallback(async () => {
    try {
      setLoadingPending(true);
      const list = await fetchPendingStudentsList();
      setPendingStudents(list);
    } catch (err) {
      setError(
        err?.response?.data?.error ||
          err?.response?.data?.message ||
          "Failed to load pending student registrations."
      );
    } finally {
      setLoadingPending(false);
    }
  }, []);

  const loadDirectory = useCallback(
    async (targetPage = page, query = directorySearch) => {
      try {
        setLoadingDirectory(true);
        const res = await fetchStudentsDirectory({
          page: targetPage,
          limit: 10,
          q: query,
        });
        setStudents(res.students);
        setTotalItems(res.totalItems);
        setTotalPages(Math.max(1, res.totalPages));
        setPage(res.currentPage);
      } catch (err) {
        setError(
          err?.response?.data?.error ||
            err?.response?.data?.message ||
            "Failed to load student directory."
        );
      } finally {
        setLoadingDirectory(false);
      }
    },
    [page, directorySearch]
  );

  useEffect(() => {
    loadPending();
  }, [loadPending]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadDirectory(page, directorySearch);
    }, 200);
    return () => clearTimeout(timer);
  }, [loadDirectory, page, directorySearch]);

  const filteredPending = useMemo(() => {
    const q = pendingSearch.trim().toLowerCase();
    if (!q) return pendingStudents;
    return pendingStudents.filter((item) => {
      const s = item?.Student || item?.student || {};
      return [
        item?.id,
        item?.email,
        s?.full_name,
        s?.student_id_no,
        s?.contact,
      ].some((val) => String(val ?? "").toLowerCase().includes(q));
    });
  }, [pendingStudents, pendingSearch]);

  const handleApprove = async (userId, name) => {
    try {
      setPendingBusyId(userId);
      setError("");
      setFeedback("");
      await approveStudentApplication(userId);
      setFeedback(`Approved ${name}. They can now log in and be assigned a room.`);
      await Promise.all([loadPending(), loadDirectory(1, directorySearch)]);
    } catch (err) {
      setError(
        err?.response?.data?.error ||
          err?.response?.data?.message ||
          "Failed to approve student."
      );
    } finally {
      setPendingBusyId(null);
    }
  };

  const handleReject = async (userId, name) => {
    try {
      setPendingBusyId(userId);
      setError("");
      setFeedback("");
      await rejectStudentApplication(userId);
      setFeedback(`Rejected and removed application for ${name}.`);
      await loadPending();
    } catch (err) {
      setError(
        err?.response?.data?.error ||
          err?.response?.data?.message ||
          "Failed to reject student."
      );
    } finally {
      setPendingBusyId(null);
    }
  };

  const handleOpenDetails = async (studentId) => {
    try {
      setLoadingDetails(true);
      setError("");
      const data = await fetchStudentDetails(studentId);
      setSelectedStudent(data);
    } catch (err) {
      setError(
        err?.response?.data?.error || "Failed to load student details."
      );
    } finally {
      setLoadingDetails(false);
    }
  };

  const handleOpenEdit = (student) => {
    setEditingStudent(student);
    setEditForm({
      full_name: student?.full_name || "",
      gender: student?.gender || "",
      contact: student?.contact || "",
      emergency_contact_name: student?.emergency_contact_name || "",
      emergency_contact_phone: student?.emergency_contact_phone || "",
      status: student?.status || "active",
    });
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingStudent?.id) return;
    try {
      setSavingEdit(true);
      setError("");
      setFeedback("");
      await updateStudentRecord(editingStudent.id, editForm);
      setFeedback(`Updated profile for ${editForm.full_name || "student"}.`);
      setEditingStudent(null);
      await loadDirectory(page, directorySearch);
    } catch (err) {
      setError(
        err?.response?.data?.error ||
          err?.response?.data?.message ||
          "Failed to update student."
      );
    } finally {
      setSavingEdit(false);
    }
  };

  const handleCheckout = async (student) => {
    try {
      setDirectoryBusyId(student.id);
      setError("");
      setFeedback("");
      await checkoutStudentAccount(student.id);
      setFeedback(`Checked out ${student.full_name} and vacated active room.`);
      await loadDirectory(page, directorySearch);
    } catch (err) {
      setError(
        err?.response?.data?.error ||
          err?.response?.data?.message ||
          "Failed to checkout student."
      );
    } finally {
      setDirectoryBusyId(null);
    }
  };

  const isLoading =
    activeTab === "approvals" ? loadingPending : loadingDirectory;

  return (
    <WardenLayout subtitle="Student Management">
      {/* Header */}
      <section className="bg-white rounded-xl border border-slate-200 p-4 sm:p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-['Poppins',sans-serif] text-lg sm:text-2xl font-bold text-slate-900">
            Manage Students
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-slate-500">
            Approve or reject pending registrations, search the directory, edit profiles, and check out students.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            loadPending();
            loadDirectory(page, directorySearch);
          }}
          disabled={isLoading}
          className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs sm:text-sm font-semibold text-slate-700 hover:border-[#2E75B6] hover:text-[#1F4E79] disabled:opacity-60 transition cursor-pointer self-start sm:self-auto"
        >
          {isLoading ? "Refreshing..." : "Refresh"}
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
          <span>{error}</span>
          <button
            type="button"
            onClick={() => {
              setError("");
              loadPending();
              loadDirectory(page, directorySearch);
            }}
            className="rounded-lg border border-red-300 bg-white px-3 py-1 text-xs font-semibold text-[#E74C3C] cursor-pointer shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {/* Tabs & Search */}
      <section className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="px-4 sm:px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab("approvals")}
              className={`rounded-lg px-3.5 py-2 text-xs sm:text-sm font-semibold transition cursor-pointer flex items-center gap-2 ${
                activeTab === "approvals"
                  ? "bg-[#1F4E79] text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              <span>Pending Approvals</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                  activeTab === "approvals"
                    ? "bg-white/20 text-white"
                    : "bg-amber-100 text-amber-800"
                }`}
              >
                {pendingStudents.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("directory")}
              className={`rounded-lg px-3.5 py-2 text-xs sm:text-sm font-semibold transition cursor-pointer flex items-center gap-2 ${
                activeTab === "directory"
                  ? "bg-[#1F4E79] text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              <span>Student Directory</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                  activeTab === "directory"
                    ? "bg-white/20 text-white"
                    : "bg-slate-200 text-slate-700"
                }`}
              >
                {totalItems}
              </span>
            </button>
          </div>

          <input
            type="text"
            value={activeTab === "approvals" ? pendingSearch : directorySearch}
            onChange={(e) => {
              const val = e.target.value;
              if (activeTab === "approvals") {
                setPendingSearch(val);
              } else {
                setPage(1);
                setDirectorySearch(val);
              }
            }}
            placeholder={
              activeTab === "approvals"
                ? "Search pending name, ID, email..."
                : "Search name, ID, or block (e.g. A)..."
            }
            className="w-full sm:w-72 rounded-lg border border-slate-300 px-3.5 py-2 text-xs sm:text-sm text-slate-800 placeholder:text-slate-400 focus:border-[#2E75B6] focus:outline-none focus:ring-2 focus:ring-[#2E75B6]/20"
          />
        </div>

        {activeTab === "approvals" ? (
          loadingPending ? (
            <p className="py-10 text-center text-xs sm:text-sm text-slate-500">
              Loading pending student applications...
            </p>
          ) : filteredPending.length === 0 ? (
            <p className="py-10 text-center text-xs sm:text-sm text-slate-500">
              No pending student applications.
            </p>
          ) : (
            <>
              <div className="sm:hidden divide-y divide-slate-100">
                {filteredPending.map((item) => {
                  const s = item?.Student || item?.student || {};
                  const name = s.full_name || item.email;
                  const busy = pendingBusyId === item.id;
                  return (
                    <div key={item.id} className="p-4 space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-800 truncate">
                            {name}
                          </p>
                          <p className="text-xs text-slate-500 truncate">
                            {item.email}
                          </p>
                        </div>
                        <span className="text-xs font-semibold text-[#1F4E79] shrink-0">
                          {s.student_id_no || "—"}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600">
                        Contact: {s.contact || "—"}
                      </p>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleApprove(item.id, name)}
                          className="flex-1 rounded-lg bg-[#27AE60] py-2 text-xs font-semibold text-white disabled:opacity-60 cursor-pointer"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleReject(item.id, name)}
                          className="flex-1 rounded-lg border border-red-200 bg-red-50 py-2 text-xs font-semibold text-[#E74C3C] disabled:opacity-60 cursor-pointer"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="hidden sm:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                      <th className="py-3 px-6">Student</th>
                      <th className="py-3 px-4">Student ID</th>
                      <th className="py-3 px-4">Email</th>
                      <th className="py-3 px-4">Contact</th>
                      <th className="py-3 px-6 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {filteredPending.map((item) => {
                      const s = item?.Student || item?.student || {};
                      const name = s.full_name || item.email;
                      const busy = pendingBusyId === item.id;
                      return (
                        <tr key={item.id} className="hover:bg-slate-50/80">
                          <td className="py-3 px-6 font-semibold text-slate-800">
                            {name}
                          </td>
                          <td className="py-3 px-4 text-slate-600">
                            {s.student_id_no || "—"}
                          </td>
                          <td className="py-3 px-4 text-slate-600">
                            {item.email}
                          </td>
                          <td className="py-3 px-4 text-slate-600">
                            {s.contact || "—"}
                          </td>
                          <td className="py-3 px-6 text-right space-x-2 whitespace-nowrap">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleApprove(item.id, name)}
                              className="rounded-lg bg-[#27AE60] px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-600 disabled:opacity-60 cursor-pointer"
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleReject(item.id, name)}
                              className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-[#E74C3C] hover:bg-red-100 disabled:opacity-60 cursor-pointer"
                            >
                              Reject
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )
        ) : loadingDirectory ? (
          <p className="py-10 text-center text-xs sm:text-sm text-slate-500">
            Loading student directory...
          </p>
        ) : students.length === 0 ? (
          <p className="py-10 text-center text-xs sm:text-sm text-slate-500">
            No students found.
          </p>
        ) : (
          <>
            <div className="sm:hidden divide-y divide-slate-100">
              {students.map((s) => {
                const busy = directoryBusyId === s.id;
                return (
                  <div key={s.id} className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-800 truncate">
                          {s.full_name}
                        </p>
                        <p className="text-xs text-slate-500 truncate">
                          {s.User?.email || "—"}
                        </p>
                      </div>
                      <span className="text-xs font-semibold text-[#1F4E79] shrink-0">
                        {formatRoomLabel(s)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs text-slate-600">
                      <span>ID: {s.student_id_no}</span>
                      <span className="uppercase font-semibold">{s.status}</span>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleOpenDetails(s.id)}
                        className="flex-1 rounded-lg border border-slate-300 py-1.5 text-xs font-semibold text-slate-700 cursor-pointer"
                      >
                        View
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOpenEdit(s)}
                        className="flex-1 rounded-lg border border-blue-200 bg-blue-50 py-1.5 text-xs font-semibold text-[#1F4E79] cursor-pointer"
                      >
                        Edit
                      </button>
                      {s.status !== "checked_out" && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleCheckout(s)}
                          className="flex-1 rounded-lg border border-red-200 bg-red-50 py-1.5 text-xs font-semibold text-[#E74C3C] disabled:opacity-60 cursor-pointer"
                        >
                          Checkout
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
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-6">Student</th>
                    <th className="py-3 px-4">Student ID</th>
                    <th className="py-3 px-4">Email</th>
                    <th className="py-3 px-4">Room</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {students.map((s) => {
                    const busy = directoryBusyId === s.id;
                    const isActive = s.status === "active";
                    return (
                      <tr key={s.id} className="hover:bg-slate-50/80">
                        <td className="py-3 px-6 font-semibold text-slate-800">
                          {s.full_name}
                        </td>
                        <td className="py-3 px-4 text-slate-600">
                          {s.student_id_no}
                        </td>
                        <td className="py-3 px-4 text-slate-600">
                          {s.User?.email || "—"}
                        </td>
                        <td className="py-3 px-4 text-slate-600">
                          {formatRoomLabel(s)}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-bold uppercase ${
                              isActive
                                ? "bg-emerald-50 text-[#27AE60] border-emerald-200"
                                : "bg-slate-100 text-slate-600 border-slate-200"
                            }`}
                          >
                            {s.status}
                          </span>
                        </td>
                        <td className="py-3 px-6 text-right space-x-2 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => handleOpenDetails(s.id)}
                            className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                          >
                            View
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(s)}
                            className="rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-semibold text-[#1F4E79] hover:bg-blue-100 cursor-pointer"
                          >
                            Edit
                          </button>
                          {s.status !== "checked_out" && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleCheckout(s)}
                              className="rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-semibold text-[#E74C3C] hover:bg-red-100 disabled:opacity-60 cursor-pointer"
                            >
                              {busy ? "Checking out..." : "Checkout"}
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {!directorySearch.trim() && totalPages > 1 && (
              <div className="px-4 sm:px-6 py-3.5 border-t border-slate-200 flex items-center justify-between text-xs sm:text-sm">
                <span className="text-slate-500">
                  Page {page} of {totalPages}
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 font-semibold text-slate-700 disabled:opacity-50 cursor-pointer"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 font-semibold text-slate-700 disabled:opacity-50 cursor-pointer"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </section>

      {/* Details Modal */}
      {(selectedStudent || loadingDetails) && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          onClick={() => setSelectedStudent(null)}
        >
          <div
            className="bg-white rounded-xl border border-slate-200 max-w-lg w-full max-h-[85vh] overflow-y-auto p-6 shadow-lg space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-['Poppins',sans-serif] text-base font-bold text-slate-900">
                Student Profile &amp; Allocations
              </h3>
              <button
                type="button"
                onClick={() => setSelectedStudent(null)}
                className="text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                Close
              </button>
            </div>

            {loadingDetails ? (
              <p className="text-sm text-slate-500">Loading details...</p>
            ) : (
              selectedStudent && (
                <div className="space-y-4 text-xs sm:text-sm">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <p className="text-slate-400 text-xs">Full Name</p>
                      <p className="font-semibold text-slate-800">
                        {selectedStudent.full_name}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-400 text-xs">Student ID</p>
                      <p className="font-semibold text-slate-800">
                        {selectedStudent.student_id_no}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-400 text-xs">Email</p>
                      <p className="text-slate-700">
                        {selectedStudent.User?.email || "—"}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-400 text-xs">Contact</p>
                      <p className="text-slate-700">
                        {selectedStudent.contact || "—"}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-400 text-xs">Emergency Contact</p>
                      <p className="text-slate-700">
                        {selectedStudent.emergency_contact_name || "—"} (
                        {selectedStudent.emergency_contact_phone || "—"})
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-400 text-xs">Status</p>
                      <p className="font-semibold uppercase text-slate-800">
                        {selectedStudent.status}
                      </p>
                    </div>
                  </div>

                  <div className="border-t border-slate-100 pt-3">
                    <h4 className="font-semibold text-slate-800 mb-2">
                      Allocation History
                    </h4>
                    {(selectedStudent.Allocations || []).length === 0 ? (
                      <p className="text-slate-500 text-xs">
                        No room allocations recorded yet.
                      </p>
                    ) : (
                      <ul className="divide-y divide-slate-100 text-xs">
                        {selectedStudent.Allocations.map((alloc) => (
                          <li
                            key={alloc.id}
                            className="py-2 flex items-center justify-between"
                          >
                            <span>
                              Block {alloc.Room?.block} · Room{" "}
                              {alloc.Room?.room_number}
                            </span>
                            <span className="font-semibold uppercase text-slate-600">
                              {alloc.status}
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

      {/* Edit Modal */}
      {editingStudent && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          onClick={() => setEditingStudent(null)}
        >
          <div
            className="bg-white rounded-xl border border-slate-200 max-w-md w-full p-6 shadow-lg space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-['Poppins',sans-serif] text-base font-bold text-slate-900">
                Edit Student Profile
              </h3>
              <button
                type="button"
                onClick={() => setEditingStudent(null)}
                className="text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                Close
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-3 text-xs sm:text-sm">
              <input
                required
                placeholder="Full Name"
                value={editForm.full_name}
                onChange={(e) =>
                  setEditForm({ ...editForm, full_name: e.target.value })
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={editForm.gender}
                  onChange={(e) =>
                    setEditForm({ ...editForm, gender: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 bg-white"
                >
                  <option value="">Gender</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                </select>
                <select
                  value={editForm.status}
                  onChange={(e) =>
                    setEditForm({ ...editForm, status: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 bg-white"
                >
                  <option value="pending">Pending</option>
                  <option value="active">Active</option>
                  <option value="checked_out">Checked Out</option>
                </select>
              </div>
              <input
                placeholder="Contact Phone"
                value={editForm.contact}
                onChange={(e) =>
                  setEditForm({ ...editForm, contact: e.target.value })
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
              <input
                placeholder="Emergency Contact Name"
                value={editForm.emergency_contact_name}
                onChange={(e) =>
                  setEditForm({
                    ...editForm,
                    emergency_contact_name: e.target.value,
                  })
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
              <input
                placeholder="Emergency Contact Phone"
                value={editForm.emergency_contact_phone}
                onChange={(e) =>
                  setEditForm({
                    ...editForm,
                    emergency_contact_phone: e.target.value,
                  })
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingStudent(null)}
                  className="rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="rounded-lg bg-[#1F4E79] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2E75B6] disabled:opacity-60 cursor-pointer"
                >
                  {savingEdit ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </WardenLayout>
  );
};

export default WardenStudents;