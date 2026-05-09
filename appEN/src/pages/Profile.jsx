import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { getUserProfile, updateUserProfile, getUserResources, checkUsername } from '../api/user';

/**
 * Profile page component
 */
const Profile = () => {
  const { user, isAuthenticated } = useAuth();
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    bio: '',
    avatar: ''
  });

  const [stats, setStats] = useState({
    uploads: 0,
    downloads: 0,
    comments: 0,
    likes: 0
  });
  const [myResources, setMyResources] = useState([]);

  const [showModal, setShowModal] = useState(false);
  const [modalTitle, setModalTitle] = useState('');
  const [modalMessage, setModalMessage] = useState('');
  const [modalTime, setModalTime] = useState('');

  useEffect(() => {
    const loadUserData = async () => {
      try {
        setLoading(true);
        const userData = await getUserProfile(user?.userId);
        console.log('User profile data:', userData);

        if (userData.code === 200) {
          const data = userData.data;
          setFormData({
            username: data.username || '',
            email: data.email || '',
            bio: data.bio || '',
            avatar: data.avatar || ''
          });

          setStats({
            uploads: data.uploadedResources || 0,
            downloads: data.downloads || 0,
            comments: data.comments || 0,
            likes: data.totalLikes || 0
          });

          const resourcesData = await getUserResources(user.userId, { page: 1, limit: 10 });
          console.log('User resources data:', resourcesData);
          if (resourcesData.code === 200) {
            const resourcesList = resourcesData.data.list || [];
            console.log('Resources list:', resourcesList);
            resourcesList.forEach((resource, index) => {
              console.log(`Resource ${index}:`, resource.title, 'Status:', resource.status);
            });
            setMyResources(resourcesList);
          }
        }
      } catch (error) {
        console.error('Failed to load user data:', error);
      } finally {
        setLoading(false);
      }
    };

    if (user?.userId) {
      loadUserData();
    }
  }, [user]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      const userId = parseInt(user.userId);
      console.log('Converted userId:', userId, 'Type:', typeof userId);
      await updateUserProfile(userId, {
        username: formData.username,
        bio: formData.bio,
        avatar: formData.avatar
      });
      alert('Profile updated successfully!');
      setIsEditing(false);
      if (user) {
        user.username = formData.username;
      }
    } catch (error) {
      console.error('Update failed:', error);
      if (error.message && error.message.includes('username already exists')) {
        setModalMessage('This username is already taken. Please choose another.');
        setShowModal(true);
      } else {
        alert('Update failed: ' + error.message);
      }
    }
  };

  const handleViewResource = (resource) => {
    if (resource.status === 'pending') {
      setModalTitle('Resource Under Review');
      setModalMessage('This resource is under review and cannot be viewed yet.');
      setModalTime('');
      setShowModal(true);
    } else if (resource.status === 'rejected') {
      setModalTitle('Resource Rejected');
      setModalMessage(`This resource was rejected. Reason: ${resource.rejection_reason || 'None'}`);
      setModalTime('');
      setShowModal(true);
    } else if (resource.status === 'deleted') {
      setModalTitle('Resource Deleted');
      setModalMessage(`This resource has been deleted. Reason: ${resource.deletion_reason || 'None'}`);
      setModalTime(resource.deleted_at ? formatDate(resource.deleted_at) : 'Unknown');
      setShowModal(true);
    } else {
      window.location.href = `/resource/${resource.resource_id}`;
    }
  };

  const closeModal = () => {
    setShowModal(false);
    setModalMessage('');
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Unknown date';
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return 'Unknown date';
      return date.toLocaleDateString('en-US');
    } catch (error) {
      return 'Unknown date';
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="profile-page">
        <div className="auth-required">
          <i className="bi bi-exclamation-triangle"></i>
          <h2>Please Login</h2>
          <p>Login to view your profile</p>
          <a href="/auth/login" className="btn btn-primary">
            Login Now
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="profile-page">
      <div className="page-header">
        <h2 className="page-title">
          <i className="bi bi-person-circle"></i> My Profile
        </h2>
        <p className="page-subtitle">Manage your account and resources</p>
      </div>

      <div className="profile-content">
        <div className="profile-sidebar">
          <div className="user-card">
            <div className="user-avatar">
              <i className="bi bi-person-circle"></i>
            </div>
            <h3 className="user-name">{user?.username}</h3>
            <p className="user-email">{user?.email}</p>
            <div className="user-stats">
              <div className="stat-item">
                <div className="stat-value">{stats.uploads}</div>
                <div className="stat-label">Uploads</div>
              </div>
              <div className="stat-item">
                <div className="stat-value">{stats.downloads}</div>
                <div className="stat-label">Downloads</div>
              </div>
              <div className="stat-item">
                <div className="stat-value">{stats.comments}</div>
                <div className="stat-label">Comments</div>
              </div>
              <div className="stat-item">
                <div className="stat-value">{stats.likes}</div>
                <div className="stat-label">Likes</div>
              </div>
            </div>
          </div>
        </div>

        <div className="profile-main">
          <div className="card mb-4">
            <div className="card-header">
              <h4 className="card-title">
                <i className="bi bi-person-lines-fill"></i> Profile Information
              </h4>
              <button
                className="btn btn-sm btn-outline-primary"
                onClick={() => setIsEditing(!isEditing)}
              >
                <i className={`bi bi-${isEditing ? 'x' : 'pencil'}`}></i>
                {isEditing ? 'Cancel' : 'Edit'}
              </button>
            </div>
            <div className="card-body">
              <form onSubmit={handleSubmit}>
                <div className="row">
                  <div className="col-md-6">
                    <div className="form-group">
                      <label htmlFor="username" className="form-label">Username</label>
                      <input
                        type="text"
                        id="username"
                        name="username"
                        className="form-control"
                        value={formData.username}
                        onChange={handleChange}
                        disabled={!isEditing}
                      />
                    </div>
                  </div>
                  <div className="col-md-6">
                    <div className="form-group">
                      <label htmlFor="email" className="form-label">Email</label>
                      <input
                        type="email"
                        id="email"
                        name="email"
                        className="form-control"
                        value={formData.email}
                        onChange={handleChange}
                        disabled={true}
                      />
                      <small className="text-muted">Email cannot be changed</small>
                    </div>
                  </div>
                  <div className="col-12">
                    <div className="form-group">
                      <label htmlFor="bio" className="form-label">Bio</label>
                      <textarea
                        id="bio"
                        name="bio"
                        className="form-control"
                        rows="3"
                        placeholder="Tell us about yourself..."
                        value={formData.bio}
                        onChange={handleChange}
                        disabled={!isEditing}
                      ></textarea>
                    </div>
                  </div>
                </div>
                {isEditing && (
                  <div className="form-actions">
                    <button type="submit" className="btn btn-primary">
                      <i className="bi bi-check-lg"></i> Save Changes
                    </button>
                  </div>
                )}
              </form>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h4 className="card-title">
                <i className="bi bi-box-seam"></i> My Resources
              </h4>
              <a href="/upload" className="btn btn-sm btn-outline-primary">
                <i className="bi bi-plus"></i> Upload New Resource
              </a>
            </div>
            <div className="card-body">
              {loading ? (
                <div className="text-center text-muted py-4">
                  <i className="bi bi-hourglass-split"></i> Loading...
                </div>
              ) : myResources.length > 0 ? (
                <div className="resources-list">
                  {myResources.map((resource) => {
                    console.log(`Rendering resource: ${resource.title}, Status: ${resource.status}, Delete reason: ${resource.deletion_reason}`);
                    return (
                      <div key={resource.resource_id} className={`resource-item ${resource.status === 'deleted' ? 'deleted-resource' : ''} ${resource.status === 'pending' ? 'pending-resource' : ''} ${resource.status === 'rejected' ? 'rejected-resource' : ''}`}>
                        <div className="resource-info">
                          <h5 className="resource-title">
                            {resource.title}
                            {resource.status === 'pending' && (
                              <span className="badge bg-warning ms-2">
                                <i className="bi bi-hourglass-split"></i> Pending
                              </span>
                            )}
                            {resource.status === 'rejected' && (
                              <span className="badge bg-danger ms-2">
                                <i className="bi bi-x-circle"></i> Rejected
                              </span>
                            )}
                            {resource.status === 'deleted' && (
                            <span className="badge bg-danger ms-2">
                              <i className="bi bi-trash"></i> Deleted
                            </span>
                          )}
                        </h5>
                        {resource.status === 'rejected' ? (
                          <div className="resource-meta mt-2">
                            <span>
                              <i className="bi bi-download"></i> {resource.download_count || 0} downloads
                            </span>
                            <span className="ms-3">
                              <i className="bi bi-calendar"></i> {formatDate(resource.upload_date)}
                            </span>
                            <span className="ms-3 text-danger" title={resource.rejection_reason || 'None'}>
                              <i className="bi bi-exclamation-triangle"></i> {resource.rejection_reason ? resource.rejection_reason : 'None'}
                            </span>
                          </div>
                        ) : resource.status === 'deleted' ? (
                          <div className="resource-meta mt-2">
                            <span>
                              <i className="bi bi-download"></i> {resource.download_count || 0} downloads
                            </span>
                            <span className="ms-3">
                              <i className="bi bi-calendar"></i> {formatDate(resource.upload_date)}
                            </span>
                            <span className="ms-3 text-danger" title={resource.deletion_reason || 'None'}>
                              <i className="bi bi-exclamation-triangle"></i> {resource.deletion_reason ? resource.deletion_reason : 'None'}
                            </span>
                          </div>
                        ) : (
                          <div className="resource-meta mt-2">
                            <span>
                              <i className="bi bi-download"></i> {resource.download_count || 0} downloads
                            </span>
                            <span className="ms-3">
                              <i className="bi bi-calendar"></i> {formatDate(resource.upload_date)}
                            </span>
                          </div>
                        )}
                      </div>
                      <div className="resource-actions">
                        {resource.status === 'pending' || resource.status === 'rejected' || resource.status === 'deleted' ? (
                          <button
                            onClick={() => handleViewResource(resource)}
                            className="btn btn-sm btn-outline-secondary"
                          >
                            <i className="bi bi-eye"></i> View
                          </button>
                        ) : (
                          <a href={`/resource/${resource.resource_id}`} className="btn btn-sm btn-outline-primary">
                            <i className="bi bi-eye"></i> View
                          </a>
                        )}
                      </div>
                    </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center text-muted py-4">
                  <i className="bi bi-inbox"></i>
                  <p>No resources yet</p>
                  <a href="/upload" className="btn btn-sm btn-primary mt-2">
                    <i className="bi bi-plus"></i> Upload Your First Resource
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <footer className="site-footer">
        <div className="container">
          <div className="footer-content">
            <div className="footer-section">
              <h4>
                <i className="bi bi-shield-lock"></i> BUFF Unlimited
              </h4>
              <p>Free shared resources, unlimited download speed</p>
            </div>
            <div className="footer-section">
              <h4>Quick Links</h4>
              <ul>
                <li><a href="/">Home</a></li>
                <li><a href="/upload">Upload Resource</a></li>
                <li><a href="/profile">Profile</a></li>
              </ul>
            </div>
            <div className="footer-section">
              <h4>Contact Us</h4>
              <ul>
                <li><i className="bi bi-envelope"></i> support@buff.com</li>
                <li><i className="bi bi-telegram"></i> @BUFF Unlimited</li>
              </ul>
            </div>
          </div>
          <div className="footer-bottom">
            <p>&copy; 2026 BUFF Unlimited. All rights reserved.</p>
          </div>
        </div>
      </footer>

      {showModal && (
        <div className="modal fade show d-block" tabIndex="-1" role="dialog" onClick={closeModal}>
          <div className="modal-dialog modal-dialog-centered" role="document" onClick={(e) => e.stopPropagation()}>
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">
                  <i className="bi bi-exclamation-triangle text-warning"></i> {modalTitle || 'Notice'}
                </h5>
              </div>
              <div className="modal-body">
                <p className="mb-3">{modalMessage}</p>
                {modalTime && (
                  <div className="alert alert-info mb-0">
                    <small>
                      <i className="bi bi-clock"></i> {modalTime}
                    </small>
                  </div>
                )}
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-primary" onClick={closeModal}>
                  <i className="bi bi-check-lg"></i> Confirm
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Profile;
