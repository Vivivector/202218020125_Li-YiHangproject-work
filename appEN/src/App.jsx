import React from 'react';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';

// 导入布局
import MainLayout from './layout/MainLayout';
import AuthLayout from './layout/AuthLayout';
import AdminLayout from './layout/AdminLayout';

// 导入页面
import Home from './pages/Home';
import ResourceDetail from './pages/ResourceDetail';
import Upload from './pages/Upload';
import Profile from './pages/Profile';
import Login from './pages/Login';
import Register from './pages/Register';
import AdminDashboard from './pages/admin/Dashboard';
import AdminResources from './pages/admin/Resources';
import AdminUsers from './pages/admin/Users';
import AdminComments from './pages/admin/Comments';

// 定义路由
const router = createBrowserRouter([
  {
    path: "/",
    element: <MainLayout />,
    children: [
      { index: true, element: <Home /> },
      { path: "resource/:id", element: <ResourceDetail /> },
      { path: "upload", element: <Upload /> },
      { path: "profile", element: <Profile /> },
    ]
  },
  {
    path: "/admin",
    element: <AdminLayout />,
    children: [
      { index: true, element: <AdminDashboard /> },
      { path: "resources", element: <AdminResources /> },
      { path: "users", element: <AdminUsers /> },
      { path: "comments", element: <AdminComments /> },
    ]
  },
  {
    path: "/auth",
    element: <AuthLayout />,
    children: [
      { path: "login", element: <Login /> },
      { path: "register", element: <Register /> },
    ]
  }
]);

function App() {
  return <RouterProvider router={router} />;
}

export default App;
