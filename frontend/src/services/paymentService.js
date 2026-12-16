import axios from "axios";
import { getStoredToken } from "../utils/authStorage";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api/v1";

export const fetchMyPayments = async (filters = {}) => {
  const token = getStoredToken();
  const params = {};

  if (filters.payment_method && filters.payment_method !== "ALL") {
    params.payment_method = filters.payment_method;
  }

  const response = await axios.get(`${API_BASE_URL}/payments`, {
    params,
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });

  return Array.isArray(response.data)
    ? response.data
    : response.data?.payments || response.data?.data || [];
};