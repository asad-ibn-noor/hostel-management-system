import axios from "axios";
import { getStoredToken } from "../utils/authStorage";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api/v1";

export const fetchAvailableRooms = async () => {
  const token = getStoredToken();
  const response = await axios.get(`${API_BASE_URL}/rooms/availablerooms`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  return Array.isArray(response.data)
    ? response.data
    : response.data?.rooms || response.data?.data || [];
};