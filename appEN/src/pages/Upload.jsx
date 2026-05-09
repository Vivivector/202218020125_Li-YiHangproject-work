import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { uploadResourceFile } from '../api/resource';

/**
 * Resource upload page component
 * Supports file upload, tag addition, and resource information entry
 */
const Upload = () => {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: '',
    tags: [],
    downloadLinks: [{ name: '', url: '' }]
  });
  const [tagInput, setTagInput] = useState('');
  const [progress, setProgress] = useState(0);
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [showSuccessToast, setShowSuccessToast] = useState(false);
  const [hasFile, setHasFile] = useState(false);

  const categories = [
    { value: 'games', label: 'Games' },
    { value: 'tools', label: 'Software Tools' },
    { value: 'media', label: 'Audio & Video' },
    { value: 'documents', label: 'Documents' },
    { value: 'other', label: 'Other' }
  ];

  if (!isAuthenticated) {
    return (
      <div className="upload-page">
        <div className="auth-required">
          <i className="bi bi-exclamation-triangle"></i>
          <h2>Please Login</h2>
          <p>Login to upload resources</p>
          <button
            className="btn btn-primary"
            onClick={() => navigate('/auth/login')}
          >
            Login Now
          </button>
        </div>
      </div>
    );
  }

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleAddTag = (e) => {
    e.preventDefault();
    if (tagInput.trim() && !formData.tags.includes(tagInput.trim())) {
      setFormData(prev => ({
        ...prev,
        tags: [...prev.tags, tagInput.trim()]
      }));
      setTagInput('');
    }
  };

  const handleRemoveTag = (tagToRemove) => {
    setFormData(prev => ({
      ...prev,
      tags: prev.tags.filter(tag => tag !== tagToRemove)
    }));
  };

  const handleAddDownloadLink = () => {
    setFormData(prev => ({
      ...prev,
      downloadLinks: [...prev.downloadLinks, { name: '', url: '' }]
    }));
  };

  const handleUpdateDownloadLink = (index, field, value) => {
    const newLinks = [...formData.downloadLinks];
    newLinks[index][field] = value;
    setFormData(prev => ({
      ...prev,
      downloadLinks: newLinks
    }));
  };

  const handleRemoveDownloadLink = (index) => {
    if (formData.downloadLinks.length > 1) {
      setFormData(prev => ({
        ...prev,
        downloadLinks: prev.downloadLinks.filter((_, i) => i !== index)
      }));
    }
  };

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files);
    setSelectedFiles(files);
    setHasFile(files.length > 0);
  };

  const handleRemoveFile = (index) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (selectedFiles.length === 0) {
      alert('Please select files to upload');
      return;
    }

    setLoading(true);
    setProgress(0);

    try {
      const formDataObj = new FormData();
      formDataObj.append('title', formData.title);
      formDataObj.append('description', formData.description);
      formDataObj.append('category', formData.category);
      formDataObj.append('tags', formData.tags.join(','));
      formDataObj.append('download_links', JSON.stringify(formData.downloadLinks.map(link => ({
        platform: link.name,
        url: link.url
      }))));
      formDataObj.append('file', selectedFiles[0]);

      const xhr = new XMLHttpRequest();
      xhr.upload.addEventListener('progress', (e) => {
        if (e.lengthComputable) {
          const percentComplete = (e.loaded / e.total) * 100;
          setProgress(Math.round(percentComplete));
        }
      });

      const token = localStorage.getItem('token');
      const response = await fetch('/api/v1/resources/upload', {
        method: 'POST',
        headers: {
          'Authorization': token ? `Bearer ${token}` : ''
        },
        body: formDataObj
      });

      const result = await response.json();

      if (result.code === 200) {
        setProgress(100);
        setShowSuccessToast(true);
        setTimeout(() => {
          navigate('/profile');
        }, 2000);
      } else {
        throw new Error(result.message || 'Upload failed');
      }
    } catch (error) {
      console.error('Upload failed:', error);
      alert('Upload failed: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="upload-page">
      <div className="page-header">
        <h2 className="page-title">
          <i className="bi bi-cloud-upload"></i> Upload Resource
        </h2>
        <p className="page-subtitle">Share your game resources and grow together</p>
      </div>

      <form onSubmit={handleSubmit} className="upload-form">
        <div className="upload-section">
          <h3>Basic Information</h3>

          <div className="form-group">
            <label htmlFor="title" className="form-label">
              Resource Title <span className="required">*</span>
            </label>
            <input
              type="text"
              id="title"
              name="title"
              className="form-control"
              placeholder="Enter resource title"
              value={formData.title}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="description" className="form-label">
              Description <span className="required">*</span>
            </label>
            <textarea
              id="description"
              name="description"
              className="form-control"
              rows="4"
              placeholder="Describe the resource in detail"
              value={formData.description}
              onChange={handleChange}
              required
            ></textarea>
          </div>

          <div className="form-group">
            <label htmlFor="category" className="form-label">
              Category <span className="required">*</span>
            </label>
            <select
              id="category"
              name="category"
              className="form-select"
              value={formData.category}
              onChange={handleChange}
              required
            >
              <option value="">Select category</option>
              {categories.map(cat => (
                <option key={cat.value} value={cat.value}>{cat.label}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="upload-section">
          <h3>Tags</h3>
          <div className="form-group">
            <div className="tag-input-group">
              <input
                type="text"
                className="form-control"
                placeholder="Enter tag and press Enter to add"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyPress={(e) => {
                  if (e.key === 'Enter') {
                    handleAddTag(e);
                  }
                }}
              />
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleAddTag}
              >
                Add
              </button>
            </div>

            <div className="tags-container mt-2">
              {formData.tags.map((tag, index) => (
                <span key={index} className="tag-badge">
                  {tag}
                  <button
                    type="button"
                    className="btn-close"
                    onClick={() => handleRemoveTag(tag)}
                  ></button>
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="upload-section">
          <h3>Download Links</h3>
          {formData.downloadLinks.map((link, index) => (
            <div key={index} className="download-link-group mb-2">
              <div className="row">
                <div className="col-md-4">
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Platform name (e.g., Google Drive)"
                    value={link.name}
                    onChange={(e) => handleUpdateDownloadLink(index, 'name', e.target.value)}
                  />
                </div>
                <div className="col-md-6">
                  <input
                    type="url"
                    className="form-control"
                    placeholder="Download link"
                    value={link.url}
                    onChange={(e) => handleUpdateDownloadLink(index, 'url', e.target.value)}
                  />
                </div>
                <div className="col-md-2">
                  <button
                    type="button"
                    className="btn btn-danger w-100"
                    onClick={() => handleRemoveDownloadLink(index)}
                    disabled={formData.downloadLinks.length === 1}
                  >
                    <i className="bi bi-trash"></i>
                  </button>
                </div>
              </div>
            </div>
          ))}
          <button
            type="button"
            className="btn btn-outline-primary"
            onClick={handleAddDownloadLink}
          >
            <i className="bi bi-plus"></i> Add Download Link
          </button>
        </div>

        <div className="upload-section">
          <h3>Upload File (Optional)</h3>
          <div className="card border-dashed">
            <div className="card-body text-center p-4">
              <div className="mb-3">
                <i className="bi bi-cloud-upload display-4 text-primary"></i>
              </div>
              <label htmlFor="file" className="form-label d-block mb-3 file-upload-label">
                <h5 className="mb-1">Click or drag files here</h5>
                <small className="text-muted">Support multiple files upload</small>
              </label>
              <input
                type="file"
                id="file"
                className="form-control file-input-hidden"
                multiple
                onChange={handleFileChange}
              />
              <button
                type="button"
                className="btn btn-outline-primary btn-lg"
                onClick={() => document.getElementById('file').click()}
              >
                <i className="bi bi-folder2-open"></i> Select Files
              </button>
              <p className="text-muted mt-3 mb-0">
                <i className="bi bi-info-circle"></i> You can upload files directly or just provide download links
              </p>
            </div>
          </div>

          {selectedFiles.length > 0 && (
            <div className="selected-files-list mt-3">
              <h5 className="mb-3">
                <i className="bi bi-file-earmark-check text-success"></i> {selectedFiles.length} file(s) selected
              </h5>
              {selectedFiles.map((file, index) => (
                <div key={index} className="selected-file-item">
                  <div className="file-info">
                    <i className="bi bi-file-earmark"></i>
                    <span className="file-name">{file.name}</span>
                    <span className="file-size">({(file.size / 1024 / 1024).toFixed(2)} MB)</span>
                  </div>
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-danger"
                    onClick={() => handleRemoveFile(index)}
                  >
                    <i className="bi bi-x"></i>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {loading && (
          <div className="upload-progress">
            <div className="progress">
              <div
                className="progress-bar progress-bar-striped progress-bar-animated"
                style={{ width: `${progress}%` }}
              >
                {progress}%
              </div>
            </div>
          </div>
        )}

        <div className="form-actions">
          <button
            type="submit"
            className="btn btn-primary btn-lg"
            disabled={!hasFile || loading}
          >
            {loading ? (
              <>
                <span className="spinner-border spinner-border-sm me-2"></span>
                Uploading...
              </>
            ) : (
              <>
                <i className="bi bi-cloud-upload"></i> Submit Resource
              </>
            )}
          </button>
        </div>
      </form>

      {showSuccessToast && (
        <div className="toast-notification success slide-in-right">
          <div className="toast-content">
            <i className="bi bi-check-circle-fill text-success"></i>
            <div className="toast-message">
              <h5>Upload Successful</h5>
              <p>Resource submitted, waiting for admin review</p>
              <small>Redirecting to profile...</small>
            </div>
          </div>
        </div>
      )}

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
    </div>
  );
};

export default Upload;
