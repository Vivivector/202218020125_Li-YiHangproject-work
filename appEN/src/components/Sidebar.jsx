import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import logoIcon from '../assets/ico/buff.svg';

/**
 * Sidebar navigation component
 */
const Sidebar = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated, user, logout, isAdmin } = useAuth();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  const isActive = (path) => location.pathname === path ? "active" : "";

  const toggleMenu = () => {
    setIsMenuOpen(!isMenuOpen);
  };

  const handleLogout = () => {
    logout();
    navigate('/');
    setIsMenuOpen(false);
  };

  const handleSearch = (e) => {
    e.preventDefault();
    const searchInput = document.getElementById('searchInput');
    const searchTerm = searchInput.value.trim();

    if (location.pathname === '/') {
      window.dispatchEvent(new CustomEvent('search', { detail: searchTerm }));
    } else {
      navigate('/', { state: { search: searchTerm } });
    }
  };

  const [showLogoutModal, setShowLogoutModal] = useState(false);

  const handleLogoutClick = (e) => {
    e.preventDefault();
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

  return (
    <div className="page-header-wrapper">
      <div className="page-header-bg-pattern-holder">
        <div className="bg-pattern-top"></div>
        <div className="bg-pattern-bottom"></div>
      </div>

      <header className="header">
        <div className="container">
          <nav className="navbar">
            <div className="site-logo me-3">
              <a className="navbar-brand" href="/">
                <img className="logo-icon" src={logoIcon} alt="logo" />
              </a>
            </div>

            <button
              className={`navbar-toggler ${isMenuOpen ? 'active' : ''}`}
              type="button"
              id="menuToggleBtn"
              aria-label="Toggle navigation"
              onClick={toggleMenu}
            >
              <span></span>
              <span></span>
              <span></span>
            </button>

            <div className={`collapse navbar-collapse ms-auto ${isMenuOpen ? 'show' : ''}`} id="navigation">
              <ul className="navbar-nav ms-auto align-items-lg-center">
                <li className="nav-item me-lg-4">
                  <Link to="/" className={`nav-link ${isActive('/')}`} onClick={() => setIsMenuOpen(false)} style={{ fontWeight: '600' }}>
                    <i className="bi bi-house"></i> Home
                  </Link>
                </li>
                <li className="nav-item me-lg-4">
                  <Link to="/upload" className={`nav-link ${isActive('/upload')}`} onClick={() => setIsMenuOpen(false)} style={{ fontWeight: '600' }}>
                    <i className="bi bi-cloud-upload"></i> Upload
                  </Link>
                </li>

                {isAdmin && (
                  <li className="nav-item me-lg-4">
                    <Link to="/admin" className={`nav-link ${isActive('/admin')}`} onClick={() => setIsMenuOpen(false)} style={{ fontWeight: '600', color: '#ffc107' }}>
                      <i className="bi bi-speedometer2"></i> Admin Dashboard
                    </Link>
                  </li>
                )}

                {isAuthenticated ? (
                  <>
                    <li className="nav-item dropdown me-lg-4">
                      <a
                        className={`nav-link dropdown-toggle ${isActive('/admin') ? 'active' : ''}`}
                        href="#"
                        role="button"
                        onClick={(e) => {
                          e.preventDefault();
                          setIsProfileOpen(!isProfileOpen);
                        }}
                      >
                        <i className="bi bi-person-circle"></i> {user?.username || 'User'}
                      </a>
                      <ul className={`dropdown-menu rounded shadow ${isProfileOpen ? 'show' : ''}`}>
                        <li>
                          <Link to="/profile" className="dropdown-item">
                            <i className="bi bi-person"></i> My Profile
                          </Link>
                        </li>
                        <li><hr className="dropdown-divider" /></li>
                        <li>
                          <button onClick={handleLogoutClick} className="dropdown-item">
                            <i className="bi bi-box-arrow-right"></i> Logout
                          </button>
                        </li>
                      </ul>
                    </li>
                  </>
                ) : (
                  <li className="nav-item pt-3 pt-lg-0">
                    <Link to="/auth/login" className="nav-btn btn btn-login-register">
                      <i className="bi bi-box-arrow-in-right"></i> Login / Register
                    </Link>
                  </li>
                )}
              </ul>
            </div>
          </nav>
        </div>
      </header>

      <div className="page-heading-holder">
        <div className="container text-center">
          <h1 className="page-heading mb-3">BUFF Unlimited</h1>
          <div className="page-heading-sub single-col-max mx-auto">
            <div className="help-search-intro">
              Free shared resources, unlimited download speed
            </div>
            {location.pathname === '/' && (
              <div className="help-search-main pt-3 d-block mx-auto">
                <form className="search-form w-100" id="searchForm" onSubmit={handleSearch}>
                  <div className="input-group">
                    <input
                      type="text"
                      className="form-control search-input"
                      placeholder="Search..."
                      name="search"
                      id="searchInput"
                      aria-label="Search"
                      aria-describedby="search-btn"
                    />
                    <button
                      className="btn search-btn"
                      type="submit"
                      id="search-btn"
                    >
                      <i className="bi bi-search"></i>
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>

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

      {showLogoutModal && (
        <div className="modal-backdrop fade show"></div>
      )}
    </div>
  );
};

export default Sidebar;
