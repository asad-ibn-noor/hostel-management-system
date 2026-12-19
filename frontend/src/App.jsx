import { Routes, Route, Navigate } from "react-router-dom";
import Login from "./pages/Login";
import Register from "./pages/Register";
import ProtectedRoute from "./components/ProtectedRoute";
import DashboardLayout from "./components/DashboardLayout";
import StudentDashboard from "./pages/StudentDashboard";
import AvailableRooms from "./pages/student/AvailableRooms";
import StudentInvoices from "./pages/student/StudentInvoices";
import StudentPayments from "./pages/student/StudentPayments";
import AdminDashboard from "./pages/admin/AdminDashboard";
import ManageWardens from "./pages/admin/ManageWardens";
import ManageStudents from "./pages/admin/ManageStudents";
import RoomInventory from "./pages/admin/RoomInventory";
import FeeStructures from "./pages/admin/FeeStructures";
import InvoicesBilling from "./pages/admin/InvoicesBilling";
import PaymentRecords from "./pages/admin/PaymentRecords";
import VisitorLogs from "./pages/admin/VisitorLogs";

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

      {/* Admin-Only Routes (Standalone AdminLayout) */}
      <Route element={<ProtectedRoute allowedRoles={["admin"]} />}>
        <Route path="/dashboard" element={<AdminDashboard />} />
        <Route path="/admin/wardens" element={<ManageWardens />} />
        <Route path="/admin/students" element={<ManageStudents />} />
        <Route path="/admin/rooms" element={<RoomInventory />} />
        <Route path="/admin/Fee-Structure" element={<FeeStructures />} />
        <Route path="/admin/invoices" element={<InvoicesBilling/>} />
        <Route path="/admin/payments" element={<PaymentRecords/>} />
        <Route path="/admin/visitors" element={<VisitorLogs />} />
      </Route>

      {/* Warden & Admin Shared Routes */}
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

      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}

export default App;