# 游戏资源共享平台 - 前端

## 目录结构

```
app/
├── public/                    # 静态资源目录
│   └── favicon.svg           # 网站图标
├── src/
│   ├── api/                  # API 接口模块
│   │   ├── ResourceDetail.api.js  # 资源详情 API（兼容旧版）
│   │   ├── admin.js          # 管理后台 API
│   │   ├── auth.js           # 用户认证 API
│   │   ├── index.js          # API 统一导出
│   │   ├── resource.js       # 资源管理 API
│   │   └── user.js           # 用户管理 API
│   ├── assets/               # 静态资源
│   │   ├── ico/
│   │   │   └── buff.svg      # Logo 图标
│   │   ├── imge/
│   │   │   ├── pattern-clound-white.svg  # 云朵背景图案
│   │   │   └── pattern-shape-white.svg   # 几何背景图案
│   │   └── main.css          # 全局样式文件
│   ├── components/           # 通用组件
│   │   └── Sidebar.jsx       # 侧边栏组件
│   ├── context/              # React Context
│   │   └── AuthContext.jsx   # 认证上下文（用户状态管理）
│   ├── layout/               # 布局组件
│   │   ├── AdminLayout.jsx   # 管理后台布局
│   │   ├── AuthLayout.jsx    # 认证页面布局
│   │   └── MainLayout.jsx    # 主页面布局
│   ├── pages/                # 页面组件
│   │   ├── admin/
│   │   │   ├── Comments.jsx  # 评论管理页
│   │   │   ├── Dashboard.jsx # 管理仪表盘
│   │   │   ├── Resources.jsx # 资源管理页
│   │   │   └── Users.jsx     # 用户管理页
│   │   ├── Dashboard.jsx     # 用户仪表盘
│   │   ├── Home.jsx          # 首页
│   │   ├── Login.jsx         # 登录页
│   │   ├── Profile.jsx       # 个人中心
│   │   ├── Register.jsx      # 注册页
│   │   ├── ResourceDetail.jsx # 资源详情页
│   │   └── Upload.jsx        # 上传资源页
│   ├── utils/
│   │   └── api.js            # API 工具函数（请求封装）
│   ├── App.jsx               # 应用入口（路由配置）
│   └── main.jsx              # React 入口文件
├── .gitignore
├── index.html                # HTML 模板
├── package.json              # 项目依赖配置
├── vite.config.js            # Vite 配置文件
└── README.md                 # 项目文档
```



### 前置要求

- **Node.js**: 16.x 或更高版本
- **npm**: 8.x 或更高版本（随 Node.js 一起安装）
- **后端服务**: 需要运行后端 API 服务（http://localhost:8000）

### 1. 安装 Node.js

下载并安装 Node.js：https://nodejs.org/

验证安装：
```bash
node --version
npm --version
```

### 2. 安装依赖

```bash
# 进入项目目录
cd app

# 安装所有依赖（使用国内镜像加速）
npm install --registry=https://registry.npmmirror.com
```

### 3. 配置代理

编辑 `vite.config.js` 文件，确保代理配置正确：

```javascript
server: {
  host: '0.0.0.0',
  port: 5173,
  proxy: {
    '/api/v1': {
      target: 'http://localhost:8000',  // 后端服务地址
      changeOrigin: true,
      secure: false
    }
  }
}
```

### 4. 启动开发服务器

```bash
# 启动开发服务器（自动热重载）
npm run dev
```

服务将在 `http://localhost:5173` 启动。

### 5. 访问应用

打开浏览器访问：http://localhost:5173

## 技术栈

### 核心框架

| 技术 | 版本 | 用途 |
|------|------|------|
| React | 19.2.4 | UI 框架 |
| React Router | 7.13.2 | 路由管理 |
| Vite | 8.0.1 | 构建工具 |

### UI 库

| 技术 | 版本 | 用途 |
|------|------|------|
| Bootstrap | 5.3.8 | CSS 框架 |
| Bootstrap Icons | 1.13.1 | 图标库 |

### 开发工具

| 技术 | 版本 | 用途 |
|------|------|------|
| ESLint | 9.39.4 | 代码检查 |
| @vitejs/plugin-react | 6.0.1 | React 插件 |

## 配置说明

### Vite 配置 (`vite.config.js`)

```javascript
export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',  // 允许局域网访问
    port: 5173,       // 开发服务器端口
    allowedHosts: ['ftwfqh.demo.natool.cn'],  // 允许的域名
    proxy: {
      '/api/v1': {
        target: 'http://localhost:8000',  // 后端 API 地址
        changeOrigin: true,  // 修改请求头中的 Origin
        secure: false  // 允许 HTTPS 代理到 HTTP
      }
    }
  }
})
```

### 环境变量

创建 `.env` 文件（可选）：

```env
# API 基础地址（可选，默认使用代理）
VITE_API_BASE_URL=http://localhost:8000/api/v1

# 应用标题
VITE_APP_TITLE=游戏资源共享平台
```

## API 接口封装

### API 工具函数 (`src/utils/api.js`)

提供统一的 HTTP 请求封装：

```javascript
// GET 请求
import { get } from '../utils/api';
const result = await get('/resources');

// POST 请求
import { post } from '../utils/api';
const result = await post('/resources', data);

// PUT 请求
import { put } from '../utils/api';
const result = await put('/resources/1', data);

// DELETE 请求
import { del } from '../utils/api';
const result = await del('/resources/1');
```

### 认证机制

使用 JWT Token 进行身份验证：

```javascript
// 登录成功后保存 Token
localStorage.setItem('token', token);

// 后续请求自动携带 Token
// api.js 会自动从 localStorage 读取 Token 并添加到 Authorization 头
```

### API 模块划分

1. **auth.js** - 用户认证
   - `login()` - 用户登录
   - `register()` - 用户注册

2. **resource.js** - 资源管理
   - `getResources()` - 获取资源列表
   - `getResourceDetail()` - 获取资源详情
   - `uploadResourceFile()` - 上传资源文件
   - `downloadResource()` - 下载资源
   - `likeResource()` - 点赞资源

3. **user.js** - 用户管理
   - `getProfile()` - 获取个人信息
   - `updateProfile()` - 更新个人信息
   - `changePassword()` - 修改密码

4. **admin.js** - 管理后台
   - `getDashboard()` - 获取仪表盘数据
   - `getResources()` - 资源管理
   - `getUsers()` - 用户管理
   - `getComments()` - 评论管理

## 页面说明

### 公开页面

1. **首页 (`Home.jsx`)**
   - 资源列表展示
   - 搜索和筛选功能
   - 分类过滤

2. **资源详情页 (`ResourceDetail.jsx`)**
   - 资源完整信息
   - 下载链接
   - 评论系统
   - 点赞功能

3. **登录页 (`Login.jsx`)**
   - 用户登录表单
   - Token 存储

4. **注册页 (`Register.jsx`)**
   - 用户注册表单
   - 表单验证

### 用户页面（需登录）

1. **个人中心 (`Profile.jsx`)**
   - 个人资料编辑
   - 我的资源列表
   - 下载记录

2. **上传资源 (`Upload.jsx`)**
   - 文件上传
   - 表单提交
   - 进度条显示

### 管理页面（需管理员权限）

1. **管理仪表盘 (`admin/Dashboard.jsx`)**
   - 数据统计
   - 最新动态

2. **资源管理 (`admin/Resources.jsx`)**
   - 资源列表
   - 审核资源
   - 删除资源

3. **用户管理 (`admin/Users.jsx`)**
   - 用户列表
   - 编辑用户
   - 删除用户

4. **评论管理 (`admin/Comments.jsx`)**
   - 评论列表
   - 删除评论

## 路由配置

### 路由结构 (`App.jsx`)

```javascript
const router = createBrowserRouter([
  {
    path: "/",              // 主布局
    element: <MainLayout />,
    children: [
      { index: true, element: <Home /> },
      { path: "resource/:id", element: <ResourceDetail /> },
      { path: "upload", element: <Upload /> },
      { path: "profile", element: <Profile /> },
    ]
  },
  {
    path: "/admin",         // 管理后台布局
    element: <AdminLayout />,
    children: [
      { index: true, element: <AdminDashboard /> },
      { path: "resources", element: <AdminResources /> },
      { path: "users", element: <AdminUsers /> },
      { path: "comments", element: <AdminComments /> },
    ]
  },
  {
    path: "/auth",          // 认证页面布局
    element: <AuthLayout />,
    children: [
      { path: "login", element: <Login /> },
      { path: "register", element: <Register /> },
    ]
  }
]);
```

### 认证守卫

使用 `AuthContext` 管理用户认证状态：

```javascript
// src/context/AuthContext.jsx
import { useAuth } from './context/AuthContext';

function ProtectedComponent() {
  const { user, loading } = useAuth();
  
  if (loading) return <div>加载中...</div>;
  if (!user) return <Navigate to="/auth/login" />;
  
  return <div>受保护的内容</div>;
}
```
## 常见问题

### 1. 开发服务器启动失败

**错误**: `Error: listen EADDRINUSE: address already in use :::5173`

**解决方案**:
```bash
# Windows: 查找并终止占用端口的进程
netstat -ano | findstr :5173
taskkill /PID <PID> /F

# macOS/Linux
lsof -i :5173
kill -9 <PID>
```

### 2. 后端 API 请求失败

**错误**: `Network Error` 或 `404 Not Found`

**解决方案**:
- 确保后端服务正在运行（http://localhost:8000）
- 检查 `vite.config.js` 中的代理配置
- 确认 CORS 配置正确

### 3. 页面刷新后 404

**问题**: SPA 路由在刷新后出现 404

**解决方案**:
- 配置 Web 服务器将所有路由重定向到 `index.html`
- 使用 Hash 路由模式（不推荐）

### 4. Token 失效

**问题**: 登录后 Token 过期

**解决方案**:
- 检查 Token 有效期（默认 7 天）
- 实现 Token 刷新机制
- 清除 localStorage 重新登录

### 5. 文件上传失败

**错误**: `请求体太大` 或 `文件类型不允许`

**解决方案**:
- 检查文件大小是否超过 100MB 限制
- 确认文件类型在允许列表中
- 检查后端上传目录权限

## 开发规范

### 代码风格

- 使用 ES6+ 语法
- 使用函数组件和 Hooks
- 组件文件使用 PascalCase 命名
- 工具函数使用 camelCase 命名

### 组件结构

```jsx
import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

/**
 * 组件文档注释
 * @param {Object} props - 组件属性
 */
function MyComponent({ title, onAction }) {
  // 状态管理
  const [data, setData] = useState(null);
  
  // 生命周期
  useEffect(() => {
    // 副作用处理
  }, []);
  
  // 事件处理
  const handleClick = () => {
    onAction();
  };
  
  return (
    <div className="my-component">
      <h1>{title}</h1>
    </div>
  );
}

export default MyComponent;
```

### Git 提交规范

```bash
feat: 新功能
fix: 修复 bug
docs: 文档更新
style: 代码格式调整
refactor: 重构代码
test: 测试相关
chore: 构建/工具链相关
```

## 参考资料

- [React 官方文档](https://react.dev/)
- [React Router 文档](https://reactrouter.com/)
- [Vite 文档](https://vitejs.dev/)
- [Bootstrap 文档](https://getbootstrap.com/)
- [Bootstrap Icons](https://icons.getbootstrap.com/)
