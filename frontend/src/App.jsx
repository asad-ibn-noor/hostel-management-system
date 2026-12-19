import { Routes, Route, Navigate } from "react-router-dom";
import Login from "./pages/Login";
import Register from "./pages/Register";
import ProtectedRoute from "./components/ProtectedRoute";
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
import WardenDashboard from "./pages/warden/WardenDashboard";
import WardenStudents from "./pages/warden/WardenStudents";
import WardenRooms from "./pages/warden/WardenRooms";
import WardenInvoices from "./pages/warden/WardenInvoices";
import WardenPayments from "./pages/warden/WardenPayments";
import WardenFeeStructure from "./pages/warden/WardenFeeStructure";
import WardenVisitors from "./pages/warden/WardenVisitors";

function App() {
  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      {/* Student Dashboard */}
      <Route element={<ProtectedRoute allowedRoles={["student"]} />}>
        <Route path="/student/dashboard" element={<StudentDashboard />} />
        <Route path="/student/rooms" element={<AvailableRooms />} />
        <Route path="/student/invoices" element={<StudentInvoices />} />
        <Route path="/student/payments" element={<StudentPayments />} />
      </Route>

      {/* Admin-Only Routes */}
      <Route element={<ProtectedRoute allowedRoles={["admin"]} />}>
        <Route path="/dashboard" element={<AdminDashboard />} />
        <Route path="/admin/wardens" element={<ManageWardens />} />
        <Route path="/admin/students" element={<ManageStudents />} />
        <Route path="/admin/rooms" element={<RoomInventory />} />
        <Route path="/admin/fee-structure" element={<FeeStructures />} />
        <Route path="/admin/invoices" element={<InvoicesBilling />} />
        <Route path="/admin/payments" element={<PaymentRecords />} />
        <Route path="/admin/visitors" element={<VisitorLogs />} />
      </Route>

      {/* Warden-Only Routes */}
      <Route element={<ProtectedRoute allowedRoles={["warden"]} />}>
        <Route path="/warden/dashboard" element={<WardenDashboard />} />
        <Route path="/warden/students" element={<WardenStudents />} />
        <Route path="/warden/rooms" element={<WardenRooms />} />
        <Route path="/warden/invoices" element={<WardenInvoices />} />
        <Route path="/warden/payments" element={<WardenPayments />} />
        <Route path="/warden/fee-structure" element={<WardenFeeStructure />} />
        <Route path="/warden/visitors" element={<WardenVisitors />} />
      </Route>

      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}

export default App;