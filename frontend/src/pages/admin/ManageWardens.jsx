import { useCallback, useEffect, useMemo, useState } from "react";
import AdminLayout from "../../components/AdminLayout";
import {
  createWardenAccount,
  deleteWardenAccount,
  fetchWardensList,
} from "../../services/adminService";

const initialForm = {
  full_name: "",
  employee_id_no: "",
  email: "",
  password: "",
  contact: "",
};

const normalizeWarden = (item) => {
  const staff = item?.Staff || item?.staff || {};
  const userId = item?.id ?? item?.user_id ?? staff?.user_id ?? null;

  return {
    userId,
    full_name: item?.full_name || staff?.full_name || "—",
    employee_id_no: item?.employee_id_no || staff?.employee_id_no || "—",
    email: item?.email || item?.User?.email || "—",
    designation: item?.designation || staff?.designation || "Warden",
    contact: item?.contact || staff?.contact || "—",
    status:
      item?.status ||
      staff?.status ||
      (item?.is_active === false ? "inactive" : "active"),
  };
};

const ManageWardens = () => {
  const [form, setForm] = useState(initialForm);
  const [submitting, setSubmitting] = useState(false);

  const [wardens, setWardens] = useState([]);
  const [loadingWardens, setLoadingWardens] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  const [deletingId, setDeletingId] = useState(null);

  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");

  const loadWardens = useCallback(async () => {
    try {
      setLoadingWardens(true);
      const list = await fetchWardensList();
      setWardens(list.map(normalizeWarden));
    } catch (err) {
      setError(
        err?.response?.data?.error ||
          err?.response?.data?.message ||
          "Failed to load wardens list."
      );
    } finally {
      setLoadingWardens(false);
    }
  }, []);

  useEffect(() => {
    loadWardens();
  }, [loadWardens]);

  const filteredWardens = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return wardens;

    return wardens.filter((w) =>
      [w.userId, w.full_name, w.employee_id_no, w.email, w.designation, w.contact].some(
        (val) => String(val ?? "").toLowerCase().includes(q)
      )
    );
  }, [wardens, searchQuery]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      setError("");
      setFeedback("");

      const { data } = await createWardenAccount({
        full_name: form.full_name.trim(),
        employee_id_no: form.employee_id_no.trim(),
        email: form.email.trim(),
        password: form.password,
        designation: "Warden",
        contact: form.contact.trim() || null,
      });

      const createdId = data?.user?.id;
      setForm(initialForm);
      setFeedback(
        `Warden account created${createdId ? ` (User ID: ${createdId})` : ""}.`
      );
      await loadWardens();
    } catch (err) {
      setError(
        err?.response?.data?.error ||
          err?.response?.data?.message ||
          "Failed to create warden account."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (targetUserId) => {
    const id = String(targetUserId ?? "").trim();
    if (!id) return;

    try {
      setDeletingId(id);
      setError("");
      setFeedback("");

      await deleteWardenAccount(id);
      setFeedback(`Warden account (User ID: ${id}) deleted.`);
      await loadWardens();
    } catch (err) {
      setError(
        err?.response?.data?.error ||
          err?.response?.data?.message ||
          "Failed to delete warden account."
      );
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <AdminLayout subtitle="Warden Management">
      {/* Header Banner */}
      <section className="bg-white rounded-xl border border-slate-200 p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-['Poppins',sans-serif] text-xl sm:text-2xl font-bold text-slate-900">
            Manage Wardens
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-slate-500">
            Create warden accounts, review staff profiles, and remove wardens directly from the table.
          </p>
        </div>

        <button
          type="button"
          onClick={loadWardens}
          disabled={loadingWardens}
          className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs sm:text-sm font-semibold text-slate-700 hover:border-[#2E75B6] hover:text-[#1F4E79] disabled:opacity-60 transition cursor-pointer self-start sm:self-auto"
        >
          {loadingWardens ? "Refreshing..." : "Refresh List"}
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
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs sm:text-sm text-[#E74C3C] font-medium"
        >
          {error}
        </div>
      )}

      {/* Create Warden Form */}
      <section className="bg-white rounded-xl border border-slate-200 p-6 shadow-2xs">
        <h3 className="font-['Poppins',sans-serif] text-base font-bold text-slate-800 border-b border-slate-100 pb-3 mb-4">
          Create Warden Account
        </h3>

        <form onSubmit={handleCreate} className="space-y-4 text-xs sm:text-sm">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label
                htmlFor="warden-full-name"
                className="block text-xs font-semibold text-slate-600 mb-1"
              >
                Full Name *
              </label>
              <input
                id="warden-full-name"
                required
                placeholder="e.g. Ahmed Ali"
                value={form.full_name}
                onChange={(e) =>
                  setForm({ ...form, full_name: e.target.value })
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-[#2E75B6] focus:outline-none focus:ring-2 focus:ring-[#2E75B6]/20"
              />
            </div>

            <div>
              <label
                htmlFor="warden-emp-id"
                className="block text-xs font-semibold text-slate-600 mb-1"
              >
                Employee ID No *
              </label>
              <input
                id="warden-emp-id"
                required
                placeholder="e.g. EMP-2026-004"
                value={form.employee_id_no}
                onChange={(e) =>
                  setForm({ ...form, employee_id_no: e.target.value })
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-[#2E75B6] focus:outline-none focus:ring-2 focus:ring-[#2E75B6]/20"
              />
            </div>

            <div>
              <label
                htmlFor="warden-email"
                className="block text-xs font-semibold text-slate-600 mb-1"
              >
                Email Address *
              </label>
              <input
                id="warden-email"
                required
                type="email"
                placeholder="warden@iub.edu.pk"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-[#2E75B6] focus:outline-none focus:ring-2 focus:ring-[#2E75B6]/20"
              />
            </div>

            <div>
              <label
                htmlFor="warden-password"
                className="block text-xs font-semibold text-slate-600 mb-1"
              >
                Initial Password *
              </label>
              <input
                id="warden-password"
                required
                type="password"
                placeholder="Minimum 6 characters"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-[#2E75B6] focus:outline-none focus:ring-2 focus:ring-[#2E75B6]/20"
              />
            </div>

            <div>
              <label
                htmlFor="warden-contact"
                className="block text-xs font-semibold text-slate-600 mb-1"
              >
                Contact Phone
              </label>
              <input
                id="warden-contact"
                placeholder="e.g. 0300-1234567"
                value={form.contact}
                onChange={(e) => setForm({ ...form, contact: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-[#2E75B6] focus:outline-none focus:ring-2 focus:ring-[#2E75B6]/20"
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-[#1F4E79] px-5 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#2E75B6] disabled:opacity-60 transition cursor-pointer"
            >
              {submitting ? "Creating..." : "Create Warden"}
            </button>
          </div>
        </form>
      </section>

      {/* All Wardens Table */}
      <section className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h3 className="font-['Poppins',sans-serif] text-base font-bold text-slate-800">
              All Wardens
            </h3>
            <p className="text-xs text-slate-500">
              Showing {filteredWardens.length} of {wardens.length} registered wardens
            </p>
          </div>

          <input
            type="text"
            placeholder="Search name, ID, email, contact..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full sm:w-64 rounded-lg border border-slate-300 px-3.5 py-2 text-xs sm:text-sm text-slate-800 placeholder:text-slate-400 focus:border-[#2E75B6] focus:outline-none focus:ring-2 focus:ring-[#2E75B6]/20"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                <th className="py-3 px-6">User ID</th>
                <th className="py-3 px-4">Full Name</th>
                <th className="py-3 px-4">Employee ID</th>
                <th className="py-3 px-4">Email</th>
                <th className="py-3 px-4">Designation</th>
                <th className="py-3 px-4">Contact</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-6 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
              {loadingWardens ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-500">
                    Loading wardens...
                  </td>
                </tr>
              ) : filteredWardens.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-500">
                    No wardens found.
                  </td>
                </tr>
              ) : (
                filteredWardens.map((w, idx) => {
                  const rowKey = w.userId ?? `${w.email}-${idx}`;
                  const isDeleting = deletingId === String(w.userId);
                  const isActive = String(w.status).toLowerCase() === "active";

                  return (
                    <tr key={rowKey} className="hover:bg-slate-50/80">
                      <td className="py-3 px-6 font-semibold text-slate-800">
                        {w.userId ?? "—"}
                      </td>
                      <td className="py-3 px-4 text-slate-800 font-medium">
                        {w.full_name}
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        {w.employee_id_no}
                      </td>
                      <td className="py-3 px-4 text-slate-600">{w.email}</td>
                      <td className="py-3 px-4 text-slate-600">
                        {w.designation}
                      </td>
                      <td className="py-3 px-4 text-slate-600">{w.contact}</td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-bold uppercase ${
                            isActive
                              ? "bg-emerald-50 text-[#27AE60] border-emerald-200"
                              : "bg-slate-100 text-slate-600 border-slate-200"
                          }`}
                        >
                          {w.status}
                        </span>
                      </td>
                      <td className="py-3 px-6 text-right">
                        {w.userId != null && (
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() => handleDelete(w.userId)}
                            className="rounded-lg border border-red-200 bg-red-50 px-3 py-1 text-xs font-semibold text-[#E74C3C] hover:bg-red-100 disabled:opacity-60 cursor-pointer"
                          >
                            {isDeleting ? "Deleting..." : "Delete"}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </AdminLayout>
  );
};

export default ManageWardens;