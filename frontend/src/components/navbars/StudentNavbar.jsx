import { useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext';
import './Navbar.css';

const StudentNavbar = () => {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="navbar">
      <div className="navbar-left">
        <span className="navbar-title">Student Portal</span>
        <Link to="/student/invoices" className="navbar-action-btn">
          View Dues
        </Link>
      </div>

      <div className="navbar-right">
        <span className="navbar-user-name">{user?.name || user?.email}</span>
        <span className="role-badge badge-student">Student</span>
        <button onClick={handleLogout} className="logout-btn">
          Logout
        </button>
      </div>
    </header>
  );
};

export default StudentNavbar;