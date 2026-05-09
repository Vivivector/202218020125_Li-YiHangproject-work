import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getDashboardStats, getAllActivities } from '../../api/admin';

const Dashboard = () => {
  const [stats, setStats] = useState({
    totalResources: 0,
    pendingReview: 0,
    approved: 0,
    rejected: 0,
    totalDownloads: 0,
    activeUsers: 0,
    totalComments: 0
  });
  const [growth, setGrowth] = useState({
    resources: 0,
    comments: 0,
    users: 0,
    downloads: 0
  });
  const [recentActivities, setRecentActivities] = useState([]);
  const [todayStats, setTodayStats] = useState({
    resources: 0,
    comments: 0,
    users: 0,
    downloads: 0
  });
  const [loading, setLoading] = useState(true);
  const [showAllModal, setShowAllModal] = useState(false);
  const [allActivities, setAllActivities] = useState([]);

  const getActionText = (type) => {
    const actionMap = {
      'upload': 'uploaded a resource',
      'comment': 'posted a comment',
      'user': 'joined the community',
      'download': 'downloaded a resource'
    };
    return actionMap[type] || 'took an action';
  };

  useEffect(() => {
    const loadStats = async () => {
      try {
        setLoading(true);
        const response = await getDashboardStats();
        console.log('Dashboard API response:', response);
        if (response.code === 200) {
          console.log('Stats data:', response.data.stats);
          setStats({
            totalResources: response.data.stats?.totalResources || 0,
            pendingReview: response.data.stats?.pendingReview || 0,
            approved: response.data.stats?.approved || 0,
            rejected: response.data.stats?.rejected || 0,
            totalDownloads: response.data.stats?.totalDownloads || 0,
            activeUsers: response.data.stats?.activeUsers || 0,
            totalComments: response.data.stats?.totalComments || 0
          });
          setGrowth({
            resources: response.data.stats?.growth?.resources || 0,
            comments: response.data.stats?.growth?.comments || 0,
            users: response.data.stats?.growth?.users || 0,
            downloads: response.data.stats?.growth?.downloads || 0
          });
          setRecentActivities(response.data.activities || []);
          setTodayStats({
            resources: response.data.todayStats?.resources || 0,
            comments: response.data.todayStats?.comments || 0,
            users: response.data.todayStats?.users || 0,
            downloads: response.data.todayStats?.downloads || 0
          });
        }
      } catch (error) {
        console.error('Failed to load dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };

    loadStats();
  }, []);

  const loadAllActivities = async () => {
    try {
      const response = await getAllActivities();
      if (response.code === 200) {
        setAllActivities(response.data.list || []);
      }
    } catch (error) {
      console.error('Failed to load all activities:', error);
    }
  };

  const handleViewAll = () => {
    setShowAllModal(true);
    loadAllActivities();
  };

  return (
    <div className="admin-dashboard">
      <div className="dashboard-header">
        <div>
          <h2 className="dashboard-title">
            <i className="bi bi-speedometer2"></i> Dashboard
          </h2>
          <p className="dashboard-subtitle">Welcome back, Admin - Real-time data overview</p>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card stat-primary">
          <div className="stat-header">
            <div className="stat-icon-wrapper">
              <i className="bi bi-box"></i>
            </div>
          </div>
          <div className="stat-body">
            <h3 className="stat-value">{stats.totalResources}</h3>
            <p className="stat-label">Total Resources</p>
          </div>
          <div className="stat-footer">
            <Link to="/admin/resources" className="stat-link">
              View Details <i className="bi bi-arrow-right"></i>
            </Link>
          </div>
        </div>

        <div className="stat-card stat-warning">
          <div className="stat-header">
            <div className="stat-icon-wrapper">
              <i className="bi bi-clock-history"></i>
            </div>
          </div>
          <div className="stat-body">
            <h3 className="stat-value">{stats.pendingReview}</h3>
            <p className="stat-label">Pending Review</p>
          </div>
          <div className="stat-footer">
            <Link to="/admin/resources" className="stat-link">
              Process Now <i className="bi bi-arrow-right"></i>
            </Link>
          </div>
        </div>

        <div className="stat-card stat-success">
          <div className="stat-header">
            <div className="stat-icon-wrapper">
              <i className="bi bi-check-circle"></i>
            </div>
          </div>
          <div className="stat-body">
            <h3 className="stat-value">{stats.approved}</h3>
            <p className="stat-label">Approved Resources</p>
          </div>
          <div className="stat-footer">
            <Link to="/admin/resources" className="stat-link">
              View Details <i className="bi bi-arrow-right"></i>
            </Link>
          </div>
        </div>

        <div className="stat-card stat-danger">
          <div className="stat-header">
            <div className="stat-icon-wrapper">
              <i className="bi bi-x-circle"></i>
            </div>
          </div>
          <div className="stat-body">
            <h3 className="stat-value">{stats.rejected}</h3>
            <p className="stat-label">Rejected Resources</p>
          </div>
          <div className="stat-footer">
            <Link to="/admin/resources" className="stat-link">
              View Details <i className="bi bi-arrow-right"></i>
            </Link>
          </div>
        </div>

        <div className="stat-card stat-info">
          <div className="stat-header">
            <div className="stat-icon-wrapper">
              <i className="bi bi-download"></i>
            </div>
          </div>
          <div className="stat-body">
            <h3 className="stat-value">{(stats.totalDownloads || 0).toLocaleString()}</h3>
            <p className="stat-label">Total Downloads</p>
          </div>
          <div className="stat-footer">
            <span className="stat-trend">Today: {todayStats.downloads}</span>
          </div>
        </div>

        <div className="stat-card stat-purple">
          <div className="stat-header">
            <div className="stat-icon-wrapper">
              <i className="bi bi-people"></i>
            </div>
          </div>
          <div className="stat-body">
            <h3 className="stat-value">{stats.activeUsers}</h3>
            <p className="stat-label">Active Users</p>
          </div>
          <div className="stat-footer">
            <Link to="/admin/users" className="stat-link">
              User Management <i className="bi bi-arrow-right"></i>
            </Link>
          </div>
        </div>
      </div>

      <div className="dashboard-content">
        <div className="dashboard-row">
          <div className="dashboard-col">
            <div className="card custom-card">
              <div className="card-header">
                <h3 className="card-title">
                  <i className="bi bi-activity"></i> Recent Activities
                </h3>
              </div>
              <div className="card-body">
                <div className="activity-list">
                  {recentActivities.slice(0, 6).map((activity) => (
                    <div key={activity.id} className="activity-item">
                      <div className={`activity-icon ${activity.type}`}>
                        {activity.type === 'upload' && <i className="bi bi-box"></i>}
                        {activity.type === 'comment' && <i className="bi bi-chat"></i>}
                        {activity.type === 'user' && <i className="bi bi-person-plus"></i>}
                        {activity.type === 'download' && <i className="bi bi-download"></i>}
                      </div>
                      <div className="activity-content">
                        <div className="activity-info">
                          <span className="activity-user">{activity.user}</span>
                          <span className="activity-action">{getActionText(activity.type)}</span>
                        </div>
                        <div className="activity-target">{activity.target}</div>
                        <div className="activity-time">{activity.time}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="card-footer">
                <button className="view-all" onClick={handleViewAll}>View All Activities</button>
              </div>
            </div>
          </div>

          <div className="dashboard-col">
            <div className="card custom-card">
              <div className="card-header">
                <h3 className="card-title">
                  <i className="bi bi-graph-up"></i> Statistics
                </h3>
              </div>
              <div className="card-body">
                <div className="stats-list">
                  <div className="stats-item">
                    <div className="stats-label">New Resources Today</div>
                    <div className="stats-value">{todayStats.resources}</div>
                    <div className="stats-bar">
                      <div className="stats-progress" style={{width: `${Math.min(100, (todayStats.resources / 50) * 100)}%`}}></div>
                    </div>
                  </div>
                  <div className="stats-item">
                    <div className="stats-label">Comments Today</div>
                    <div className="stats-value">{todayStats.comments}</div>
                    <div className="stats-bar">
                      <div className="stats-progress" style={{width: `${Math.min(100, (todayStats.comments / 50) * 100)}%`}}></div>
                    </div>
                  </div>
                  <div className="stats-item">
                    <div className="stats-label">New Users Today</div>
                    <div className="stats-value">{todayStats.users}</div>
                    <div className="stats-bar">
                      <div className="stats-progress" style={{width: `${Math.min(100, (todayStats.users / 20) * 100)}%`}}></div>
                    </div>
                  </div>
                  <div className="stats-item">
                    <div className="stats-label">Downloads Today</div>
                    <div className="stats-value">{todayStats.downloads.toLocaleString()}</div>
                    <div className="stats-bar">
                      <div className="stats-progress" style={{width: `${Math.min(100, (todayStats.downloads / 200) * 100)}%`}}></div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="card custom-card mt-3">
              <div className="card-header">
                <h3 className="card-title">
                  <i className="bi bi-lightning"></i> Quick Access
                </h3>
              </div>
              <div className="card-body">
                <div className="quick-links-grid">
                  <Link to="/admin/resources" className="quick-link-item">
                    <div className="quick-link-icon bg-primary">
                      <i className="bi bi-box-seam"></i>
                    </div>
                    <span>Resource Management</span>
                  </Link>
                  <Link to="/admin/users" className="quick-link-item">
                    <div className="quick-link-icon bg-success">
                      <i className="bi bi-people"></i>
                    </div>
                    <span>User Management</span>
                  </Link>
                  <Link to="/admin/comments" className="quick-link-item">
                    <div className="quick-link-icon bg-info">
                      <i className="bi bi-chat-dots"></i>
                    </div>
                    <span>Comment Management</span>
                  </Link>
                  <Link to="/upload" className="quick-link-item">
                    <div className="quick-link-icon bg-warning">
                      <i className="bi bi-upload"></i>
                    </div>
                    <span>Upload Resource</span>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {showAllModal && (
        <div className="modal-overlay" onClick={() => setShowAllModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>All Activities</h3>
              <button className="modal-close" onClick={() => setShowAllModal(false)}>
                <i className="bi bi-x"></i>
              </button>
            </div>
            <div className="modal-body">
              {allActivities.length > 0 ? (
                <div className="activity-list">
                  {allActivities.map((activity) => (
                    <div key={activity.id} className="activity-item">
                      <div className={`activity-icon ${activity.type}`}>
                        {activity.type === 'upload' && <i className="bi bi-box"></i>}
                        {activity.type === 'comment' && <i className="bi bi-chat"></i>}
                        {activity.type === 'user' && <i className="bi bi-person-plus"></i>}
                        {activity.type === 'download' && <i className="bi bi-download"></i>}
                      </div>
                      <div className="activity-content">
                        <div className="activity-info">
                          <span className="activity-user">{activity.user}</span>
                          <span className="activity-action">{getActionText(activity.type)}</span>
                        </div>
                        <div className="activity-target">{activity.target}</div>
                        <div className="activity-time">{activity.time}</div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="empty-state">
                  <i className="bi bi-inbox"></i>
                  <p>No activities yet</p>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowAllModal(false)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
