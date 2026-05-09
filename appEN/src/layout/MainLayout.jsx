import React from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from '../components/Sidebar';

/**
 * Main layout component
 * Contains top navigation bar and search area
 */
const MainLayout = () => {
  return (
    <div className="app-container">
      {/* Top navigation bar and search area */}
      <Sidebar />

      {/* Main content area */}
      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
};

export default MainLayout;
