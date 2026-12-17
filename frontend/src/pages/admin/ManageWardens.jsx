import { useState } from "react";
import AdminLayout from "../../components/AdminLayout";
import {
  createWardenAccount,
  deleteWardenAccount,
} from "../../services/adminService";

const initialForm = {
  full_name: "",
  employee_id_no: "",
  email: "",
  password: "",
  designation: "Warden",
  contact: "",
};

const ManageWardens = () => {
  const [form, setForm] = useState(initialForm);
  const [submitting, setSubmitting] = useState(false);

  const [deleteId, setDeleteId] = useState("");
  const [deletingId, setDeletingId] = useState(null);

  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");

  // Tracks wardens created during this session (since there is no GET /users/wardens endpoint yet)
  const [recentWardens, setRecentWardens] = useState([]);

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
        designation: form.designation.trim() || "Warden",
        contact: form.contact.trim() || null,
      });

      const created = {
        userId: data?.user?.id,
        email: data?.user?.email || form.email.trim(),
        employee_id_no: data?.staff?.employee_id_no || form.employee_id_no.trim(),
        full_name: data?.staff?.full_name || form.full_name.trim(),
        designation: data?.staff?.designation || form.designation.trim() || "Warden",
        contact: data?.staff?.contact || form.contact.trim() || "—",
      };

      setRecentWardens((prev) => [created, ...prev]);
      setForm(initialForm);
      setFeedback(
        `Warden account created${
          created.userId ? ` (User ID: ${created.userId})` : ""
        }.`
      );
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
    const id = String(targetUserId || "").trim();
    if (!id) {
      setError("Enter a valid warden User ID to delete.");
      return;
    }

    try {
      setDeletingId(id);
      setError("");
      setFeedback("");

      await deleteWardenAccount(id);
      setRecentWardens((prev) =>
        prev.filter((w) => String(w.userId) !== id)
      );
      if (String(deleteId).trim() === id) {
        setDeleteId("");
      }
      setFeedback(`Warden account (User ID: ${id}) deleted.`);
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

  const handleDeleteFormSubmit = (e) => {
    e.preventDefault();
    handleDelete(deleteId);
  };

  return (
    <AdminLayout subtitle="Warden Management">
      {/* Header Banner */}
      <section className="bg-white rounded-xl border border-slate-200 p-6 shadow-2xs">
        <h2 className="font-['Poppins',sans-serif] text-xl sm:text-2xl font-bold text-slate-900">
          Manage Wardens
        </h2>
        <p className="mt-1 text-xs sm:text-sm text-slate-500">
          Create new warden accounts with linked staff profiles or remove an existing warden by User ID.
        </p>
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

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Create Warden Form */}
        <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-6 shadow-2xs">
          <h3 className="font-['Poppins',sans-serif] text-base font-bold text-slate-800 border-b border-slate-100 pb-3 mb-4">
            Create Warden Account
          </h3>

          <form onSubmit={handleCreate} className="space-y-4 text-xs sm:text-sm">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                  onChange={(e) =>
                    setForm({ ...form, password: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-[#2E75B6] focus:outline-none focus:ring-2 focus:ring-[#2E75B6]/20"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="warden-designation"
                  className="block text-xs font-semibold text-slate-600 mb-1"
                >
                  Designation
                </label>
                <input
                  id="warden-designation"
                  placeholder="Warden"
                  value={form.designation}
                  onChange={(e) =>
                    setForm({ ...form, designation: e.target.value })
                  }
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
                  onChange={(e) =>
                    setForm({ ...form, contact: e.target.value })
                  }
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
        </div>

        {/* Remove Warden by User ID */}
        <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-6 shadow-2xs flex flex-col justify-between">
          <div>
            <h3 className="font-['Poppins',sans-serif] text-base font-bold text-slate-800 border-b border-slate-100 pb-3 mb-4">
              Remove Warden Account
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 mb-4">
              Deletes the warden login and its linked staff profile. Only accounts with the <span className="font-semibold text-slate-700">warden</span> role can be deleted here.
            </p>

            <form
              onSubmit={handleDeleteFormSubmit}
              className="space-y-3 text-xs sm:text-sm"
            >
              <div>
                <label
                  htmlFor="delete-warden-id"
                  className="block text-xs font-semibold text-slate-600 mb-1"
                >
                  Warden User ID
                </label>
                <input
                  id="delete-warden-id"
                  type="number"
                  min="1"
                  required
                  placeholder="e.g. 12"
                  value={deleteId}
                  onChange={(e) => setDeleteId(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-[#E74C3C] focus:outline-none focus:ring-2 focus:ring-red-200"
                />
              </div>

              <button
                type="submit"
                disabled={deletingId === String(deleteId).trim()}
                className="w-full rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-xs sm:text-sm font-semibold text-[#E74C3C] hover:bg-red-100 disabled:opacity-60 transition cursor-pointer"
              >
                {deletingId === String(deleteId).trim()
                  ? "Deleting..."
                  : "Delete Warden"}
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* Recently Created Wardens (This Session) */}
      <section className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 className="font-['Poppins',sans-serif] text-base font-bold text-slate-800">
              Created This Session
            </h3>
            <p className="text-xs text-slate-500">
              Wardens added since loading this page. Use the delete button to remove one by ID.
            </p>
          </div>
          <span className="text-xs text-slate-500">
            {recentWardens.length} recorded
          </span>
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
                <th className="py-3 px-6 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
              {recentWardens.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500">
                    No wardens created in this session yet.
                  </td>
                </tr>
              ) : (
                recentWardens.map((w) => (
                  <tr key={w.userId ?? w.email} className="hover:bg-slate-50/80">
                    <td className="py-3 px-6 font-semibold text-slate-800">
                      {w.userId ?? "—"}
                    </td>
                    <td className="py-3 px-4 text-slate-800">{w.full_name}</td>
                    <td className="py-3 px-4 text-slate-600">
                      {w.employee_id_no}
                    </td>
                    <td className="py-3 px-4 text-slate-600">{w.email}</td>
                    <td className="py-3 px-4 text-slate-600">{w.designation}</td>
                    <td className="py-3 px-4 text-slate-600">{w.contact}</td>
                    <td className="py-3 px-6 text-right">
                      {w.userId && (
                        <button
                          type="button"
                          disabled={deletingId === String(w.userId)}
                          onClick={() => handleDelete(w.userId)}
                          className="rounded-lg border border-red-200 bg-red-50 px-3 py-1 text-xs font-semibold text-[#E74C3C] hover:bg-red-100 disabled:opacity-60 cursor-pointer"
                        >
                          {deletingId === String(w.userId)
                            ? "Deleting..."
                            : "Delete"}
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </AdminLayout>
  );
};

export default ManageWardens;