import axios from "axios";
import { getStoredToken } from "../utils/authStorage";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api/v1";

export const fetchStudentDashboardData = async (storedUser) => {
  const token = getStoredToken();
  const config = {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  };

  const [invoicesRes, paymentsRes] = await Promise.all([
    axios.get(`${API_BASE_URL}/invoices`, config),
    axios.get(`${API_BASE_URL}/payments`, config).catch(() => ({ data: [] })),
  ]);

  const invoices = Array.isArray(invoicesRes.data)
    ? invoicesRes.data
    : invoicesRes.data?.invoices || [];

  const payments = Array.isArray(paymentsRes.data)
    ? paymentsRes.data
    : paymentsRes.data?.payments || [];

  const studentRecord =
    invoices[0]?.student ||
    payments[0]?.student ||
    (storedUser
      ? {
          id: storedUser.id,
          email: storedUser.email,
          full_name: storedUser.full_name || storedUser.email,
          status: "active",
        }
      : null);

  return {
    student: studentRecord,
    invoices,
    payments,
  };
};