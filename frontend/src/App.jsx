import { Routes, Route, Navigate } from "react-router-dom";
import Login from "./pages/Login";
import Register from "./pages/Register";
import ProtectedRoute from "./components/ProtectedRoute";
import DashboardLayout from "./components/DashboardLayout";
import StudentDashboard from "./pages/StudentDashboard";
import AvailableRooms from "./pages/student/AvailableRooms";
import StudentInvoices from "./pages/student/StudentInvoices";
import StudentPayments from "./pages/student/StudentPayments";

const ComingSoon = ({ title }) => (
  <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-2xs">
    <h2 className="font-['Poppins',sans-serif] text-xl font-bold text-[#1F4E79]">
      {title}
    </h2>
    <p className="mt-1 text-sm text-slate-500">
      This module is wired into your role-based navigation.
    </p>
  </div>
);

function App() {
  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      {/* Student Dashboard (Standalone Layout) */}
      <Route element={<ProtectedRoute allowedRoles={["student"]} />}>
        <Route path="/student/dashboard" element={<StudentDashboard />} />
        <Route path="/student/rooms" element={<AvailableRooms />} />
        <Route path="/student/invoices" element={<StudentInvoices />} />
        <Route path="/student/payments" element={<StudentPayments />} />
      </Route>

      {/* Warden & Admin Routes */}
      <Route element={<ProtectedRoute allowedRoles={["admin", "warden"]} />}>
        <Route element={<DashboardLayout />}>
          <Route path="/students" element={<ComingSoon title="Students" />} />
          <Route
            path="/rooms"
            element={<ComingSoon title="Rooms & Allocations" />}
          />
          <Route path="/invoices" element={<ComingSoon title="Invoices" />} />
          <Route path="/payments" element={<ComingSoon title="Payments" />} />
          <Route
            path="/visitors"
            element={<ComingSoon title="Visitor Logs" />}
          />
        </Route>
      </Route>

      {/* Admin-Only Routes */}
      <Route element={<ProtectedRoute allowedRoles={["admin"]} />}>
        <Route element={<DashboardLayout />}>
          <Route path="/dashboard" element={<ComingSoon title="Dashboard" />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}

export default App;
