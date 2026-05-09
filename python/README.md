
## 目录结构

```
python/
├── api/                        # API 路由模块
│   ├── __init__.py
│   └── routes/                 # 路由文件
│       ├── __init__.py
│       ├── admin.py           # 管理后台 API
│       ├── auth.py            # 用户认证 API
│       ├── comments.py        # 评论管理 API
│       ├── resources.py       # 资源管理 API
│       └── users.py           # 用户管理 API
├── core/                       # 核心功能模块
│   ├── __init__.py
│   ├── config.py              # 应用配置
│   ├── database.py            # 数据库连接
│   ├── dependencies.py        # 依赖注入
│   └── security.py            # 安全认证
├── models/                     # 数据模型
│   ├── __init__.py
│   └── models.py              # SQLAlchemy ORM 模型
├── schemas/                    # 数据验证
│   ├── __init__.py
│   └── schemas.py             # Pydantic 模型
├── uploads/                    # 上传文件存储目录
│   └── resources/             # 资源文件（按分类存储）
│       ├── documents/
│       ├── games/
│       ├── media/
│       ├── tools/
│       └── other/
├── .env                        # 环境配置文件
├── init_database.sql           # 数据库初始化脚本
├── main.py                     # 应用入口
├── requirements.txt            # Python 依赖
└── README.md                   # 项目文档
```


### 核心依赖

| 包名 | 版本 | 用途 |
|------|------|------|
| fastapi | 0.115.0 | Web 框架 |
| uvicorn | 0.30.0 | ASGI 服务器 |
| sqlalchemy | 2.0.31 | ORM 框架 |
| pymysql | 1.1.1 | MySQL 驱动 |
| pydantic | 2.8.2 | 数据验证 |

### 认证相关

| 包名 | 版本 | 用途 |
|------|------|------|
| python-jose | 3.3.0 | JWT 令牌生成和验证 |
| passlib | 1.7.4 | 密码加密 |

### 工具库

| 包名 | 版本 | 用途 |
|------|------|------|
| python-multipart | 0.0.9 | 文件上传支持 |
| python-dateutil | 2.9.0 | 日期处理 |
| pydantic-settings | 2.4.0 | 配置管理 |



```python
DATABASE_URL=mysql+pymysql://用户名：密码@主机：端口/数据库名
```

示例：
```env
DATABASE_URL=mysql+pymysql://root:123456@localhost:3306/game_resource_db
```

### JWT 配置

```python
SECRET_KEY=your-secret-key-change-this-in-production-2026
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=10080  # 7 天
```

**安全提示**：生产环境必须修改 `SECRET_KEY`，建议使用：
```python
import secrets
print(secrets.token_urlsafe(32))
```

### 文件上传配置

```python
UPLOAD_DIR=./uploads              # 上传根目录
MAX_UPLOAD_SIZE=104857600         # 100MB 限制
```

### 允许的文件类型

```python
ALLOWED_EXTENSIONS = {
    'documents': ['.pdf', '.doc', '.docx', '.txt', '.zip', '.rar', '.7z'],
    'games': ['.exe', '.apk', '.iso', '.zip', '.rar'],
    'tools': ['.exe', '.msi', '.zip', '.rar'],
    'media': ['.mp3', '.mp4', '.avi', '.mkv', '.wav', '.flac', '.zip', '.rar'],
    'other': ['.zip', '.rar', '.7z', '.pdf']
}
```

## 📡 API 接口

### 接口分类

1. **认证接口** (`/api/v1/auth`)
   - `POST /register` - 用户注册
   - `POST /login` - 用户登录

2. **用户接口** (`/api/v1/users`)
   - `GET /profile` - 获取个人信息
   - `PUT /profile` - 更新个人信息
   - `POST /change-password` - 修改密码

3. **资源接口** (`/api/v1/resources`)
   - `GET /` - 获取资源列表
   - `GET /{resource_id}` - 获取资源详情
   - `POST /upload` - 上传资源
   - `GET /download/{resource_id}` - 下载资源
   - `POST /{resource_id}/like` - 点赞资源

4. **评论接口** (`/api/v1`)
   - `GET /comments/{resource_id}` - 获取评论列表
   - `POST /comments` - 发表评论
   - `PUT /comments/{comment_id}` - 更新评论
   - `DELETE /comments/{comment_id}` - 删除评论

5. **管理接口** (`/api/v1/admin`)
   - `GET /dashboard` - 仪表盘数据
   - `GET /users` - 用户管理
   - `GET /resources` - 资源管理
   - `PUT /resources/{id}/status` - 审核资源
   - `DELETE /resources/{id}` - 删除资源

### 认证机制

使用 JWT (JSON Web Token) 进行身份验证：

1. 用户登录后获取 `access_token`
2. 请求需要认证的接口时，在 Header 中添加：
   ```
   Authorization: Bearer <access_token>
   ```

## 数据库设计

### 核心表结构

1. **users** - 用户表
2. **resources** - 资源表
3. **resource_tags** - 资源标签表
4. **resource_download_links** - 资源下载链接表
5. **comments** - 评论表
6. **comment_replies** - 评论回复表
7. **resource_likes** - 资源点赞表
8. **download_records** - 下载记录表
9. **resource_deletions** - 资源删除记录表
10. **admin_logs** - 管理员操作日志表

详见：[init_database.sql](init_database.sql)

## 安全特性

- **密码加密**: 使用 bcrypt 进行密码哈希
- **JWT 认证**: 基于 Token 的身份验证
- **CORS 配置**: 跨域请求控制
- **输入验证**: Pydantic 数据验证
- **SQL 注入防护**: SQLAlchemy ORM 参数化查询
- **文件上传限制**: 文件类型和大小验证

## 开发规范

### 代码风格

- 遵循 PEP 8 编码规范
- 使用 Type Hints 类型提示
- 函数和类添加文档字符串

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

## 常见问题

### 1. 数据库连接失败

**错误**: `Can't connect to MySQL server`

**解决方案**:
- 检查 MySQL 服务是否启动
- 验证 `.env` 中的数据库配置
- 确认数据库用户权限

### 2. 模块导入错误

**错误**: `ModuleNotFoundError: No module named 'xxx'`

**解决方案**:
```bash
# 确保已激活虚拟环境
.venv\Scripts\activate  # Windows
source .venv/bin/activate  # macOS/Linux

# 重新安装依赖
pip install -r requirements.txt
```

### 3. 端口被占用

**错误**: `Address already in use`

**解决方案**:
```bash
# Windows: 查找占用端口的进程
netstat -ano | findstr :8000
taskkill /PID <PID> /F

# macOS/Linux
lsof -i :8000
kill -9 <PID>
```

### 4. 文件上传失败

**错误**: `不允许的文件类型`

**解决方案**:
- 检查文件扩展名是否在允许列表中
- 确认上传目录有写入权限
- 验证文件大小是否超过限制

## 参考资料

- [FastAPI 官方文档](https://fastapi.tiangolo.com/)
- [SQLAlchemy 文档](https://docs.sqlalchemy.org/)
- [Pydantic 文档](https://docs.pydantic.dev/)
- [JWT 规范](https://jwt.io/)

