from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, Enum, Float
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from core.database import Base
import enum


class UserRole(str, enum.Enum):
    user = "user"
    admin = "admin"


class UserStatus(str, enum.Enum):
    active = "active"
    banned = "banned"


class ResourceStatus(str, enum.Enum):
    normal = "normal"
    pending = "pending"  # 待审核
    rejected = "rejected"  # 已拒绝
    hidden = "hidden"
    deleted = "deleted"


class CommentStatus(str, enum.Enum):
    normal = "normal"
    pending = "pending"  # 待审核
    rejected = "rejected"  # 已拒绝
    hidden = "hidden"
    deleted = "deleted"


class ReportStatus(str, enum.Enum):
    pending = "pending"
    processed = "processed"
    rejected = "rejected"


class User(Base):
    __tablename__ = "users"

    user_id = Column(Integer, primary_key=True, autoincrement=True, comment="用户 ID")
    username = Column(String(50), unique=True, nullable=False, comment="用户名")
    email = Column(String(100), unique=True, nullable=False, comment="邮箱")
    password_hash = Column(String(255), nullable=False, comment="密码哈希")
    avatar = Column(String(255), default="/default-avatar.png", comment="头像 URL")
    bio = Column(String(500), default="这个人很懒，什么都没写", comment="个人简介")
    role = Column(Enum(UserRole), default=UserRole.user, comment="用户角色")
    status = Column(Enum(UserStatus), default=UserStatus.active, comment="用户状态")
    last_login_at = Column(DateTime, nullable=True, comment="最后登录时间")
    last_login_ip = Column(String(45), nullable=True, comment="最后登录 IP")
    created_at = Column(DateTime, server_default=func.now(), comment="创建时间")
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now(), comment="更新时间")

    resources = relationship("Resource", back_populates="uploader", cascade="all, delete-orphan")
    comments = relationship("Comment", back_populates="user", cascade="all, delete-orphan")
    comment_replies = relationship("CommentReply", back_populates="user", cascade="all, delete-orphan")
    resource_likes = relationship("ResourceLike", back_populates="user", cascade="all, delete-orphan")
    comment_likes = relationship("CommentLike", back_populates="user", cascade="all, delete-orphan")
    reply_likes = relationship("ReplyLike", back_populates="user", cascade="all, delete-orphan")
    tokens = relationship("UserToken", back_populates="user", cascade="all, delete-orphan")
    download_records = relationship("DownloadRecord", back_populates="user", cascade="all, delete-orphan")


class Resource(Base):
    __tablename__ = "resources"

    resource_id = Column(Integer, primary_key=True, autoincrement=True, comment="资源 ID")
    user_id = Column(Integer, ForeignKey("users.user_id", ondelete="CASCADE"), nullable=False, comment="上传者 ID")
    title = Column(String(200), nullable=False, comment="资源标题")
    description = Column(Text, nullable=False, comment="资源描述")
    category = Column(String(50), nullable=False, comment="分类")
    size = Column(String(50), nullable=True, comment="文件大小")
    downloads = Column(Integer, default=0, comment="下载次数")
    likes = Column(Integer, default=0, comment="点赞数")
    file_path = Column(String(500), nullable=True, comment="文件存储路径")
    original_filename = Column(String(255), nullable=True, comment="原始文件名")
    status = Column(Enum(ResourceStatus), default=ResourceStatus.normal, comment="资源状态")
    rejection_reason = Column(Text, nullable=True, comment="拒绝原因")
    upload_date = Column(DateTime, server_default=func.now(), comment="上传时间")
    created_at = Column(DateTime, server_default=func.now(), comment="创建时间")
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now(), comment="更新时间")

    uploader = relationship("User", back_populates="resources")
    tags = relationship("ResourceTag", back_populates="resource", cascade="all, delete-orphan")
    download_links = relationship("ResourceDownloadLink", back_populates="resource", cascade="all, delete-orphan")
    screenshots = relationship("ResourceScreenshot", back_populates="resource", cascade="all, delete-orphan")
    comments = relationship("Comment", back_populates="resource", cascade="all, delete-orphan")
    likes_relation = relationship("ResourceLike", back_populates="resource", cascade="all, delete-orphan")
    download_records = relationship("DownloadRecord", back_populates="resource", cascade="all, delete-orphan")


class ResourceTag(Base):
    __tablename__ = "resource_tags"

    tag_id = Column(Integer, primary_key=True, autoincrement=True, comment="标签 ID")
    resource_id = Column(Integer, ForeignKey("resources.resource_id", ondelete="CASCADE"), nullable=False, comment="资源 ID")
    tag_name = Column(String(50), nullable=False, comment="标签名称")
    created_at = Column(DateTime, server_default=func.now(), comment="创建时间")

    resource = relationship("Resource", back_populates="tags")


class ResourceDownloadLink(Base):
    __tablename__ = "resource_download_links"

    link_id = Column(Integer, primary_key=True, autoincrement=True, comment="链接 ID")
    resource_id = Column(Integer, ForeignKey("resources.resource_id", ondelete="CASCADE"), nullable=False, comment="资源 ID")
    platform = Column(String(50), nullable=False, comment="平台名称")
    url = Column(String(500), nullable=False, comment="下载链接")
    password = Column(String(20), nullable=True, comment="提取码")
    created_at = Column(DateTime, server_default=func.now(), comment="创建时间")

    resource = relationship("Resource", back_populates="download_links")


class ResourceScreenshot(Base):
    __tablename__ = "resource_screenshots"

    screenshot_id = Column(Integer, primary_key=True, autoincrement=True, comment="截图 ID")
    resource_id = Column(Integer, ForeignKey("resources.resource_id", ondelete="CASCADE"), nullable=False, comment="资源 ID")
    image_url = Column(String(255), nullable=False, comment="截图 URL")
    sort_order = Column(Integer, default=0, comment="排序")
    created_at = Column(DateTime, server_default=func.now(), comment="创建时间")

    resource = relationship("Resource", back_populates="screenshots")


class Comment(Base):
    __tablename__ = "comments"

    comment_id = Column(Integer, primary_key=True, autoincrement=True, comment="评论 ID")
    resource_id = Column(Integer, ForeignKey("resources.resource_id", ondelete="CASCADE"), nullable=False, comment="资源 ID")
    user_id = Column(Integer, ForeignKey("users.user_id", ondelete="CASCADE"), nullable=False, comment="用户 ID")
    content = Column(String(1000), nullable=False, comment="评论内容")
    likes = Column(Integer, default=0, comment="点赞数")
    status = Column(Enum(CommentStatus), default=CommentStatus.normal, comment="评论状态")
    created_at = Column(DateTime, server_default=func.now(), comment="创建时间")
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now(), comment="更新时间")

    user = relationship("User", back_populates="comments")
    resource = relationship("Resource", back_populates="comments")
    replies = relationship("CommentReply", back_populates="comment", cascade="all, delete-orphan")
    likes_relation = relationship("CommentLike", back_populates="comment", cascade="all, delete-orphan")


class CommentReply(Base):
    __tablename__ = "comment_replies"

    reply_id = Column(Integer, primary_key=True, autoincrement=True, comment="回复 ID")
    comment_id = Column(Integer, ForeignKey("comments.comment_id", ondelete="CASCADE"), nullable=False, comment="评论 ID")
    user_id = Column(Integer, ForeignKey("users.user_id", ondelete="CASCADE"), nullable=False, comment="用户 ID")
    content = Column(String(1000), nullable=False, comment="回复内容")
    likes = Column(Integer, default=0, comment="点赞数")
    status = Column(Enum(CommentStatus), default=CommentStatus.normal, comment="回复状态")
    created_at = Column(DateTime, server_default=func.now(), comment="创建时间")
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now(), comment="更新时间")

    user = relationship("User", back_populates="comment_replies")
    comment = relationship("Comment", back_populates="replies")
    likes_relation = relationship("ReplyLike", back_populates="reply", cascade="all, delete-orphan")


class ResourceLike(Base):
    __tablename__ = "resource_likes"

    like_id = Column(Integer, primary_key=True, autoincrement=True, comment="点赞 ID")
    resource_id = Column(Integer, ForeignKey("resources.resource_id", ondelete="CASCADE"), nullable=False, comment="资源 ID")
    user_id = Column(Integer, ForeignKey("users.user_id", ondelete="CASCADE"), nullable=False, comment="用户 ID")
    created_at = Column(DateTime, server_default=func.now(), comment="创建时间")

    resource = relationship("Resource", back_populates="likes_relation")
    user = relationship("User", back_populates="resource_likes")


class CommentLike(Base):
    __tablename__ = "comment_likes"

    like_id = Column(Integer, primary_key=True, autoincrement=True, comment="点赞 ID")
    comment_id = Column(Integer, ForeignKey("comments.comment_id", ondelete="CASCADE"), nullable=False, comment="评论 ID")
    user_id = Column(Integer, ForeignKey("users.user_id", ondelete="CASCADE"), nullable=False, comment="用户 ID")
    created_at = Column(DateTime, server_default=func.now(), comment="创建时间")

    comment = relationship("Comment", back_populates="likes_relation")
    user = relationship("User", back_populates="comment_likes")


class ReplyLike(Base):
    __tablename__ = "reply_likes"

    like_id = Column(Integer, primary_key=True, autoincrement=True, comment="点赞 ID")
    reply_id = Column(Integer, ForeignKey("comment_replies.reply_id", ondelete="CASCADE"), nullable=False, comment="回复 ID")
    user_id = Column(Integer, ForeignKey("users.user_id", ondelete="CASCADE"), nullable=False, comment="用户 ID")
    created_at = Column(DateTime, server_default=func.now(), comment="创建时间")

    reply = relationship("CommentReply", back_populates="likes_relation")
    user = relationship("User", back_populates="reply_likes")


class UserToken(Base):
    __tablename__ = "user_tokens"

    token_id = Column(Integer, primary_key=True, autoincrement=True, comment="Token ID")
    user_id = Column(Integer, ForeignKey("users.user_id", ondelete="CASCADE"), nullable=False, comment="用户 ID")
    access_token = Column(String(500), nullable=False, comment="访问令牌")
    refresh_token = Column(String(500), nullable=False, comment="刷新令牌")
    expires_at = Column(DateTime, nullable=False, comment="过期时间")
    created_at = Column(DateTime, server_default=func.now(), comment="创建时间")

    user = relationship("User", back_populates="tokens")


class DownloadRecord(Base):
    __tablename__ = "download_records"

    record_id = Column(Integer, primary_key=True, autoincrement=True, comment="记录 ID")
    resource_id = Column(Integer, ForeignKey("resources.resource_id", ondelete="CASCADE"), nullable=False, comment="资源 ID")
    user_id = Column(Integer, ForeignKey("users.user_id", ondelete="SET NULL"), nullable=True, comment="用户 ID")
    download_ip = Column(String(45), nullable=True, comment="下载 IP")
    download_date = Column(DateTime, server_default=func.now(), comment="下载时间")

    resource = relationship("Resource", back_populates="download_records")
    user = relationship("User", back_populates="download_records")


class ResourceDeletion(Base):
    __tablename__ = "resource_deletions"

    deletion_id = Column(Integer, primary_key=True, autoincrement=True, comment="删除记录 ID")
    resource_id = Column(Integer, ForeignKey("resources.resource_id", ondelete="CASCADE"), nullable=False, comment="资源 ID")
    admin_id = Column(Integer, ForeignKey("users.user_id", ondelete="CASCADE"), nullable=False, comment="管理员 ID")
    reason = Column(Text, nullable=False, comment="删除原因")
    created_at = Column(DateTime, server_default=func.now(), comment="删除时间")

    resource = relationship("Resource")
    admin = relationship("User")


class AdminLog(Base):
    __tablename__ = "admin_logs"

    log_id = Column(Integer, primary_key=True, autoincrement=True, comment="日志 ID")
    admin_id = Column(Integer, ForeignKey("users.user_id", ondelete="CASCADE"), nullable=False, comment="管理员 ID")
    action = Column(String(100), nullable=False, comment="操作类型")
    target_type = Column(String(50), nullable=True, comment="目标类型")
    target_id = Column(Integer, nullable=True, comment="目标 ID")
    details = Column(String(1000), nullable=True, comment="操作详情")
    ip_address = Column(String(45), nullable=True, comment="操作 IP")
    created_at = Column(DateTime, server_default=func.now(), comment="创建时间")


class Report(Base):
    __tablename__ = "reports"

    report_id = Column(Integer, primary_key=True, autoincrement=True, comment="举报 ID")
    reporter_id = Column(Integer, ForeignKey("users.user_id", ondelete="CASCADE"), nullable=False, comment="举报人 ID")
    target_type = Column(String(50), nullable=False, comment="举报类型")
    target_id = Column(Integer, nullable=False, comment="目标 ID")
    reason = Column(String(500), nullable=False, comment="举报原因")
    status = Column(Enum(ReportStatus), default=ReportStatus.pending, comment="处理状态")
    handler_id = Column(Integer, ForeignKey("users.user_id"), nullable=True, comment="处理人 ID")
    handled_at = Column(DateTime, nullable=True, comment="处理时间")
    created_at = Column(DateTime, server_default=func.now(), comment="创建时间")
