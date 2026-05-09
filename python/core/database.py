"""
数据库配置模块

负责 SQLAlchemy 数据库连接和会话管理：
- 创建数据库引擎（Engine）
- 配置连接池参数
- 创建会话工厂（SessionLocal）
- 提供数据库会话依赖注入（get_db）
"""

from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker

from core.config import settings

# ============================================================================
# 数据库引擎配置
# ============================================================================
# 创建 SQLAlchemy 数据库引擎
# 使用配置中的 DATABASE_URL 连接数据库
engine = create_engine(
    settings.DATABASE_URL,
    # 连接池配置
    pool_pre_ping=True,       # 每次使用前检查连接是否有效，防止连接超时
    pool_recycle=3600,        # 连接回收时间（秒），防止 MySQL 自动断开空闲连接
    pool_size=10,             # 连接池大小，保持 10 个活跃连接
    max_overflow=20,          # 连接池溢出时允许的最大额外连接数
    # 编码配置（PyMySQL 默认使用 utf8mb4）
    echo=False                # 是否打印 SQL 日志（调试时可设为 True）
)

# ============================================================================
# 会话工厂
# ============================================================================
# 创建数据库会话工厂
# autocommit=False: 不自动提交事务，需要手动 commit()
# autoflush=False: 不自动刷新，需要手动 flush() 或 commit()
# bind=engine: 绑定到上面创建的引擎
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# ============================================================================
# 模型基类
# ============================================================================
# 创建 SQLAlchemy ORM 模型基类
# 所有模型类都继承自此类，例如：class User(Base)
Base = declarative_base()

# ============================================================================
# 依赖注入函数
# ============================================================================
def get_db():
    """
    数据库会话依赖注入函数
    
    用于 FastAPI 路由的依赖注入，提供数据库会话
    使用 yield 确保会话在请求结束后正确关闭
    
    Yields:
        Session: SQLAlchemy 数据库会话对象
    
    Example:
        @router.get("/users")
        def get_users(db: Session = Depends(get_db)):
            users = db.query(User).all()
            return users
    """
    # 创建新的数据库会话
    db = SessionLocal()
    try:
        # yield 会话给路由使用
        yield db
    finally:
        # 确保会话最终被关闭，释放数据库连接
        db.close()

