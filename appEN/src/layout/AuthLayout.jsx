import React from 'react';
import { Outlet } from 'react-router-dom';

/**
 * Authentication page layout component
 * Used for independent layout of login/register pages
 */
const AuthLayout = () => {
  return (
    <div className="auth-layout">
      <div className="auth-container">
        <Outlet />
      </div>
    </div>
  );
};

export default AuthLayout;
