import { Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';
import Login from './pages/Login'; // Import the new Login page

// We will replace these placeholders next
const Unauthorized = () => <h2 style={{ color: 'red', textAlign: 'center', marginTop: '50px' }}>403 - Unauthorized Access</h2>;
const Dashboard = () => <h2 style={{ textAlign: 'center', marginTop: '50px' }}>Dashboard (Admin Only)</h2>;
const Visitors = () => <h2 style={{ textAlign: 'center', marginTop: '50px' }}>Visitor Management (Admin & Warden)</h2>;

function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/unauthorized" element={<Unauthorized />} />
      
      <Route 
        path="/dashboard" 
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <Dashboard />
          </ProtectedRoute>
        } 
      />
      
      <Route 
        path="/visitors" 
        element={
          <ProtectedRoute allowedRoles={['admin', 'warden']}>
            <Visitors />
          </ProtectedRoute>
        } 
      />
      
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}

export default App;