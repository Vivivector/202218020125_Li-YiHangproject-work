import React, { useState } from 'react';

const AdminDashboard = () => {
  const [pendingResources] = useState([
    {
      id: 1,
      title: '极品飞车 23',
      uploader: 'user123',
      uploadDate: '2026-04-01',
      size: '35.2 GB',
      status: 'pending',
      description: '极品飞车系列最新作品'
    },
    {
      id: 2,
      title: 'FIFA 24 汉化补丁',
      uploader: 'gamefan',
      uploadDate: '2026-03-31',
      size: '256 MB',
      status: 'pending',
      description: 'FIFA 24 官方汉化补丁'
    },
    {
      id: 3,
      title: '我的世界光影包',
      uploader: 'mcbuilder',
      uploadDate: '2026-03-30',
      size: '1.2 GB',
      status: 'pending',
      description: '超清真实光影效果包'
    },
    {
      id: 4,
      title: '塞尔达传说修改器',
      uploader: 'trainer_pro',
      uploadDate: '2026-03-29',
      size: '15 MB',
      status: 'pending',
      description: '功能齐全的游戏修改器'
    },
    {
      id: 5,
      title: '辐射 4 材质包',
      uploader: 'modmaster',
      uploadDate: '2026-03-28',
      size: '8.5 GB',
      status: 'pending',
      description: '4K 高清材质增强包'
    }
  ]);

  const [stats] = useState({
    totalResources: 128,
    pendingReview: 5,
    approved: 120,
    rejected: 3,
    totalDownloads: 45678,
    activeUsers: 892
  });

  const handleApprove = (id) => {
    alert(`已批准资源 ID: ${id}`);
  };

  const handleReject = (id) => {
    alert(`已拒绝资源 ID: ${id}`);
  };

  const getStatusBadge = (status) => {
    const badges = {
      'pending': 'bg-warning',
      'approved': 'bg-success',
      'rejected': 'bg-danger'
    };
    return badges[status] || 'bg-secondary';
  };

  const getStatusText = (status) => {
    const texts = {
      'pending': '待审核',
      'approved': '已通过',
      'rejected': '已拒绝'
    };
    return texts[status] || '未知';
  };

  return (
    <div className="dashboard-page">
      <div className="page-header">
        <h2 className="page-title">🛡️ 管理员仪表盘</h2>
        <p className="page-subtitle">管理后台和资源审核系统</p>
      </div>

      {/* 统计卡片 */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon">📦</div>
          <div className="stat-content">
            <h3 className="stat-value">{stats.totalResources}</h3>
            <p className="stat-label">总资源数</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">⏳</div>
          <div className="stat-content">
            <h3 className="stat-value">{stats.pendingReview}</h3>
            <p className="stat-label">待审核</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">✅</div>
          <div className="stat-content">
            <h3 className="stat-value">{stats.approved}</h3>
            <p className="stat-label">已通过</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">⬇️</div>
          <div className="stat-content">
            <h3 className="stat-value">{stats.totalDownloads.toLocaleString()}</h3>
            <p className="stat-label">总下载量</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">👥</div>
          <div className="stat-content">
            <h3 className="stat-value">{stats.activeUsers}</h3>
            <p className="stat-label">活跃用户</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">❌</div>
          <div className="stat-content">
            <h3 className="stat-value">{stats.rejected}</h3>
            <p className="stat-label">已拒绝</p>
          </div>
        </div>
      </div>

      {/* 待审核资源列表 */}
      <div className="section">
        <h3 className="section-title">待审核资源</h3>
        <div className="resources-table">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>资源名称</th>
                <th>上传者</th>
                <th>大小</th>
                <th>上传日期</th>
                <th>状态</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {pendingResources.map((resource) => (
                <tr key={resource.id}>
                  <td>#{resource.id}</td>
                  <td>
                    <div className="resource-name">
                      <strong>{resource.title}</strong>
                      <p className="resource-desc">{resource.description}</p>
                    </div>
                  </td>
                  <td>{resource.uploader}</td>
                  <td>{resource.size}</td>
                  <td>{resource.uploadDate}</td>
                  <td>
                    <span className={`status-badge ${getStatusBadge(resource.status)}`}>
                      {getStatusText(resource.status)}
                    </span>
                  </td>
                  <td>
                    <div className="action-buttons">
                      <button 
                        className="btn btn-approve"
                        onClick={() => handleApprove(resource.id)}
                      >
                        ✓ 通过
                      </button>
                      <button 
                        className="btn btn-reject"
                        onClick={() => handleReject(resource.id)}
                      >
                        ✗ 拒绝
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
