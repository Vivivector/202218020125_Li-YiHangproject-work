import React, { useState, useEffect } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import logoIcon from '../assets/ico/buff.svg';

const AdminLayout = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const isActive = (path) => location.pathname === path;

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const [showLogoutModal, setShowLogoutModal] = useState(false);

  const handleLogoutClick = () => {
    setShowLogoutModal(true);
  };

  const confirmLogout = () => {
    setShowLogoutModal(false);
    setTimeout(() => {
      handleLogout();
    }, 150);
  };

  const handleCloseModal = () => {
    setShowLogoutModal(false);
  };

  const handleRefresh = () => {
    window.location.reload();
  };

  const menuItems = [
    { path: '/admin', icon: 'bi-speedometer2', label: 'Dashboard', badge: null },
    { path: '/admin/resources', icon: 'bi-box-seam', label: 'Resource Management', badge: null },
    { path: '/admin/users', icon: 'bi-people', label: 'User Management', badge: null },
    { path: '/admin/comments', icon: 'bi-chat-dots', label: 'Comment Management', badge: null },
  ];

  const getPageTitle = () => {
    const currentItem = menuItems.find(item => isActive(item.path));
    return currentItem ? currentItem.label : 'Admin Dashboard';
  };

  return (
    <div className="admin-layout">
      {/* Left fixed sidebar */}
      <aside className={`admin-sidebar ${sidebarCollapsed ? 'collapsed' : ''} ${mobileMenuOpen ? 'mobile-open' : ''}`}>
        <div className="sidebar-header">
          {sidebarCollapsed ? (
            <button
              className="sidebar-brand expand-btn"
              onClick={() => setSidebarCollapsed(false)}
              title="Expand sidebar"
            >
              <div className="brand-logo">
                <i className="bi bi-chevron-right"></i>
              </div>
            </button>
          ) : (
            <Link to="/admin" className="sidebar-brand">
              <img src={logoIcon} alt="Logo" className="sidebar-logo" />
            </Link>
          )}
          {!sidebarCollapsed && (
            <button
              className="sidebar-collapse-btn"
              onClick={() => setSidebarCollapsed(true)}
              title="Collapse sidebar"
            >
              <i className={`bi bi-chevron-left`}></i>
            </button>
          )}
        </div>

        <nav className="sidebar-nav">
          <div className="nav-section">
            <div className="nav-section-title">Main Menu</div>
            {menuItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                className={`nav-item ${isActive(item.path) ? 'active' : ''}`}
                onClick={() => setMobileMenuOpen(false)}
              >
                <div className="nav-icon">
                  <i className={`bi ${item.icon}`}></i>
                </div>
                <span className="nav-text">{item.label}</span>
              </Link>
            ))}
          </div>

          <div className="nav-section mt-3">
            <div className="nav-section-title">Other</div>
            <Link to="/" className="nav-item" onClick={() => setMobileMenuOpen(false)}>
              <div className="nav-icon">
                <i className="bi bi-house"></i>
              </div>
              <span className="nav-text">Back to Home</span>
            </Link>
            <Link to="/upload" className="nav-item" onClick={() => setMobileMenuOpen(false)}>
              <div className="nav-icon">
                <i className="bi bi-upload"></i>
              </div>
              <span className="nav-text">Upload Resource</span>
            </Link>
          </div>
        </nav>

        <div className="sidebar-footer">
          <button onClick={handleLogoutClick} className="btn btn-logout">
            <i className="bi bi-box-arrow-right"></i>
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Logout confirmation modal */}
      {showLogoutModal && (
        <div
          className="modal fade show"
          id="logoutModal"
          tabIndex="-1"
          aria-labelledby="logoutModalLabel"
          aria-hidden="true"
          style={{ display: 'block' }}
          onClick={handleCloseModal}
        >
          <div
            className="modal-dialog modal-dialog-centered"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-content">
              <div className="modal-header">
                <h1 className="modal-title fs-5" id="logoutModalLabel">
                  <i className="bi bi-question-circle text-primary"></i> Confirm Logout
                </h1>
                <button
                  type="button"
                  className="btn-close"
                  aria-label="Close"
                  onClick={handleCloseModal}
                ></button>
              </div>
              <div className="modal-body text-center py-4">
                <p className="mb-0">Are you sure you want to logout?</p>
              </div>
              <div className="modal-footer border-0">
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={handleCloseModal}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={confirmLogout}
                >
                  <i className="bi bi-box-arrow-right"></i> Logout
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal backdrop */}
      {showLogoutModal && (
        <div className="modal-backdrop fade show"></div>
      )}

      {/* Sidebar overlay (mobile) */}
      {mobileMenuOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setMobileMenuOpen(false)}
        ></div>
      )}

      {/* Right main content area */}
      <div className="admin-main">
        {/* Top navigation bar */}
        <header className="admin-header">
          <div className="header-left">
            <button
              className="header-menu-btn"
              onClick={() => setMobileMenuOpen(true)}
            >
              <i className="bi bi-list"></i>
            </button>
          </div>
          <div className="header-right">
            <button
              className="btn-icon"
              onClick={handleRefresh}
              title="Refresh data"
            >
              <i className="bi bi-arrow-clockwise"></i>
            </button>
            <div className="user-dropdown">
              <button
                className="user-menu-trigger"
                onClick={() => setUserMenuOpen(!userMenuOpen)}
              >
                <div className="user-avatar-small">
                  <i className="bi bi-person-circle"></i>
                </div>
                <i className="bi bi-chevron-down"></i>
              </button>
              {userMenuOpen && (
                <div className="user-dropdown-menu">
                  <div className="dropdown-user-info">
                    <div className="dropdown-user-avatar">
                      <i className="bi bi-person-circle"></i>
                    </div>
                    <div className="dropdown-user-details">
                      <div className="dropdown-user-name">{user?.username}</div>
                      <div className="dropdown-user-role">Admin</div>
                    </div>
                  </div>
                  <div className="dropdown-divider"></div>
                  <Link to="/profile" className="dropdown-item">
                    <i className="bi bi-person"></i> Profile
                  </Link>
                  <div className="dropdown-divider"></div>
                  <button onClick={handleLogout} className="dropdown-item">
                    <i className="bi bi-box-arrow-right"></i> Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Content area - independent scrolling */}
        <main className="admin-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
