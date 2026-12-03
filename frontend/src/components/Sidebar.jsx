import { useContext } from 'react';
import { NavLink } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import './Sidebar.css';

const Sidebar = () => {
  const { user } = useContext(AuthContext);

  const navItems = [
    // Admin & Warden Navigation
    { name: 'Dashboard', path: '/dashboard', roles: ['admin'] },
    { name: 'Rooms', path: '/rooms', roles: ['admin', 'warden'] },
    { name: 'Allocations', path: '/allocations', roles: ['admin', 'warden'] },
    { name: 'Fees & Invoices', path: '/finance', roles: ['admin'] },
    { name: 'Visitor Logs', path: '/visitors', roles: ['admin', 'warden'] },

    // Student Navigation
    {
      name: 'Dashboard',
      description: 'Overview of hostel account and activities.',
      path: '/student/dashboard',
      roles: ['student'],
    },
    {
      name: 'My Profile',
      description: 'Personal details, registration information and contact details.',
      path: '/student/profile',
      roles: ['student'],
    },
    {
      name: 'My Accommodation',
      description: 'Room number, block, allocation date and room details.',
      path: '/student/accommodation',
      roles: ['student'],
    },
    {
      name: 'Invoices & Payments',
      description: 'Monthly invoices, payment history and outstanding balance.',
      path: '/student/invoices',
      roles: ['student'],
    },
    {
      name: 'Rules & Regulations',
      description: 'Hostel policies, guidelines and important documents.',
      path: '/student/rules',
      roles: ['student'],
    },
    {
      name: 'Settings',
      description: 'Password changes and account preferences.',
      path: '/student/settings',
      roles: ['student'],
    },
  ];

  const allowedNavItems = navItems.filter((item) =>
    item.roles.includes(user?.role)
  );

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <span className="sidebar-brand">
          Hostel<span className="sidebar-brand-accent">OS</span>
        </span>
      </div>

      <nav className="sidebar-nav">
        {allowedNavItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              isActive ? 'sidebar-link sidebar-link-active' : 'sidebar-link'
            }
          >
            <span className="sidebar-link-title">{item.name}</span>
            {item.description && (
              <span className="sidebar-link-desc">{item.description}</span>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-footer">
        Signed in as{' '}
        <span className="sidebar-user">
          {user?.name || user?.email}
        </span>
      </div>
    </aside>
  );
};

export default Sidebar;