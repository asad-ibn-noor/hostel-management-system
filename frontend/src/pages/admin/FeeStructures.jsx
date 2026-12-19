import { useCallback, useEffect, useMemo, useState } from "react";
import AdminLayout from "../../components/AdminLayout";
import {
  createFeeStructureItem,
  deleteFeeStructureItem,
  fetchAllRooms,
  fetchFeeStructuresList,
} from "../../services/adminService";

const ROOM_TYPES = [
  { value: "single", label: "Single (1 Bed)" },
  { value: "double", label: "Double (2 Beds)" },
  { value: "triple", label: "Triple (3 Beds)" },
];

const formatPKR = (value) => {
  const num = Number(value ?? 0);
  if (Number.isNaN(num)) return "PKR 0";
  return `PKR ${num.toLocaleString("en-PK", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
};

const formatDate = (value) => {
  if (!value) return "Open-ended";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value).slice(0, 10);
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

const getEffectiveBadge = (item) => {
  const today = new Date().toISOString().slice(0, 10);
  const from = String(item.effective_from || "").slice(0, 10);
  const to = item.effective_to ? String(item.effective_to).slice(0, 10) : null;

  if (from && today < from) {
    return {
      label: "Scheduled",
      className: "bg-sky-50 text-[#2E75B6] border-sky-200",
    };
  }
  if (to && today > to) {
    return {
      label: "Expired",
      className: "bg-slate-100 text-slate-600 border-slate-200",
    };
  }
  return {
    label: "Active",
    className: "bg-emerald-50 text-[#27AE60] border-emerald-200",
  };
};

const emptyForm = () => ({
  room_type: "double",
  monthly_fee: "",
  effective_from: new Date().toISOString().slice(0, 10),
  effective_to: "",
});

const FeeStructures = () => {
  const [structures, setStructures] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");

  // Filters
  const [typeFilter, setTypeFilter] = useState("all");
  const [search, setSearch] = useState("");

  // Create modal
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const [feeData, roomData] = await Promise.all([
        fetchFeeStructuresList(),
        fetchAllRooms().catch(() => []),
      ]);
      setStructures(Array.isArray(feeData) ? feeData : []);
      setRooms(Array.isArray(roomData) ? roomData : []);
    } catch (err) {
      setError(
        err?.response?.data?.error ||
          err?.response?.data?.message ||
          "Failed to load fee structures.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const roomCountsByType = useMemo(() => {
    return rooms.reduce((acc, room) => {
      const key = room.room_type || "other";
      acc[key] = (acc[key] || 0) + 1;
      return acc;
    }, {});
  }, [rooms]);

  const filteredStructures = useMemo(() => {
    const q = search.trim().toLowerCase();
    return structures
      .filter((item) => {
        if (typeFilter !== "all" && item.room_type !== typeFilter) return false;
        if (!q) return true;
        return [
          item.room_type,
          item.monthly_fee,
          item.effective_from,
          item.effective_to,
        ].some((v) =>
          String(v ?? "")
            .toLowerCase()
            .includes(q),
        );
      })
      .sort((a, b) => {
        const dateDiff = String(b.effective_from || "").localeCompare(
          String(a.effective_from || ""),
        );
        return dateDiff !== 0
          ? dateDiff
          : Number(b.id ?? 0) - Number(a.id ?? 0);
      });
  }, [structures, typeFilter, search]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      setError("");
      setFeedback("");

      const monthlyFee = Number(form.monthly_fee);
      if (Number.isNaN(monthlyFee) || monthlyFee <= 0) {
        setError("Monthly fee must be greater than 0.");
        return;
      }

      if (form.effective_to && form.effective_to < form.effective_from) {
        setError(
          "Effective To date cannot be earlier than Effective From date.",
        );
        return;
      }

      await createFeeStructureItem({
        room_type: form.room_type,
        monthly_fee: monthlyFee,
        effective_from: form.effective_from,
        effective_to: form.effective_to || null,
      });

      setFeedback(`Created ${form.room_type} fee structure.`);
      setModalOpen(false);
      setForm(emptyForm());
      await loadData();
    } catch (err) {
      setError(
        err?.response?.data?.error ||
          err?.response?.data?.message ||
          "Failed to create fee structure.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (item) => {
    try {
      setBusyId(item.id);
      setError("");
      setFeedback("");
      await deleteFeeStructureItem(item.id);
      setFeedback(`Deleted ${item.room_type} fee structure.`);
      await loadData();
    } catch (err) {
      setError(
        err?.response?.data?.error ||
          err?.response?.data?.message ||
          "Failed to delete fee structure.",
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <AdminLayout subtitle="Fee Structures">
      {/* Header */}
      <section className="bg-white rounded-xl border border-slate-200 p-4 sm:p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-['Poppins',sans-serif] text-lg sm:text-2xl font-bold text-slate-900">
            Fee Structures
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-slate-500">
            Configure monthly hostel rates by room type and effective date
            windows.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={loadData}
            disabled={loading}
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-700 hover:border-[#2E75B6] disabled:opacity-60 transition cursor-pointer"
          >
            Refresh
          </button>
          <button
            type="button"
            onClick={() => {
              setForm(emptyForm());
              setModalOpen(true);
            }}
            className="rounded-lg bg-[#1F4E79] px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#2E75B6] transition cursor-pointer"
          >
            Add Fee Structure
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
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs sm:text-sm text-[#E74C3C] font-medium flex items-center justify-between gap-3"
        >
          <span className="min-w-0">{error}</span>
          <button
            type="button"
            onClick={loadData}
            className="rounded-lg border border-red-300 bg-white px-3 py-1 text-xs font-semibold text-[#E74C3C] cursor-pointer shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {/* Room Type Inventory Summary */}
      <section className="grid grid-cols-3 gap-3 sm:gap-5">
        {ROOM_TYPES.map((rt) => (
          <div
            key={rt.value}
            className="bg-white rounded-xl border border-slate-200 p-3.5 sm:p-5 shadow-2xs min-w-0"
          >
            <p className="text-[11px] sm:text-xs font-medium text-slate-500 capitalize truncate">
              {rt.value} Rooms
            </p>
            <p className="mt-1 font-['Poppins',sans-serif] text-lg sm:text-2xl font-bold text-[#1F4E79]">
              {loading ? "..." : (roomCountsByType[rt.value] ?? 0)}
            </p>
            <p className="mt-1 text-[11px] sm:text-xs text-slate-500 truncate">
              {rt.label}
            </p>
          </div>
        ))}
      </section>

      {/* Filters & Table/Cards */}
      <section className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="p-4 sm:px-6 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {["all", "single", "double", "triple"].map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setTypeFilter(type)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition cursor-pointer ${
                  typeFilter === type
                    ? "bg-[#1F4E79] text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {type === "all" ? "All Types" : type}
              </button>
            ))}
          </div>

          <input
            type="text"
            placeholder="Search fee or date..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full sm:w-64 rounded-lg border border-slate-300 px-3.5 py-2 text-xs sm:text-sm"
          />
        </div>

        {loading ? (
          <p className="py-10 text-center text-xs sm:text-sm text-slate-500">
            Loading fee structures...
          </p>
        ) : filteredStructures.length === 0 ? (
          <p className="py-10 text-center text-xs sm:text-sm text-slate-500">
            No fee structures match the current filter.
          </p>
        ) : (
          <>
            {/* Mobile Cards */}
            <div className="sm:hidden divide-y divide-slate-100">
              {filteredStructures.map((item) => {
                const badge = getEffectiveBadge(item);
                const busy = busyId === item.id;
                return (
                  <div key={item.id} className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-slate-900 capitalize">
                          {item.room_type} Room
                        </p>
                        <p className="text-sm font-semibold text-[#27AE60]">
                          {formatPKR(item.monthly_fee)} / month
                        </p>
                      </div>
                      <span
                        className={`rounded-md border px-2 py-0.5 text-[11px] font-bold uppercase ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                    </div>

                    <p className="text-xs text-slate-500">
                      Effective: {formatDate(item.effective_from)} →{" "}
                      {formatDate(item.effective_to)}
                    </p>

                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleDelete(item)}
                      className="w-full rounded-lg border border-red-200 bg-red-50 py-1.5 text-xs font-semibold text-[#E74C3C] disabled:opacity-50 cursor-pointer"
                    >
                      {busy ? "Deleting..." : "Delete"}
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-6">Room Type</th>
                    <th className="py-3 px-4">Monthly Fee</th>
                    <th className="py-3 px-4">Effective From</th>
                    <th className="py-3 px-4">Effective To</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredStructures.map((item) => {
                    const badge = getEffectiveBadge(item);
                    const busy = busyId === item.id;
                    return (
                      <tr key={item.id} className="hover:bg-slate-50/80">
                        <td className="py-3 px-6 font-semibold text-slate-900 capitalize">
                          {item.room_type}
                        </td>
                        <td className="py-3 px-4 font-semibold text-[#27AE60]">
                          {formatPKR(item.monthly_fee)}
                        </td>
                        <td className="py-3 px-4 text-slate-600">
                          {formatDate(item.effective_from)}
                        </td>
                        <td className="py-3 px-4 text-slate-600">
                          {formatDate(item.effective_to)}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-bold uppercase ${badge.className}`}
                          >
                            {badge.label}
                          </span>
                        </td>
                        <td className="py-3 px-6 text-right whitespace-nowrap">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleDelete(item)}
                            className="rounded-lg border border-red-200 bg-red-50 px-3 py-1 text-xs font-semibold text-[#E74C3C] hover:bg-red-100 disabled:opacity-50 cursor-pointer"
                          >
                            {busy ? "Deleting..." : "Delete"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      {/* Add Fee Structure Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="bg-white rounded-xl border border-slate-200 max-w-md w-full max-h-[90vh] overflow-y-auto p-6 shadow-lg space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-['Poppins',sans-serif] text-base font-bold text-slate-900">
                Add Fee Structure
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-xs font-semibold text-slate-500 cursor-pointer"
              >
                Close
              </button>
            </div>

            <form
              onSubmit={handleCreate}
              className="space-y-3 text-xs sm:text-sm"
            >
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Room Type
                </label>
                <select
                  value={form.room_type}
                  onChange={(e) =>
                    setForm({ ...form, room_type: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 bg-white"
                >
                  {ROOM_TYPES.map((rt) => (
                    <option key={rt.value} value={rt.value}>
                      {rt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Monthly Fee (PKR)
                </label>
                <input
                  required
                  type="number"
                  min="1"
                  step="0.01"
                  placeholder="e.g. 8500"
                  value={form.monthly_fee}
                  onChange={(e) =>
                    setForm({ ...form, monthly_fee: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Effective From
                  </label>
                  <input
                    required
                    type="date"
                    value={form.effective_from}
                    onChange={(e) =>
                      setForm({ ...form, effective_from: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Effective To (optional)
                  </label>
                  <input
                    type="date"
                    value={form.effective_to}
                    onChange={(e) =>
                      setForm({ ...form, effective_to: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-lg bg-[#1F4E79] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2E75B6] disabled:opacity-60 cursor-pointer"
                >
                  {submitting ? "Saving..." : "Save Fee Structure"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};

export default FeeStructures;
