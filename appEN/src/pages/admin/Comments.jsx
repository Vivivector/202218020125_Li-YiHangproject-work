import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getCommentList, setCommentStatus, adminDeleteComment } from '../../api/admin';

const Comments = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);

  // Load comments list
  useEffect(() => {
    const loadComments = async () => {
      try {
        setLoading(true);
        const response = await getCommentList({ page: 1, limit: 50 });
        if (response.code === 200) {
          setComments(response.data.list || []);
        }
      } catch (error) {
        console.error('Failed to load comments:', error);
      } finally {
        setLoading(false);
      }
    };

    loadComments();
  }, []);

  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState(''); // 'approve' or 'delete'
  const [selectedId, setSelectedId] = useState(null);

  const handleApprove = (id) => {
    setModalType('approve');
    setSelectedId(id);
    setShowModal(true);
  };

  const handleDelete = (id) => {
    setModalType('delete');
    setSelectedId(id);
    setShowModal(true);
  };

  const confirmAction = async () => {
    try {
      if (modalType === 'approve') {
        await setCommentStatus(selectedId, 'normal');
        alert('Comment approved');
      } else if (modalType === 'delete') {
        await adminDeleteComment(selectedId);
        alert('Comment deleted');
      }

      setShowModal(false);
      // Reload comments list
      const response = await getCommentList({ page: 1, limit: 50 });
      if (response.code === 200) {
        setComments(response.data.list || []);
      }
    } catch (error) {
      console.error('Operation failed:', error);
      alert('Operation failed: ' + error.message);
    }
  };

  const handleCloseModal = () => {
    setShowModal(false);
  };

  const filteredComments = comments.filter(comment => {
    const matchSearch = comment.content.toLowerCase().includes(searchTerm.toLowerCase()) ||
                       comment.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
                       comment.resource_title.toLowerCase().includes(searchTerm.toLowerCase());
    const matchStatus = filterStatus === 'all' || comment.status === filterStatus;
    return matchSearch && matchStatus;
  });

  return (
    <div className="admin-comments">
      <div className="page-header">
        <div>
          <h2 className="page-title">
            <i className="bi bi-chat-dots"></i> Comment Management
          </h2>
          <p className="page-subtitle">Manage user comments and maintain a healthy community environment</p>
        </div>
      </div>

      <div className="admin-controls">
        <div className="search-box">
          <i className="bi bi-search"></i>
          <input
            type="text"
            placeholder="Search by comment content, user, resource..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="filter-buttons">
          <button
            className={`filter-btn ${filterStatus === 'all' ? 'active' : ''}`}
            onClick={() => setFilterStatus('all')}
          >
            <i className="bi bi-chat"></i> All
          </button>
          <button
            className={`filter-btn ${filterStatus === 'approved' ? 'active' : ''}`}
            onClick={() => setFilterStatus('approved')}
          >
            <i className="bi bi-check-circle"></i> Approved
          </button>
          <button
            className={`filter-btn ${filterStatus === 'pending' ? 'active' : ''}`}
            onClick={() => setFilterStatus('pending')}
          >
            <i className="bi bi-clock"></i> Pending
          </button>
        </div>
        <div className="stats-summary">
          <div className="stat-item">
            <span className="stat-label">Total Comments</span>
            <span className="stat-value">{comments.length}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Approved</span>
            <span className="stat-value text-success">{comments.filter(c => c.status === 'normal').length}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Pending</span>
            <span className="stat-value text-warning">{comments.filter(c => c.status === 'pending').length}</span>
          </div>
        </div>
      </div>

      <div className="section">
        <div className="comments-table-wrapper">
          <table className="comments-table">
            <thead>
              <tr>
                <th width="80">ID</th>
                <th>Comment Content</th>
                <th>Resource</th>
                <th>User</th>
                <th width="100">Likes</th>
                <th width="140">Date</th>
                <th width="100">Status</th>
                <th width="180">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredComments.map((comment) => (
                <tr key={comment.comment_id}>
                  <td>#{comment.comment_id}</td>
                  <td>
                    <div className="comment-content">
                      <p>{comment.content}</p>
                    </div>
                  </td>
                  <td>
                    <Link to={`/resource/${comment.resource_id}`} className="resource-link">
                      {comment.resource_title}
                    </Link>
                  </td>
                  <td>
                    <div className="user-info">
                      <span>{comment.username}</span>
                    </div>
                  </td>
                  <td>
                    <span className="text-primary">
                      {comment.likes}
                    </span>
                  </td>
                  <td>
                    <span className="text-muted">{new Date(comment.date).toLocaleDateString('en-US')}</span>
                  </td>
                  <td>
                    <span className={`badge ${comment.status === 'normal' ? 'bg-outline-success' : 'bg-outline-warning'}`}>
                      {comment.status === 'normal' ? 'Approved' : comment.status === 'pending' ? 'Pending' : comment.status}
                    </span>
                  </td>
                  <td>
                    <div className="action-buttons">
                      {comment.status === 'pending' && (
                        <button
                          className="btn btn-primary btn-sm"
                          onClick={() => handleApprove(comment.comment_id)}
                          title="Approve"
                        >
                          <i className="bi bi-check-lg"></i> Approve
                        </button>
                      )}
                      <button
                        className="btn btn-outline-danger btn-sm"
                        onClick={() => handleDelete(comment.comment_id)}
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
                  <i className={`bi ${modalType === 'approve' ? 'bi-check-circle text-success' : 'bi-exclamation-triangle text-warning'}`}></i>
                  {modalType === 'approve' ? 'Confirm Approval' : 'Confirm Deletion'}
                </h1>
                <button
                  type="button"
                  className="btn-close"
                  aria-label="Close"
                  onClick={handleCloseModal}
                ></button>
              </div>
              <div className="modal-body text-center py-4">
                <p className="mb-0">
                  {modalType === 'approve'
                    ? 'Confirm approval of this comment?'
                    : 'Confirm deletion of this comment?'}
                </p>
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
                  className={`btn ${modalType === 'approve' ? 'btn-success' : 'btn-danger'}`}
                  onClick={confirmAction}
                >
                  <i className={`bi ${modalType === 'approve' ? 'bi-check-lg' : 'bi-trash'}`}></i>
                  {modalType === 'approve' ? 'Approve' : 'Delete'}
                </button>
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

export default Comments;
