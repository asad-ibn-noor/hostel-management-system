import axios from "axios";
import { getStoredToken } from "../utils/authStorage";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api/v1";

export const fetchMyInvoices = async (filters = {}) => {
  const token = getStoredToken();
  const params = {};

  if (filters.status && filters.status !== "ALL") {
    params.status = filters.status.toLowerCase();
  }
  if (filters.billing_month) {
    params.billing_month = filters.billing_month;
  }

  const response = await axios.get(`${API_BASE_URL}/invoices`, {
    params,
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });

  return Array.isArray(response.data)
    ? response.data
    : response.data?.invoices || response.data?.data || [];
};