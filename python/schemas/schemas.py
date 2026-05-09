from pydantic import BaseModel, Field, ConfigDict, field_validator
from typing import Optional, List, Any
from datetime import datetime
from enum import Enum
import re


class UserRole(str, Enum):
    user = "user"
    admin = "admin"


class UserStatus(str, Enum):
    active = "active"
    banned = "banned"


class ResourceStatus(str, Enum):
    normal = "normal"
    pending = "pending"  # 待审核
    rejected = "rejected"  # 已拒绝
    hidden = "hidden"
    deleted = "deleted"


class CommentStatus(str, Enum):
    normal = "normal"
    pending = "pending"  # 待审核
    hidden = "hidden"
    deleted = "deleted"


class ReportStatus(str, Enum):
    pending = "pending"
    processed = "processed"
    rejected = "rejected"


class Token(BaseModel):
    access_token: str
    refresh_token: str


class TokenData(BaseModel):
    user_id: Optional[int] = None
    username: Optional[str] = None


class UserBase(BaseModel):
    username: str = Field(..., min_length=3, max_length=20, pattern="^[a-zA-Z0-9_]+$")
    email: str = Field(..., max_length=100)
    
    @field_validator('email')
    @classmethod
    def validate_email(cls, v: str) -> str:
        email_pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
        if not re.match(email_pattern, v):
            raise ValueError('Invalid email address format')
        return v


class UserCreate(UserBase):
    password: str = Field(..., min_length=6, max_length=20)
    confirm_password: str = Field(..., min_length=6, max_length=20)


class UserLogin(BaseModel):
    username: str
    password: str


class UserUpdate(BaseModel):
    username: Optional[str] = Field(None, min_length=3, max_length=20, pattern="^[a-zA-Z0-9_]+$")
    bio: Optional[str] = Field(None, max_length=500)
    avatar: Optional[str] = None


class AdminUserUpdate(BaseModel):
    """管理员编辑用户信息"""
    username: Optional[str] = Field(None, min_length=3, max_length=20, pattern="^[a-zA-Z0-9_]+$")
    email: Optional[str] = Field(None, max_length=100)
    bio: Optional[str] = Field(None, max_length=500)
    role: Optional[UserRole] = None
    status: Optional[UserStatus] = None
    
    @field_validator('email')
    @classmethod
    def validate_email(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return None
        email_pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
        if not re.match(email_pattern, v):
            raise ValueError('Invalid email address format')
        return v


class PasswordChange(BaseModel):
    old_password: str
    new_password: str = Field(..., min_length=6, max_length=20)


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    user_id: int
    username: str
    email: str
    avatar: str
    bio: str
    role: UserRole
    status: UserStatus
    created_at: datetime


class UserPublicResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    user_id: int
    username: str
    avatar: str
    bio: str
    uploaded_resources: int
    total_likes: int
    joined_at: datetime


class DownloadLinkBase(BaseModel):
    platform: str
    url: str
    password: Optional[str] = None


class DownloadLinkCreate(DownloadLinkBase):
    pass


class DownloadLinkResponse(DownloadLinkBase):
    model_config = ConfigDict(from_attributes=True)
    
    link_id: int
    resource_id: int
    created_at: datetime


class ResourceTagBase(BaseModel):
    tag_name: str


class ResourceTagResponse(ResourceTagBase):
    model_config = ConfigDict(from_attributes=True)
    
    tag_id: int
    resource_id: int
    created_at: datetime


class ResourceScreenshotBase(BaseModel):
    image_url: str
    sort_order: int = 0


class ResourceScreenshotResponse(ResourceScreenshotBase):
    model_config = ConfigDict(from_attributes=True)
    
    screenshot_id: int
    resource_id: int
    created_at: datetime


class ResourceBase(BaseModel):
    title: str = Field(..., max_length=200)
    description: str
    category: str
    size: Optional[str] = None
    tags: Optional[List[str]] = []
    download_links: Optional[List[DownloadLinkCreate]] = []
    screenshots: Optional[List[str]] = []


class ResourceCreate(ResourceBase):
    pass


class ResourceUpdate(BaseModel):
    title: Optional[str] = Field(None, max_length=200)
    description: Optional[str] = None
    category: Optional[str] = None
    size: Optional[str] = None
    tags: Optional[List[str]] = []
    download_links: Optional[List[DownloadLinkCreate]] = []
    screenshots: Optional[List[str]] = []


class ResourceResponse(ResourceBase):
    model_config = ConfigDict(from_attributes=True)
    
    resource_id: int
    user_id: int
    downloads: int
    likes: int
    status: ResourceStatus
    upload_date: datetime
    created_at: datetime
    updated_at: datetime
    uploader: Optional[UserPublicResponse] = None
    tags: List[ResourceTagResponse] = []
    download_links: List[DownloadLinkResponse] = []
    screenshots: List[ResourceScreenshotResponse] = []


class ResourceListItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    resource_id: int
    title: str
    description: str
    category: str
    size: Optional[str] = None
    downloads: int
    likes: int
    upload_date: datetime
    status: ResourceStatus
    rejection_reason: Optional[str] = None
    deletion_reason: Optional[str] = None
    deleted_at: Optional[datetime] = None
    uploader: Optional[UserPublicResponse] = None
    tags: List[str] = []


class ResourceListResponse(BaseModel):
    list: List[ResourceListItem]
    pagination: dict


class CommentBase(BaseModel):
    content: str = Field(..., min_length=1, max_length=1000)


class CommentCreate(CommentBase):
    pass


class CommentUpdate(BaseModel):
    """评论更新"""
    content: str = Field(..., min_length=1, max_length=1000)


class ReplyCreate(CommentBase):
    pass


class ReplyResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    reply_id: int
    user_id: int
    username: str
    avatar: str
    content: str
    date: datetime
    likes: int
    userHasLiked: bool = False


class CommentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    comment_id: int
    user_id: int
    username: str
    avatar: str
    content: str
    date: datetime
    likes: int
    userHasLiked: bool = False
    replies: List[ReplyResponse] = []


class CommentListResponse(BaseModel):
    list: List[CommentResponse]
    pagination: dict


class LikeResponse(BaseModel):
    likes: int


class ResourceDeletionCreate(BaseModel):
    """创建资源删除记录"""
    reason: str = Field(..., min_length=10, max_length=1000, description="删除原因")


class ResourceDeletionResponse(BaseModel):
    """资源删除记录响应"""
    model_config = ConfigDict(from_attributes=True)
    
    deletion_id: int
    resource_id: int
    admin_id: int
    admin_username: str
    reason: str
    created_at: datetime
    user_has_liked: bool


class DownloadResponse(BaseModel):
    downloads: int


class AdminDashboardResponse(BaseModel):
    total_users: int
    total_resources: int
    total_comments: int
    total_downloads: int
    recent_activities: List[dict]


class AdminUserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    user_id: int
    username: str
    email: str
    role: UserRole
    status: UserStatus
    resources: int = 0
    created_at: datetime


class AdminUserListResponse(BaseModel):
    list: List[AdminUserResponse]
    pagination: dict


class UserRoleUpdate(BaseModel):
    role: UserRole


class UserStatusUpdate(BaseModel):
    status: UserStatus


class AdminResourceListItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    resource_id: int
    title: str
    user_id: int
    username: str
    category: str
    status: ResourceStatus
    size: str
    downloads: int
    upload_date: datetime


class AdminResourceListResponse(BaseModel):
    list: List[AdminResourceListItem]
    pagination: dict


class CommentStatusUpdate(BaseModel):
    status: CommentStatus


class AdminCommentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    comment_id: int
    user_id: int
    username: str
    content: str
    resource_id: int
    resource_title: str
    likes: int = 0
    status: CommentStatus
    report_count: int
    date: datetime


class AdminCommentListResponse(BaseModel):
    list: List[AdminCommentResponse]
    pagination: dict


class ReportBase(BaseModel):
    reason: str = Field(..., min_length=1, max_length=500)


class ReportCreate(ReportBase):
    target_type: str
    target_id: int


class ReportResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    report_id: int
    reporter_id: int
    target_type: str
    target_id: int
    reason: str
    status: ReportStatus
    handler_id: Optional[int] = None
    handled_at: Optional[datetime] = None
    created_at: datetime


class ApiResponse(BaseModel):
    code: int
    message: str = "成功"
    data: Optional[Any] = None
    errors: Optional[List[dict]] = None
