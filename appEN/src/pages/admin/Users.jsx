import React, { useState, useEffect } from 'react';
import { getUserList, setUserRole, setUserStatus, updateUser, deleteUser } from '../../api/admin';

const Users = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterRole, setFilterRole] = useState('all');
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  // Load users list
  useEffect(() => {
    const loadUsers = async () => {
      try {
        setLoading(true);
        const response = await getUserList({ page: 1, limit: 50 });
        if (response.code === 200) {
          setUsers(response.data.list || []);
        }
      } catch (error) {
        console.error('Failed to load users:', error);
      } finally {
        setLoading(false);
      }
    };

    loadUsers();
  }, []);

  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState(''); // 'toggle', 'delete', 'add', or 'edit'
  const [selectedId, setSelectedId] = useState(null);
  const [selectedAction, setSelectedAction] = useState('');
  const [selectedUser, setSelectedUser] = useState(null);

  // Add admin form state
  const [newAdmin, setNewAdmin] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: ''
  });
  const [formErrors, setFormErrors] = useState({});

  const handleToggleStatus = (userId, currentStatus) => {
    const newStatus = currentStatus === 'active' ? 'banned' : 'active';
    const action = newStatus === 'active' ? 'Enable' : 'Ban';
    setModalType('toggle');
    setSelectedId(userId);
    setSelectedAction(action);
    setShowModal(true);
  };

  const handleDelete = (userId) => {
    setModalType('delete');
    setSelectedId(userId);
    setShowModal(true);
  };

  const handleEdit = (user) => {
    setModalType('edit');
    setSelectedUser(user);
    setEditForm({
      username: user.username,
      email: user.email,
      bio: user.bio || '',
      role: user.role,
      status: user.status
    });
    setShowModal(true);
  };

  const [editForm, setEditForm] = useState({
    username: '',
    email: '',
    bio: '',
    role: 'user',
    status: 'active'
  });
  const [editFormErrors, setEditFormErrors] = useState({});

  const handleEditInputChange = (e) => {
    const { name, value } = e.target;
    setEditForm(prev => ({
      ...prev,
      [name]: name === 'role' || name === 'status' ? value : value
    }));
    // Clear error for corresponding field
    if (editFormErrors[name]) {
      setEditFormErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const validateEditForm = () => {
    const errors = {};

    if (!editForm.username.trim()) {
      errors.username = 'Username cannot be empty';
    } else if (editForm.username.length < 3) {
      errors.username = 'Username must be at least 3 characters';
    }

    if (!editForm.email.trim()) {
      errors.email = 'Email cannot be empty';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(editForm.email)) {
      errors.email = 'Please enter a valid email address';
    }

    setEditFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleConfirmEdit = async () => {
    if (!validateEditForm()) {
      return;
    }

    try {
      const updateData = {};
      if (editForm.username !== selectedUser.username) {
        updateData.username = editForm.username;
      }
      if (editForm.email !== selectedUser.email) {
        updateData.email = editForm.email;
      }
      if (editForm.bio !== selectedUser.bio) {
        updateData.bio = editForm.bio;
      }
      if (editForm.role !== selectedUser.role) {
        updateData.role = editForm.role;
      }
      if (editForm.status !== selectedUser.status) {
        updateData.status = editForm.status;
      }

      await updateUser(selectedUser.user_id || selectedUser.userId, updateData);
      alert('User updated successfully');
      setShowModal(false);

      // Reload users list
      const response = await getUserList({ page: 1, limit: 50 });
      if (response.code === 200) {
        setUsers(response.data.list || []);
      }
    } catch (error) {
      console.error('Failed to update user:', error);
      alert('Update failed: ' + (error.message || 'Unknown error'));
    }
  };

  const confirmAction = async () => {
    try {
      if (modalType === 'toggle') {
        // Toggle user status
        const user = users.find(u => u.user_id === selectedId || u.userId === selectedId || u.id === selectedId);
        const newStatus = user?.status === 'active' ? 'banned' : 'active';
        await setUserStatus(selectedId, newStatus);
        alert(`User ${selectedAction === 'Enable' ? 'enabled' : 'banned'}`);
      } else if (modalType === 'delete') {
        // Delete user
        await deleteUser(selectedId);
        alert('User deleted');
      } else if (modalType === 'add') {
        // Add admin is handled in handleAddAdmin
      } else if (modalType === 'edit') {
        // Edit user
        await handleConfirmEdit();
        return; // handleConfirmEdit already handles closing modal and reload
      }

      setShowModal(false);
      // Reload users list
      const response = await getUserList({ page: 1, limit: 50 });
      if (response.code === 200) {
        setUsers(response.data.list || []);
      }
    } catch (error) {
      console.error('Operation failed:', error);
      alert('Operation failed: ' + error.message);
    }
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setFormErrors({});
    setNewAdmin({
      username: '',
      email: '',
      password: '',
      confirmPassword: ''
    });
  };

  const handleAddAdminClick = () => {
    setModalType('add');
    setShowModal(true);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setNewAdmin(prev => ({
      ...prev,
      [name]: value
    }));
    // Clear error for corresponding field
    if (formErrors[name]) {
      setFormErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const validateForm = () => {
    const errors = {};

    if (!newAdmin.username.trim()) {
      errors.username = 'Username cannot be empty';
    } else if (newAdmin.username.length < 3) {
      errors.username = 'Username must be at least 3 characters';
    }

    if (!newAdmin.email.trim()) {
      errors.email = 'Email cannot be empty';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newAdmin.email)) {
      errors.email = 'Please enter a valid email address';
    }

    if (!newAdmin.password) {
      errors.password = 'Password cannot be empty';
    } else if (newAdmin.password.length < 6) {
      errors.password = 'Password must be at least 6 characters';
    }

    if (newAdmin.password !== newAdmin.confirmPassword) {
      errors.confirmPassword = 'Passwords do not match';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleAddAdmin = async () => {
    if (validateForm()) {
      try {
        // TODO: Call backend API to add admin
        // await setUserRole(userId, 'admin');
        alert('Admin added successfully!');
        handleCloseModal();
        // Reload users list
        const response = await getUserList({ page: 1, limit: 50 });
        if (response.code === 200) {
          setUsers(response.data.list || []);
        }
      } catch (error) {
        console.error('Failed to add admin:', error);
        alert('Failed to add: ' + error.message);
      }
    }
  };

  const filteredUsers = users.filter(user => {
    const matchSearch = user.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
                       user.email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchRole = filterRole === 'all' ||
                     (filterRole === 'admin' && user.role === 'admin') ||
                     (filterRole === 'user' && user.role === 'user');
    return matchSearch && matchRole;
  });

  return (
    <div className="admin-users">
      <div className="page-header">
        <div>
          <h2 className="page-title">
            <i className="bi bi-people"></i> User Management
          </h2>
          <p className="page-subtitle">Manage system users, including user status, permissions, etc.</p>
        </div>
        <div className="header-actions">
          <button className="btn btn-primary" onClick={handleAddAdminClick}>
            <i className="bi bi-person-plus-fill"></i> Add Admin
          </button>
        </div>
      </div>

      <div className="admin-controls">
        <div className="search-box">
          <i className="bi bi-search"></i>
          <input
            type="text"
            placeholder="Search by username, email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="filter-buttons">
          <button
            className={`filter-btn ${filterRole === 'all' ? 'active' : ''}`}
            onClick={() => setFilterRole('all')}
          >
            <i className="bi bi-people"></i> All
          </button>
          <button
            className={`filter-btn ${filterRole === 'admin' ? 'active' : ''}`}
            onClick={() => setFilterRole('admin')}
          >
            <i className="bi bi-shield"></i> Admins
          </button>
          <button
            className={`filter-btn ${filterRole === 'user' ? 'active' : ''}`}
            onClick={() => setFilterRole('user')}
          >
            <i className="bi bi-person"></i> Regular Users
          </button>
        </div>
        <div className="stats-summary">
          <div className="stat-item">
            <span className="stat-label">Total Users</span>
            <span className="stat-value">{users.length}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Active</span>
            <span className="stat-value text-success">{users.filter(u => u.status === 'active').length}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Banned</span>
            <span className="stat-value text-danger">{users.filter(u => u.status === 'banned').length}</span>
          </div>
        </div>
      </div>

      <div className="section">
        <div className="users-table-wrapper">
          <table className="users-table">
            <thead>
              <tr>
                <th width="80">ID</th>
                <th>User Info</th>
                <th>Role</th>
                <th>Status</th>
                <th width="120">Resources</th>
                <th width="120">Registration Date</th>
                <th width="200">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.map((user) => (
                <tr key={user.user_id || user.userId}>
                  <td>#{user.user_id || user.id}</td>
                  <td>
                    <div className="user-info">
                      <div>
                        <div className="user-name">{user.username}</div>
                        <div className="user-email">{user.email}</div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <span className={`badge ${user.role === 'admin' ? 'bg-outline-danger' : 'bg-outline-secondary'}`}>
                      {user.role === 'admin' ? <><i className="bi bi-shield"></i> Admin</> : 'Regular User'}
                    </span>
                  </td>
                  <td>
                    <span className={`status-badge ${user.status}`}>
                      {user.status === 'active' ? (
                        <><i className="bi bi-check-circle"></i> Active</>
                      ) : (
                        <><i className="bi bi-slash-circle"></i> Banned</>
                      )}
                    </span>
                  </td>
                  <td>
                    <span className="text-primary fw-bold">{user.resources || 0}</span>
                  </td>
                  <td>
                    <span className="text-muted">{new Date(user.created_at).toLocaleDateString('en-US')}</span>
                  </td>
                  <td>
                    <div className="action-buttons">
                      <button
                        className="btn btn-outline-primary btn-sm"
                        title="Edit"
                        onClick={() => handleEdit(user)}
                      >
                        <i className="bi bi-pencil"></i> Edit
                      </button>
                      <button
                        className={`btn btn-sm ${user.status === 'active' ? 'btn-outline-danger' : 'btn-outline-success'}`}
                        onClick={() => handleToggleStatus(user.user_id || user.userId, user.status)}
                        title={user.status === 'active' ? 'Ban' : 'Enable'}
                      >
                        {user.status === 'active' ? (
                          <><i className="bi bi-slash-circle"></i> Ban</>
                        ) : (
                          <><i className="bi bi-check-circle"></i> Enable</>
                        )}
                      </button>
                      <button
                        className="btn btn-outline-danger btn-sm"
                        onClick={() => handleDelete(user.user_id || user.userId)}
                        title="Delete"
                      >
                        <i className="bi bi-trash"></i> Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Confirmation modal */}
      {showModal && (
        <div
          className="modal fade show"
          id="confirmModal"
          tabIndex="-1"
          aria-labelledby="confirmModalLabel"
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
                <h1 className="modal-title fs-5" id="confirmModalLabel">
                  <i className={`bi ${modalType === 'delete' ? 'bi-exclamation-triangle text-danger' : modalType === 'add' ? 'bi-person-plus-fill text-primary' : modalType === 'edit' ? 'bi-pencil-square text-primary' : 'bi-question-circle text-primary'}`}></i>
                  {modalType === 'delete' ? 'Confirm Deletion' : modalType === 'add' ? 'Add Admin' : modalType === 'edit' ? 'Edit User Info' : `Confirm ${selectedAction}`}
                </h1>
                <button
                  type="button"
                  className="btn-close"
                  aria-label="Close"
                  onClick={handleCloseModal}
                ></button>
              </div>

              {modalType === 'add' ? (
                <div className="modal-body py-4">
                  <form className="add-admin-form">
                    <div className="mb-3">
                      <label className="form-label">
                        <i className="bi bi-person"></i> Username <span className="text-danger">*</span>
                      </label>
                      <input
                        type="text"
                        className={`form-control ${formErrors.username ? 'is-invalid' : ''}`}
                        name="username"
                        value={newAdmin.username}
                        onChange={handleInputChange}
                        placeholder="Enter username"
                      />
                      {formErrors.username && (
                        <div className="invalid-feedback">{formErrors.username}</div>
                      )}
                    </div>

                    <div className="mb-3">
                      <label className="form-label">
                        <i className="bi bi-envelope"></i> Email <span className="text-danger">*</span>
                      </label>
                      <input
                        type="email"
                        className={`form-control ${formErrors.email ? 'is-invalid' : ''}`}
                        name="email"
                        value={newAdmin.email}
                        onChange={handleInputChange}
                        placeholder="Enter email address"
                      />
                      {formErrors.email && (
                        <div className="invalid-feedback">{formErrors.email}</div>
                      )}
                    </div>

                    <div className="mb-3">
                      <label className="form-label">
                        <i className="bi bi-lock"></i> Password <span className="text-danger">*</span>
                      </label>
                      <input
                        type="password"
                        className={`form-control ${formErrors.password ? 'is-invalid' : ''}`}
                        name="password"
                        value={newAdmin.password}
                        onChange={handleInputChange}
                        placeholder="Enter password (at least 6 characters)"
                      />
                      {formErrors.password && (
                        <div className="invalid-feedback">{formErrors.password}</div>
                      )}
                    </div>

                    <div className="mb-3">
                      <label className="form-label">
                        <i className="bi bi-lock-fill"></i> Confirm Password <span className="text-danger">*</span>
                      </label>
                      <input
                        type="password"
                        className={`form-control ${formErrors.confirmPassword ? 'is-invalid' : ''}`}
                        name="confirmPassword"
                        value={newAdmin.confirmPassword}
                        onChange={handleInputChange}
                        placeholder="Enter password again"
                      />
                      {formErrors.confirmPassword && (
                        <div className="invalid-feedback">{formErrors.confirmPassword}</div>
                      )}
                    </div>
                  </form>
                </div>
              ) : modalType === 'edit' ? (
                <div className="modal-body py-4">
                  <form className="edit-user-form">
                    <div className="mb-3">
                      <label className="form-label">
                        <i className="bi bi-person"></i> Username <span className="text-danger">*</span>
                      </label>
                      <input
                        type="text"
                        className={`form-control ${editFormErrors.username ? 'is-invalid' : ''}`}
                        name="username"
                        value={editForm.username}
                        onChange={handleEditInputChange}
                        placeholder="Enter username"
                      />
                      {editFormErrors.username && (
                        <div className="invalid-feedback">{editFormErrors.username}</div>
                      )}
                    </div>

                    <div className="mb-3">
                      <label className="form-label">
                        <i className="bi bi-envelope"></i> Email <span className="text-danger">*</span>
                      </label>
                      <input
                        type="email"
                        className={`form-control ${editFormErrors.email ? 'is-invalid' : ''}`}
                        name="email"
                        value={editForm.email}
                        onChange={handleEditInputChange}
                        placeholder="Enter email address"
                      />
                      {editFormErrors.email && (
                        <div className="invalid-feedback">{editFormErrors.email}</div>
                      )}
                    </div>

                    <div className="mb-3">
                      <label className="form-label">
                        <i className="bi bi-card-text"></i> Bio
                      </label>
                      <textarea
                        className="form-control"
                        name="bio"
                        value={editForm.bio}
                        onChange={handleEditInputChange}
                        rows="3"
                        placeholder="Enter bio"
                      ></textarea>
                    </div>

                    <div className="mb-3">
                      <label className="form-label">
                        <i className="bi bi-shield"></i> Role
                      </label>
                      <select
                        className="form-select"
                        name="role"
                        value={editForm.role}
                        onChange={handleEditInputChange}
                      >
                        <option value="user">Regular User</option>
                        <option value="admin">Admin</option>
                      </select>
                    </div>

                    <div className="mb-3">
                      <label className="form-label">
                        <i className="bi bi-toggle-on"></i> Status
                      </label>
                      <select
                        className="form-select"
                        name="status"
                        value={editForm.status}
                        onChange={handleEditInputChange}
                      >
                        <option value="active">Active</option>
                        <option value="banned">Banned</option>
                      </select>
                    </div>
                  </form>
                </div>
              ) : (
                <div className="modal-body text-center py-4">
                  <p className="mb-0">
                    {modalType === 'delete'
                      ? 'Confirm deletion of this user? This action cannot be undone!'
                      : `Confirm ${selectedAction} this user?`}
                  </p>
                </div>
              )}

              <div className="modal-footer border-0">
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={handleCloseModal}
                >
                  Cancel
                </button>
                {modalType === 'add' ? (
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={handleAddAdmin}
                  >
                    <i className="bi bi-check-lg"></i> Confirm Add
                  </button>
                ) : modalType === 'edit' ? (
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={handleConfirmEdit}
                  >
                    <i className="bi bi-check-lg"></i> Save Changes
                  </button>
                ) : (
                  <button
                    type="button"
                    className={`btn ${modalType === 'delete' ? 'btn-danger' : selectedAction === 'Ban' ? 'btn-danger' : 'btn-success'}`}
                    onClick={confirmAction}
                  >
                    <i className={`bi ${modalType === 'delete' ? 'bi-trash' : selectedAction === 'Ban' ? 'bi-slash-circle' : 'bi-check-circle'}`}></i>
                    {modalType === 'delete' ? 'Delete' : selectedAction}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal backdrop */}
      {showModal && (
        <div className="modal-backdrop fade show"></div>
      )}
    </div>
  );
};

export default Users;
