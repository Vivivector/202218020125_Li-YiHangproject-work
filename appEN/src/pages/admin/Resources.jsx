import React, { useState, useEffect } from 'react';
import { getResourceList, adminDeleteResource } from '../../api/admin';

const Resources = () => {
  const [filter, setFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [pendingResources, setPendingResources] = useState([]);
  const [approvedResources, setApprovedResources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingResource, setEditingResource] = useState(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editFormData, setEditFormData] = useState({
    title: '',
    description: '',
    category: '',
    size: ''
  });

  // Category mapping
  const categoryMap = {
    'games': 'Games',
    'tools': 'Software Tools',
    'media': 'Audio & Video',
    'documents': 'Documents',
    'other': 'Other'
  };

  // Load resources list
  useEffect(() => {
    const loadResources = async () => {
      try {
        setLoading(true);
        // Get pending and approved resources separately
        const [pendingResponse, approvedResponse] = await Promise.all([
          getResourceList({ page: 1, limit: 50, status_filter: 'pending' }),
          getResourceList({ page: 1, limit: 50, status_filter: 'normal' })
        ]);

        if (pendingResponse.code === 200) {
          setPendingResources(pendingResponse.data.list || []);
        }
        if (approvedResponse.code === 200) {
          setApprovedResources(approvedResponse.data.list || []);
        }
      } catch (error) {
        console.error('Failed to load resources:', error);
      } finally {
        setLoading(false);
      }
    };

    loadResources();
  }, []);

  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState(''); // 'approve', 'reject', or 'delete'
  const [selectedId, setSelectedId] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectReasonError, setRejectReasonError] = useState('');
  const [deleteReason, setDeleteReason] = useState('');
  const [deleteReasonError, setDeleteReasonError] = useState('');

  const handleApprove = (id) => {
    setModalType('approve');
    setSelectedId(id);
    setShowModal(true);
  };

  const handleReject = (id) => {
    setModalType('reject');
    setSelectedId(id);
    setRejectReason('');
    setRejectReasonError('');
    setShowModal(true);
  };

  const handleDelete = (id) => {
    setModalType('delete');
    setSelectedId(id);
    setDeleteReason('');
    setDeleteReasonError('');
    setShowModal(true);
  };

  const handleEdit = (resource) => {
    setEditingResource(resource);
    setEditFormData({
      title: resource.title,
      description: resource.description,
      category: resource.category,
      size: resource.size
    });
    setShowEditModal(true);
  };

  const handleEditChange = (e) => {
    const { name, value } = e.target;
    setEditFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    try {
      const response = await fetch(`/api/v1/admin/resources/${editingResource.resource_id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify(editFormData)
      });

      const result = await response.json();
      if (result.code !== 200) {
        throw new Error(result.message || 'Update failed');
      }

      alert('Resource updated successfully');
      setShowEditModal(false);

      // Reload resources list
      const [pendingResponse, approvedResponse] = await Promise.all([
        getResourceList({ page: 1, limit: 50, status_filter: 'pending' }),
        getResourceList({ page: 1, limit: 50, status_filter: 'normal' })
      ]);

      if (pendingResponse.code === 200) {
        setPendingResources(pendingResponse.data.list || []);
      }
      if (approvedResponse.code === 200) {
        setApprovedResources(approvedResponse.data.list || []);
      }
    } catch (error) {
      console.error('Update failed:', error);
      alert('Update failed: ' + error.message);
    }
  };

  const handleEditCancel = () => {
    setShowEditModal(false);
    setEditingResource(null);
    setEditFormData({
      title: '',
      description: '',
      category: '',
      size: ''
    });
  };

  const confirmAction = async () => {
    try {
      if (modalType === 'approve') {
        // Approve resource API
        const response = await fetch(`/api/v1/admin/resources/${selectedId}/status`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('token')}`
          },
          body: JSON.stringify({ status: 'normal' })
        });
        const result = await response.json();
        if (result.code !== 200) {
          throw new Error(result.message || 'Approval failed');
        }
        alert('Resource approved');
      } else if (modalType === 'reject') {
        if (!rejectReason.trim()) {
          setRejectReasonError('Please provide a rejection reason');
          return;
        }
        if (rejectReason.trim().length < 10) {
          setRejectReasonError('Rejection reason must be at least 10 characters');
          return;
        }

        // Reject resource API
        const response = await fetch(`/api/v1/admin/resources/${selectedId}/status`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('token')}`
          },
          body: JSON.stringify({ status: 'rejected', reason: rejectReason })
        });
        const result = await response.json();
        if (result.code !== 200) {
          throw new Error(result.message || 'Rejection failed');
        }
        alert('Resource rejected');
      } else if (modalType === 'delete') {
        if (!deleteReason.trim()) {
          setDeleteReasonError('Please provide a deletion reason');
          return;
        }
        if (deleteReason.trim().length < 10) {
          setDeleteReasonError('Deletion reason must be at least 10 characters');
          return;
        }

        const response = await fetch(`/api/v1/admin/resources/${selectedId}`, {
          method: 'DELETE',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('token')}`
          },
          body: JSON.stringify({ reason: deleteReason })
        });

        const result = await response.json();
        if (result.code !== 200) {
          throw new Error(result.message || 'Deletion failed');
        }
        alert('Resource deleted');
      }

      setShowModal(false);
      setDeleteReason('');
      // Reload resources list
      const [pendingResponse, approvedResponse] = await Promise.all([
        getResourceList({ page: 1, limit: 50, status_filter: 'pending' }),
        getResourceList({ page: 1, limit: 50, status_filter: 'normal' })
      ]);

      if (pendingResponse.code === 200) {
        setPendingResources(pendingResponse.data.list || []);
      }
      if (approvedResponse.code === 200) {
        setApprovedResources(approvedResponse.data.list || []);
      }
    } catch (error) {
      console.error('Operation failed:', error);
      alert('Operation failed: ' + error.message);
    }
  };

  const handleCloseModal = () => {
    setShowModal(false);
  };

  const filteredPending = pendingResources.filter(resource =>
    resource.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    resource.uploader.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredApproved = approvedResources.filter(resource =>
    resource.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    resource.uploader.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="admin-resources">
      <div className="page-header">
        <div>
          <h2 className="page-title">
            <i className="bi bi-box-seam"></i> Resource Management
          </h2>
          <p className="page-subtitle">Review and manage user-uploaded resources</p>
        </div>
      </div>

      <div className="admin-controls">
        <div className="search-box">
          <i className="bi bi-search"></i>
          <input
            type="text"
            placeholder="Search by resource name, uploader..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="filter-buttons">
          <button
            className={`filter-btn ${filter === 'all' ? 'active' : ''}`}
            onClick={() => setFilter('all')}
          >
            <i className="bi bi-grid"></i> All
          </button>
          <button
            className={`filter-btn ${filter === 'pending' ? 'active' : ''}`}
            onClick={() => setFilter('pending')}
          >
            <i className="bi bi-clock"></i> Pending
          </button>
          <button
            className={`filter-btn ${filter === 'approved' ? 'active' : ''}`}
            onClick={() => setFilter('approved')}
          >
            <i className="bi bi-check-circle"></i> Approved
          </button>
        </div>
      </div>

      {filter === 'all' || filter === 'pending' ? (
        <div className="section">
          <div className="section-header">
            <h3 className="section-title">
              <i className="bi bi-clock-history text-warning"></i> Pending Resources
              <span className="badge bg-warning">{pendingResources.length}</span>
            </h3>
          </div>
          <div className="resources-table-wrapper">
            <table className="resources-table">
              <thead>
                <tr>
                  <th width="80">ID</th>
                  <th>Resource Info</th>
                  <th width="120">Category</th>
                  <th width="120">Uploader</th>
                  <th width="100">Size</th>
                  <th width="120">Upload Date</th>
                  <th width="200">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredPending.map((resource) => (
                  <tr key={resource.resource_id}>
                    <td>#{resource.resource_id}</td>
                    <td>
                      <div className="resource-info">
                        <div>
                          <div className="resource-title">{resource.title}</div>
                          <div className="resource-desc">{resource.description}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className="badge bg-outline-primary">{categoryMap[resource.category] || resource.category}</span>
                    </td>
                    <td>
                      <div className="uploader-info">
                        <span>{resource.username}</span>
                      </div>
                    </td>
                    <td>
                      <span className="text-muted">{resource.size}</span>
                    </td>
                    <td>
                      <span className="text-muted">{resource.upload_date}</span>
                    </td>
                    <td>
                      <div className="action-buttons">
                        <button
                          className="btn btn-outline-success btn-sm"
                          onClick={() => handleApprove(resource.resource_id)}
                          title="Approve"
                        >
                          <i className="bi bi-check-lg"></i> Approve
                        </button>
                        <button
                          className="btn btn-outline-danger btn-sm"
                          onClick={() => handleReject(resource.resource_id)}
                          title="Reject"
                        >
                          <i className="bi bi-x-lg"></i> Reject
                        </button>
                        <button
                          className="btn btn-outline-primary btn-sm"
                          onClick={() => window.open(`/resource/${resource.resource_id}`, '_blank')}
                          title="View Details"
                        >
                          <i className="bi bi-eye"></i> View
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      {filter === 'all' || filter === 'approved' ? (
        <div className="section">
          <div className="section-header">
            <h3 className="section-title">
              <i className="bi bi-check-circle text-success"></i> Approved Resources
              <span className="badge bg-success">{approvedResources.length}</span>
            </h3>
          </div>
          <div className="resources-table-wrapper">
            <table className="resources-table">
              <thead>
                <tr>
                  <th width="80">ID</th>
                  <th>Resource Info</th>
                  <th width="120">Category</th>
                  <th width="120">Uploader</th>
                  <th width="100">Size</th>
                  <th width="120">Upload Date</th>
                  <th width="100">Downloads</th>
                  <th width="150">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredApproved.map((resource) => (
                  <tr key={resource.resource_id}>
                    <td>#{resource.resource_id}</td>
                    <td>
                      <div className="resource-info">
                        <div>
                          <div className="resource-title">{resource.title}</div>
                          <div className="resource-desc">{resource.description}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className="badge bg-outline-primary">{categoryMap[resource.category] || resource.category}</span>
                    </td>
                    <td>
                      <div className="uploader-info">
                        <span>{resource.username}</span>
                      </div>
                    </td>
                    <td>
                      <span className="text-muted">{resource.size}</span>
                    </td>
                    <td>
                      <span className="text-muted">{resource.upload_date}</span>
                    </td>
                    <td>
                      <span className="text-primary fw-bold">{resource.downloads}</span>
                    </td>
                    <td>
                      <div className="action-buttons">
                        <button
                          className="btn btn-outline-primary btn-sm"
                          onClick={() => window.open(`/resource/${resource.resource_id}`, '_blank')}
                          title="View Details"
                        >
                          <i className="bi bi-eye"></i> View
                        </button>
                        <button
                          className="btn btn-outline-primary btn-sm"
                          onClick={() => handleEdit(resource)}
                          title="Edit"
                        >
                          <i className="bi bi-pencil"></i> Edit
                        </button>
                        <button
                          className="btn btn-outline-danger btn-sm"
                          onClick={() => handleDelete(resource.resource_id)}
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
      ) : null}

      {/* Confirmation modal */}
      {showModal && (
        <div
          className="modal fade show"
          id="confirmModal"
          tabIndex="-1"
          aria-labelledby="confirmModalLabel"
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
                  <i className={`bi ${modalType === 'approve' ? 'bi-check-circle text-success' : modalType === 'reject' ? 'bi-x-circle text-danger' : 'bi-exclamation-triangle text-warning'}`}></i>
                  {modalType === 'approve' ? 'Confirm Approval' : modalType === 'reject' ? 'Confirm Rejection' : 'Confirm Deletion'}
                </h1>
                <button
                  type="button"
                  className="btn-close"
                  aria-label="Close"
                  onClick={handleCloseModal}
                ></button>
              </div>
              {modalType === 'delete' ? (
                <div className="modal-body py-4">
                  <p className="mb-3">
                    <strong>Confirm deletion of this resource?</strong>
                  </p>
                  <div className="mb-3">
                    <label className="form-label">
                      <i className="bi bi-chat-text"></i> Deletion Reason <span className="text-danger">*</span>
                    </label>
                    <textarea
                      className={`form-control ${deleteReasonError ? 'is-invalid' : ''}`}
                      rows="4"
                      value={deleteReason}
                      onChange={(e) => {
                        setDeleteReason(e.target.value);
                        if (deleteReasonError) setDeleteReasonError('');
                      }}
                      placeholder="Please provide a detailed reason (at least 10 characters)..."
                    ></textarea>
                    {deleteReasonError && (
                      <div className="invalid-feedback d-block">{deleteReasonError}</div>
                    )}
                    <small className="text-muted">
                      The deletion reason will be shown in the user's profile, minimum 10 characters
                    </small>
                  </div>
                </div>
              ) : modalType === 'reject' ? (
                <div className="modal-body">
                  <p className="mb-3">
                    <strong>Confirm rejection of this resource?</strong>
                  </p>
                  <div className="mb-3">
                    <label className="form-label">
                      <i className="bi bi-chat-text"></i> Rejection Reason <span className="text-danger">*</span>
                    </label>
                    <textarea
                      className={`form-control ${rejectReasonError ? 'is-invalid' : ''}`}
                      rows="4"
                      value={rejectReason}
                      onChange={(e) => {
                        setRejectReason(e.target.value);
                        if (rejectReasonError) setRejectReasonError('');
                      }}
                      placeholder="Please provide a detailed reason (at least 10 characters)..."
                    ></textarea>
                    {rejectReasonError && (
                      <div className="invalid-feedback d-block">{rejectReasonError}</div>
                    )}
                    <small className="text-muted">
                      The rejection reason will be shown in the user's profile, minimum 10 characters
                    </small>
                  </div>
                </div>
              ) : (
                <div className="modal-body text-center py-4">
                  <p className="mb-0">
                    {modalType === 'approve'
                      ? 'Confirm approval of this resource?'
                      : modalType === 'reject'
                      ? 'Confirm rejection of this resource?'
                      : 'Confirm deletion of this resource?'}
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
                <button
                  type="button"
                  className={`btn ${modalType === 'approve' ? 'btn-outline-success' : modalType === 'reject' ? 'btn-outline-danger' : 'btn-outline-danger'}`}
                  onClick={confirmAction}
                >
                  {modalType === 'approve' ? 'Approve' : modalType === 'reject' ? 'Reject' : 'Delete'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit modal */}
      {showEditModal && (
        <div
          className="modal fade show"
          id="editModal"
          tabIndex="-1"
          aria-labelledby="editModalLabel"
          style={{ display: 'block' }}
          onClick={handleEditCancel}
        >
          <div
            className="modal-dialog modal-dialog-centered modal-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-content">
              <div className="modal-header">
                <h1 className="modal-title fs-5" id="editModalLabel">
                  <i className="bi bi-pencil-square text-primary"></i>
                  Edit Resource
                </h1>
                <button
                  type="button"
                  className="btn-close"
                  aria-label="Close"
                  onClick={handleEditCancel}
                ></button>
              </div>
              <form onSubmit={handleEditSubmit}>
                <div className="modal-body">
                  <div className="mb-3">
                    <label className="form-label">Resource Title <span className="text-danger">*</span></label>
                    <input
                      type="text"
                      className="form-control"
                      name="title"
                      value={editFormData.title}
                      onChange={handleEditChange}
                      required
                      placeholder="Enter resource title"
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Resource Description <span className="text-danger">*</span></label>
                    <textarea
                      className="form-control"
                      name="description"
                      value={editFormData.description}
                      onChange={handleEditChange}
                      required
                      rows="4"
                      placeholder="Enter resource description"
                    ></textarea>
                  </div>
                  <div className="row">
                    <div className="col-md-6 mb-3">
                      <label className="form-label">Resource Category <span className="text-danger">*</span></label>
                      <select
                        className="form-select"
                        name="category"
                        value={editFormData.category}
                        onChange={handleEditChange}
                        required
                      >
                        <option value="">Select category</option>
                        <option value="Software Tools">Software Tools</option>
                        <option value="Games">Games</option>
                        <option value="Documents">Documents</option>
                        <option value="Video Tutorials">Video Tutorials</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                    <div className="col-md-6 mb-3">
                      <label className="form-label">Resource Size <span className="text-danger">*</span></label>
                      <input
                        type="text"
                        className="form-control"
                        name="size"
                        value={editFormData.size}
                        onChange={handleEditChange}
                        required
                        placeholder="e.g., 10MB"
                      />
                    </div>
                  </div>
                </div>
                <div className="modal-footer border-0">
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={handleEditCancel}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn btn-outline-primary"
                  >
                    <i className="bi bi-check-lg"></i> Save
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Modal backdrop */}
      {showModal && (
        <div className="modal-backdrop fade show"></div>
      )}
      {showEditModal && (
        <div className="modal-backdrop fade show"></div>
      )}
    </div>
  );
};

export default Resources;
