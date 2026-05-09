import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { getResources } from '../api/resource';

/**
 * Homepage component
 * Implements resource search, category filtering, and resource list display
 */
const Home = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [sortBy, setSortBy] = useState('latest');
  const [resources, setResources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Category mapping
  const categoryMap = {
    'games': 'Games',
    'tools': 'Software Tools',
    'media': 'Audio & Video',
    'documents': 'Documents',
    'other': 'Other'
  };

  /**
   * Format date
   */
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

  // 加载资源列表
  useEffect(() => {
    const loadResources = async () => {
      try {
        setLoading(true);
        const params = {
          page: currentPage,
          limit: 20
        };
        
        if (searchTerm) {
          params.keyword = searchTerm;
        }
        
        if (selectedCategory !== 'all') {
          params.category = selectedCategory;
        }
        
        params.sortBy = sortBy;
        
        const response = await getResources(params);
        if (response.code === 200) {
          setResources(response.data.list || []);
          setTotalPages(response.data.pagination?.totalPages || 1);
        }
      } catch (error) {
        console.error('Failed to load resources:', error);
        setResources([]);
      } finally {
        setLoading(false);
      }
    };

    loadResources();
  }, [currentPage, searchTerm, selectedCategory, sortBy]);

  // 监听搜索事件
  useEffect(() => {
    const handleSearchEvent = (event) => {
      setSearchTerm(event.detail);
      setCurrentPage(1); // Reset to first page
    };

    window.addEventListener('search', handleSearchEvent);

    return () => {
      window.removeEventListener('search', handleSearchEvent);
    };
  }, []);

  // 监听路由跳转带来的搜索参数
  useEffect(() => {
    // If navigating from another page with search parameters
    const searchParams = new URLSearchParams(window.location.search);
    const keyword = searchParams.get('q');
    if (keyword) {
      setSearchTerm(keyword);
      setCurrentPage(1);
    }
  }, []);

  // Handle pagination
  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setCurrentPage(newPage);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // Category list
  const categories = [
    { id: 'all', name: 'All Categories', icon: 'bi-grid' },
    { id: 'games', name: 'Games', icon: 'bi-joystick' },
    { id: 'tools', name: 'Software Tools', icon: 'bi-tools' },
    { id: 'media', name: 'Audio & Video', icon: 'bi-music-note-beamed' },
    { id: 'documents', name: 'Documents', icon: 'bi-file-text' }
  ];

  // Filter and sort resources (backend handles search and category, only sorting needed here)
  const filteredResources = useMemo(() => {
    let result = [...resources];

    // Sorting
    if (sortBy === 'latest') {
      result.sort((a, b) => new Date(b.upload_date) - new Date(a.upload_date));
    } else if (sortBy === 'popular') {
      result.sort((a, b) => b.downloads - a.downloads);
    }

    return result;
  }, [resources, sortBy]);

  return (
    <div className="home-page">
      {/* Category tabs */}
      <div className="category-tabs">
        {categories.map(category => (
          <button
            key={category.id}
            className={`category-tab ${selectedCategory === category.id ? 'active' : ''}`}
            onClick={() => setSelectedCategory(category.id)}
          >
            <i className={`bi ${category.icon}`}></i>
            {category.name}
          </button>
        ))}
      </div>

      {/* Resource list */}
      <div className="resources-grid">
        {searchTerm && (
          <div className="search-results-info mb-3">
            <i className="bi bi-search"></i> Search results: "<strong>{searchTerm}</strong>"
            <button className="btn btn-sm btn-outline-secondary ms-3" onClick={() => setSearchTerm('')}>
              <i className="bi bi-x"></i> Clear
            </button>
          </div>
        )}
        
        {filteredResources.length > 0 ? (
          filteredResources.map((resource) => (
            <div key={resource.resource_id} className={`resource-card ${resource.status === 'pending' ? 'pending-review' : ''}`}>
              <div className="resource-content">
                {resource.status === 'pending' && (
                  <div className="pending-badge">
                    <i className="bi bi-hourglass-split"></i> Pending Review
                  </div>
                )}
                <h3 className="resource-title">{resource.title}</h3>
                <p className="resource-description">{resource.description}</p>
                <div className="resource-meta">
                  <span className="resource-category badge bg-primary">
                    {categoryMap[resource.category] || resource.category}
                  </span>
                  <span className="resource-size">
                    <i className="bi bi-hdd"></i> {resource.size}
                  </span>
                </div>
                <div className="resource-footer">
                  <span className="resource-downloads">
                    <i className="bi bi-download"></i> {resource.downloads}
                  </span>
                  <span className="resource-date">
                    <i className="bi bi-calendar"></i> {formatDate(resource.upload_date)}
                  </span>
                </div>
                <Link to={`/resource/${resource.resource_id}`} className="btn-download">
                  View Details
                </Link>
              </div>
            </div>
          ))
        ) : (
          <div className="no-results">
            <i className="bi bi-inbox"></i>
            <h3>No resources found</h3>
            <p>Try a different keyword</p>
          </div>
        )}
      </div>

      {/* Pagination controls */}
      {totalPages > 1 && (
        <div className="pagination-container mt-4">
          <nav aria-label="Page navigation">
            <ul className="pagination justify-content-center">
              <li className={`page-item ${currentPage === 1 ? 'disabled' : ''}`}>
                <button 
                  className="page-link" 
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={currentPage === 1}
                >
                  <i className="bi bi-chevron-left"></i> Previous
                </button>
              </li>
              
              {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                <li key={page} className={`page-item ${currentPage === page ? 'active' : ''}`}>
                  <button 
                    className="page-link" 
                    onClick={() => handlePageChange(page)}
                  >
                    {page}
                  </button>
                </li>
              ))}
              
              <li className={`page-item ${currentPage === totalPages ? 'disabled' : ''}`}>
                <button 
                  className="page-link" 
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={currentPage === totalPages}
                >
                  Next <i className="bi bi-chevron-right"></i>
                </button>
              </li>
            </ul>
          </nav>
        </div>
      )}

      {/* Footer */}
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

export default Home;
