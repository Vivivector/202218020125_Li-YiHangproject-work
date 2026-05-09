from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from sqlalchemy import func, desc
from typing import Optional
from datetime import datetime, timedelta

from core.database import get_db
from core.dependencies import get_current_admin_user
from models import User, Resource, Comment, ResourceLike, DownloadRecord, AdminLog, Report, UserRole, UserStatus, ResourceStatus, CommentStatus, ReportStatus, ResourceDeletion
from schemas import (
    AdminDashboardResponse, AdminUserResponse, AdminUserListResponse,
    AdminResourceListItem, AdminResourceListResponse, AdminCommentResponse,
    AdminCommentListResponse, UserRoleUpdate, UserStatusUpdate, CommentStatusUpdate,
    ApiResponse, AdminUserUpdate, CommentUpdate, ResourceDeletionCreate, ResourceDeletionResponse
)

router = APIRouter()


def log_admin_action(db: Session, admin: User, action: str, target_type: str = None, target_id: int = None, details: dict = None, ip_address: str = None) -> None:
    import json
    log = AdminLog(
        admin_id=admin.user_id,
        action=action,
        target_type=target_type,
        target_id=target_id,
        details=json.dumps(details) if details else None,
        ip_address=ip_address
    )
    db.add(log)
    db.commit()


@router.get("/dashboard", response_model=ApiResponse)
async def get_dashboard(
    admin: User = Depends(get_current_admin_user),
    db: Session = Depends(get_db)
):
    # 统计资源数量
    total_resources = db.query(Resource).count()
    pending_review = db.query(Resource).filter(Resource.status == "pending").count()
    approved = db.query(Resource).filter(Resource.status == "normal").count()
    rejected = db.query(Resource).filter(Resource.status == "rejected").count()
    
    # 统计其他数据
    total_users = db.query(User).count()
    total_comments = db.query(Comment).count()
    total_downloads = db.query(DownloadRecord).count()
    
    # 计算活跃用户（总用户数）
    active_users = total_users
    
    # 获取最新动态
    recent_activities = []
    
    # 最近用户注册
    recent_users = db.query(User).order_by(desc(User.created_at)).limit(5).all()
    for user in recent_users:
        recent_activities.append({
            "id": f"user_{user.user_id}",
            "type": "user",
            "user": user.username,
            "action": "注册了账号",
            "target": "",
            "time": user.created_at.strftime("%Y-%m-%d %H:%M:%S")
        })
    
    # 最近资源上传
    recent_resources = db.query(Resource).order_by(desc(Resource.upload_date)).limit(5).all()
    for resource in recent_resources:
        uploader = db.query(User).filter(User.user_id == resource.user_id).first()
        recent_activities.append({
            "id": f"resource_{resource.resource_id}",
            "type": "upload",
            "user": uploader.username if uploader else "未知",
            "action": "上传了资源",
            "target": resource.title,
            "time": resource.upload_date.strftime("%Y-%m-%d %H:%M:%S")
        })
    
    # 最近评论
    recent_comments = db.query(Comment).order_by(desc(Comment.created_at)).limit(5).all()
    for comment in recent_comments:
        commenter = db.query(User).filter(User.user_id == comment.user_id).first()
        recent_activities.append({
            "id": f"comment_{comment.comment_id}",
            "type": "comment",
            "user": commenter.username if commenter else "未知",
            "action": "发表了评论",
            "target": comment.content[:50] + "..." if len(comment.content) > 50 else comment.content,
            "time": comment.created_at.strftime("%Y-%m-%d %H:%M:%S")
        })
    
    # 按时间排序，取最新的 6 条
    recent_activities.sort(key=lambda x: x["time"], reverse=True)
    recent_activities = recent_activities[:6]
    
    # 计算今日数据
    today_start = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)
    today_resources = db.query(Resource).filter(Resource.upload_date >= today_start).count()
    today_comments = db.query(Comment).filter(Comment.created_at >= today_start).count()
    today_users = db.query(User).filter(User.created_at >= today_start).count()
    today_downloads = db.query(DownloadRecord).filter(DownloadRecord.download_date >= today_start).count()
    
    # 计算昨日数据（用于计算增长率）
    yesterday_start = today_start - timedelta(days=1)
    yesterday_resources = db.query(Resource).filter(
        Resource.upload_date >= yesterday_start,
        Resource.upload_date < today_start
    ).count()
    yesterday_comments = db.query(Comment).filter(
        Comment.created_at >= yesterday_start,
        Comment.created_at < today_start
    ).count()
    yesterday_users = db.query(User).filter(
        User.created_at >= yesterday_start,
        User.created_at < today_start
    ).count()
    yesterday_downloads = db.query(DownloadRecord).filter(
        DownloadRecord.download_date >= yesterday_start,
        DownloadRecord.download_date < today_start
    ).count()
    
    # 计算增长率
    def calculate_growth_rate(today, yesterday):
        if yesterday == 0:
            return 100 if today > 0 else 0
        return round(((today - yesterday) / yesterday) * 100, 1)
    
    resource_growth = calculate_growth_rate(today_resources, yesterday_resources)
    comment_growth = calculate_growth_rate(today_comments, yesterday_comments)
    user_growth = calculate_growth_rate(today_users, yesterday_users)
    download_growth = calculate_growth_rate(today_downloads, yesterday_downloads)
    
    return ApiResponse(
        code=200,
        data={
            "stats": {
                "totalResources": total_resources,
                "pendingReview": pending_review,
                "approved": approved,
                "rejected": rejected,
                "totalDownloads": total_downloads,
                "activeUsers": active_users,
                "totalComments": total_comments,
                "growth": {
                    "resources": resource_growth,
                    "comments": comment_growth,
                    "users": user_growth,
                    "downloads": download_growth
                }
            },
            "activities": recent_activities,
            "todayStats": {
                "resources": today_resources,
                "comments": today_comments,
                "users": today_users,
                "downloads": today_downloads
            }
        }
    )


@router.get("/activities", response_model=ApiResponse)
async def get_all_activities(
    page: int = Query(1, ge=1),
    limit: int = Query(50, ge=1, le=100),
    admin: User = Depends(get_current_admin_user),
    db: Session = Depends(get_db)
):
    """获取全部动态（分页）"""
    recent_activities = []
    
    # 获取最近的资源上传
    recent_uploads = db.query(Resource).order_by(desc(Resource.upload_date)).limit(limit).all()
    for resource in recent_uploads:
        uploader = db.query(User).filter(User.user_id == resource.user_id).first()
        recent_activities.append({
            "id": f"resource_{resource.resource_id}",
            "type": "upload",
            "user": uploader.username if uploader else "未知",
            "action": "上传了资源",
            "target": resource.title,
            "time": resource.upload_date.strftime("%Y-%m-%d %H:%M:%S")
        })
    
    # 获取最近的评论
    recent_comments = db.query(Comment).order_by(desc(Comment.created_at)).limit(limit).all()
    for comment in recent_comments:
        commenter = db.query(User).filter(User.user_id == comment.user_id).first()
        recent_activities.append({
            "id": f"comment_{comment.comment_id}",
            "type": "comment",
            "user": commenter.username if commenter else "未知",
            "action": "发表了评论",
            "target": comment.content[:50] + "..." if len(comment.content) > 50 else comment.content,
            "time": comment.created_at.strftime("%Y-%m-%d %H:%M:%S")
        })
    
    # 按时间排序
    recent_activities.sort(key=lambda x: x["time"], reverse=True)
    
    # 分页
    total = len(recent_activities)
    total_pages = (total + limit - 1) // limit
    start_idx = (page - 1) * limit
    end_idx = start_idx + limit
    paginated_activities = recent_activities[start_idx:end_idx]
    
    return ApiResponse(
        code=200,
        data={
            "list": paginated_activities,
            "pagination": {
                "total": total,
                "page": page,
                "limit": limit,
                "totalPages": total_pages
            }
        }
    )


@router.get("/users", response_model=ApiResponse)
async def get_user_list(
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    keyword: Optional[str] = None,
    role: Optional[str] = None,
    status_filter: Optional[str] = None,
    admin: User = Depends(get_current_admin_user),
    db: Session = Depends(get_db)
):
    query = db.query(User)
    
    if keyword:
        query = query.filter(
            (User.username.contains(keyword)) |
            (User.email.contains(keyword))
        )
    
    if role:
        query = query.filter(User.role == role)
    
    if status_filter:
        query = query.filter(User.status == status_filter)
    
    total = query.count()
    total_pages = (total + limit - 1) // limit
    
    users = query.order_by(desc(User.created_at)).offset((page - 1) * limit).limit(limit).all()
    
    user_list = []
    for user in users:
        # 计算用户资源数
        resource_count = db.query(Resource).filter(Resource.user_id == user.user_id).count()
        
        user_list.append(
            AdminUserResponse(
                user_id=user.user_id,
                username=user.username,
                email=user.email,
                role=user.role,
                status=user.status,
                resources=resource_count,
                created_at=user.created_at
            )
        )
    
    return ApiResponse(
        code=200,
        data={
            "list": user_list,
            "pagination": {
                "total": total,
                "page": page,
                "limit": limit,
                "totalPages": total_pages
            }
        }
    )


@router.put("/users/{user_id}/role", response_model=ApiResponse)
async def set_user_role(
    user_id: int,
    role_data: UserRoleUpdate,
    admin: User = Depends(get_current_admin_user),
    db: Session = Depends(get_db)
):
    user = db.query(User).filter(User.user_id == user_id).first()
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="用户不存在"
        )
    
    old_role = user.role.value
    user.role = role_data.role
    db.commit()
    
    log_admin_action(
        db=db,
        admin=admin,
        action="update_user_role",
        target_type="user",
        target_id=user_id,
        details=f"角色从 {old_role} 更新为 {role_data.role.value}"
    )
    
    return ApiResponse(code=200, message="用户角色已更新")


@router.put("/users/{user_id}/status", response_model=ApiResponse)
async def set_user_status(
    user_id: int,
    status_data: UserStatusUpdate,
    admin: User = Depends(get_current_admin_user),
    db: Session = Depends(get_db)
):
    user = db.query(User).filter(User.user_id == user_id).first()
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="用户不存在"
        )
    
    old_status = user.status.value
    user.status = status_data.status
    db.commit()
    
    log_admin_action(
        db=db,
        admin=admin,
        action="update_user_status",
        target_type="user",
        target_id=user_id,
        details=f"状态从 {old_status} 更新为 {status_data.status.value}"
    )
    
    return ApiResponse(code=200, message="用户状态已更新")


@router.put("/users/{user_id}", response_model=ApiResponse)
async def update_user(
    user_id: int,
    user_data: AdminUserUpdate,
    admin: User = Depends(get_current_admin_user),
    db: Session = Depends(get_db)
):
    """管理员编辑用户信息"""
    user = db.query(User).filter(User.user_id == user_id).first()
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="用户不存在"
        )
    
    # 记录要更新的字段
    updates = []
    
    # 更新用户名
    if user_data.username is not None:
        # 检查用户名是否已存在
        existing_user = db.query(User).filter(
            User.username == user_data.username,
            User.user_id != user_id
        ).first()
        if existing_user:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="用户名已被使用"
            )
        user.username = user_data.username
        updates.append("username")
    
    # 更新邮箱
    if user_data.email is not None:
        # 检查邮箱是否已存在
        existing_user = db.query(User).filter(
            User.email == user_data.email,
            User.user_id != user_id
        ).first()
        if existing_user:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="邮箱已被使用"
            )
        user.email = user_data.email
        updates.append("email")
    
    # 更新个人简介
    if user_data.bio is not None:
        user.bio = user_data.bio
        updates.append("bio")
    
    # 更新角色
    if user_data.role is not None:
        user.role = user_data.role
        updates.append(f"role: {user.role.value}")
    
    # 更新状态
    if user_data.status is not None:
        user.status = user_data.status
        updates.append(f"status: {user.status.value}")
    
    db.commit()
    
    # 记录管理员操作
    log_admin_action(
        db=db,
        admin=admin,
        action="update_user",
        target_type="user",
        target_id=user_id,
        details={"updates": updates}
    )
    
    return ApiResponse(code=200, message="用户信息已更新")


@router.delete("/users/{user_id}", response_model=ApiResponse)
async def delete_user(
    user_id: int,
    admin: User = Depends(get_current_admin_user),
    db: Session = Depends(get_db)
):
    """管理员删除用户"""
    user = db.query(User).filter(User.user_id == user_id).first()
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="用户不存在"
        )
    
    # 删除用户
    db.delete(user)
    db.commit()
    
    # 记录管理员操作
    log_admin_action(
        db=db,
        admin=admin,
        action="delete_user",
        target_type="user",
        target_id=user_id,
        details={"deleted_user": user.username}
    )
    
    return ApiResponse(code=200, message="用户已删除")


@router.get("/resources", response_model=ApiResponse)
async def get_resource_list(
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    category: Optional[str] = None,
    status_filter: Optional[str] = None,
    keyword: Optional[str] = None,
    admin: User = Depends(get_current_admin_user),
    db: Session = Depends(get_db)
):
    query = db.query(Resource)
    
    if category:
        query = query.filter(Resource.category == category)
    
    if status_filter:
        query = query.filter(Resource.status == status_filter)
    
    if keyword:
        query = query.filter(
            (Resource.title.contains(keyword)) |
            (Resource.description.contains(keyword))
        )
    
    total = query.count()
    total_pages = (total + limit - 1) // limit
    
    resources = query.order_by(desc(Resource.upload_date)).offset((page - 1) * limit).limit(limit).all()
    
    resource_list = []
    for resource in resources:
        uploader = db.query(User).filter(User.user_id == resource.user_id).first()
        resource_list.append(
            AdminResourceListItem(
                resource_id=resource.resource_id,
                title=resource.title,
                user_id=resource.user_id,
                username=uploader.username if uploader else "未知",
                category=resource.category,
                status=resource.status,
                size=resource.size,
                downloads=resource.downloads,
                upload_date=resource.upload_date
            )
        )
    
    return ApiResponse(
        code=200,
        data={
            "list": resource_list,
            "pagination": {
                "total": total,
                "page": page,
                "limit": limit,
                "totalPages": total_pages
            }
        }
    )


@router.delete("/resources/{resource_id}", response_model=ApiResponse)
async def delete_resource(
    resource_id: int,
    deletion_data: ResourceDeletionCreate,
    admin: User = Depends(get_current_admin_user),
    db: Session = Depends(get_db)
):
    resource = db.query(Resource).filter(Resource.resource_id == resource_id).first()
    
    if not resource:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="资源不存在"
        )
    
    old_status = resource.status.value
    resource.status = "deleted"
    db.commit()
    
    # 创建删除记录
    deletion = ResourceDeletion(
        resource_id=resource_id,
        admin_id=admin.user_id,
        reason=deletion_data.reason
    )
    db.add(deletion)
    db.commit()
    
    # 记录管理员操作
    log_admin_action(
        db=db,
        admin=admin,
        action="delete_resource",
        target_type="resource",
        target_id=resource_id,
        details=f"状态从 {old_status} 更新为 deleted，删除原因：{deletion_data.reason[:50]}"
    )
    
    return ApiResponse(code=200, message="资源已删除")


@router.put("/resources/{resource_id}/status", response_model=ApiResponse)
async def set_resource_status(
    resource_id: int,
    status_data: dict,  # {"status": "normal" or "rejected", "reason": "审核意见"}
    admin: User = Depends(get_current_admin_user),
    db: Session = Depends(get_db)
):
    resource = db.query(Resource).filter(Resource.resource_id == resource_id).first()
    
    if not resource:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="资源不存在"
        )
    
    new_status = status_data.get("status")
    if new_status not in ["normal", "rejected"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="无效的状态值"
        )
    
    old_status = resource.status.value
    resource.status = new_status
    
    # 如果是拒绝，保存拒绝原因
    if new_status == "rejected":
        reason = status_data.get("reason", "")
        resource.rejection_reason = reason
    else:
        # 如果从拒绝改为通过，清空拒绝原因
        resource.rejection_reason = None
    
    db.commit()
    
    log_admin_action(
        db=db,
        admin=admin,
        action="update_resource_status",
        target_type="resource",
        target_id=resource_id,
        details={"old_status": old_status, "new_status": new_status}
    )
    
    return ApiResponse(
        code=200,
        message="审核成功" if new_status == "normal" else "资源已拒绝"
    )


@router.put("/resources/{resource_id}", response_model=ApiResponse)
async def update_resource(
    resource_id: int,
    resource_data: dict,
    admin: User = Depends(get_current_admin_user),
    db: Session = Depends(get_db)
):
    resource = db.query(Resource).filter(Resource.resource_id == resource_id).first()
    
    if not resource:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="资源不存在"
        )
    
    # 更新资源信息
    resource.title = resource_data.get("title", resource.title)
    resource.description = resource_data.get("description", resource.description)
    resource.category = resource_data.get("category", resource.category)
    resource.size = resource_data.get("size", resource.size)
    
    db.commit()
    db.refresh(resource)
    
    log_admin_action(
        db=db,
        admin=admin,
        action="update_resource",
        target_type="resource",
        target_id=resource_id,
        details={"title": resource.title}
    )
    
    return ApiResponse(
        code=200,
        message="资源已更新",
        data={
            "resourceId": resource.resource_id,
            "title": resource.title
        }
    )


@router.get("/comments", response_model=ApiResponse)
async def get_comment_list(
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    keyword: Optional[str] = None,
    status_filter: Optional[str] = None,
    admin: User = Depends(get_current_admin_user),
    db: Session = Depends(get_db)
):
    query = db.query(Comment)
    
    if keyword:
        query = query.filter(Comment.content.contains(keyword))
    
    if status_filter:
        query = query.filter(Comment.status == status_filter)
    
    total = query.count()
    total_pages = (total + limit - 1) // limit
    
    comments = query.order_by(desc(Comment.created_at)).offset((page - 1) * limit).limit(limit).all()
    
    comment_list = []
    for comment in comments:
        user = db.query(User).filter(User.user_id == comment.user_id).first()
        resource = db.query(Resource).filter(Resource.resource_id == comment.resource_id).first()
        
        report_count = db.query(Report).filter(
            Report.target_type == "comment",
            Report.target_id == comment.comment_id
        ).count()
        
        comment_list.append(
            AdminCommentResponse(
                comment_id=comment.comment_id,
                user_id=comment.user_id,
                username=user.username if user else "未知",
                content=comment.content,
                resource_id=comment.resource_id,
                resource_title=resource.title if resource else "未知",
                likes=comment.likes,
                status=comment.status,
                report_count=report_count,
                date=comment.created_at
            )
        )
    
    return ApiResponse(
        code=200,
        data={
            "list": comment_list,
            "pagination": {
                "total": total,
                "page": page,
                "limit": limit,
                "totalPages": total_pages
            }
        }
    )


@router.put("/comments/{comment_id}/status", response_model=ApiResponse)
async def set_comment_status(
    comment_id: int,
    status_data: CommentStatusUpdate,
    admin: User = Depends(get_current_admin_user),
    db: Session = Depends(get_db)
):
    comment = db.query(Comment).filter(Comment.comment_id == comment_id).first()
    
    if not comment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="评论不存在"
        )
    
    old_status = comment.status.value
    comment.status = status_data.status
    db.commit()
    
    log_admin_action(
        db=db,
        admin=admin,
        action="update_comment_status",
        target_type="comment",
        target_id=comment_id,
        details=f"状态从 {old_status} 更新为 {status_data.status.value}"
    )
    
    return ApiResponse(code=200, message="评论状态已更新")


@router.delete("/comments/{comment_id}", response_model=ApiResponse)
async def delete_comment(
    comment_id: int,
    admin: User = Depends(get_current_admin_user),
    db: Session = Depends(get_db)
):
    comment = db.query(Comment).filter(Comment.comment_id == comment_id).first()
    
    if not comment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="评论不存在"
        )
    
    old_status = comment.status.value
    comment.status = "deleted"
    db.commit()
    
    log_admin_action(
        db=db,
        admin=admin,
        action="delete_comment",
        target_type="comment",
        target_id=comment_id,
        details=f"状态从 {old_status} 更新为 deleted"
    )
    
    return ApiResponse(code=200, message="评论已删除")


@router.put("/comments/{comment_id}", response_model=ApiResponse)
async def update_comment(
    comment_id: int,
    comment_data: CommentUpdate,
    admin: User = Depends(get_current_admin_user),
    db: Session = Depends(get_db)
):
    """管理员编辑评论内容"""
    comment = db.query(Comment).filter(Comment.comment_id == comment_id).first()
    
    if not comment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="评论不存在"
        )
    
    old_content = comment.content
    comment.content = comment_data.content
    db.commit()
    
    # 记录管理员操作
    log_admin_action(
        db=db,
        admin=admin,
        action="update_comment",
        target_type="comment",
        target_id=comment_id,
        details={"old_content": old_content[:50], "new_content": comment_data.content[:50]}
    )
    
    return ApiResponse(code=200, message="评论已更新")

