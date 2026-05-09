from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from sqlalchemy import desc
from typing import List, Optional

from core.database import get_db
from core.security import get_password_hash, verify_password
from core.dependencies import get_current_user
from models import User, Resource, Comment, ResourceLike, CommentLike, ReplyLike, DownloadRecord, ResourceDeletion
from schemas import UserUpdate, PasswordChange, ApiResponse, UserPublicResponse, ResourceListItem, ResourceTagResponse

router = APIRouter()


@router.get("/{user_id}", response_model=ApiResponse)
async def get_user_profile(
    user_id: int,
    db: Session = Depends(get_db)
):
    user = db.query(User).filter(User.user_id == user_id).first()
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="用户不存在"
        )
    
    # 统计用户上传的资源数
    uploaded_resources = db.query(Resource).filter(
        Resource.user_id == user_id,
        Resource.status == "normal"
    ).count()
    
    # 统计用户获得的总点赞数
    total_likes = db.query(ResourceLike).filter(
        ResourceLike.resource_id.in_(
            db.query(Resource.resource_id).filter(Resource.user_id == user_id)
        )
    ).count()
    
    # 统计用户的评论数
    comments_count = db.query(Comment).filter(
        Comment.user_id == user_id
    ).count()
    
    # 统计用户的下载次数
    downloads_count = db.query(DownloadRecord).filter(
        DownloadRecord.user_id == user_id
    ).count()
    
    return ApiResponse(
        code=200,
        data={
            "userId": user.user_id,
            "username": user.username,
            "email": user.email,
            "avatar": user.avatar,
            "bio": user.bio,
            "uploadedResources": uploaded_resources,
            "downloads": downloads_count,
            "comments": comments_count,
            "totalLikes": total_likes,
            "joinedAt": user.created_at
        }
    )


@router.put("/{user_id}", response_model=ApiResponse)
async def update_user_profile(
    user_id: int,
    user_update: UserUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if current_user.user_id != user_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="无权修改其他用户的资料"
        )
    
    user = db.query(User).filter(User.user_id == user_id).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="用户不存在"
        )
    
    # 如果更新用户名，检查是否已被其他用户使用
    if user_update.username is not None and user_update.username != user.username:
        existing_user = db.query(User).filter(
            User.username == user_update.username,
            User.user_id != user_id,
            User.status != "deleted"  # 排除已删除的用户
        ).first()
        
        if existing_user:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="该用户名已被注册，请更换"
            )
        
        user.username = user_update.username
    
    if user_update.bio is not None:
        user.bio = user_update.bio
    
    if user_update.avatar is not None:
        user.avatar = user_update.avatar
    
    db.commit()
    db.refresh(user)
    
    return ApiResponse(
        code=200,
        message="更新成功",
        data={
            "userId": user.user_id,
            "username": user.username,
            "bio": user.bio,
            "avatar": user.avatar
        }
    )


@router.put("/{user_id}/password", response_model=ApiResponse)
async def change_password(
    user_id: int,
    password_data: PasswordChange,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if current_user.user_id != user_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="无权修改其他用户的密码"
        )
    
    user = db.query(User).filter(User.user_id == user_id).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="用户不存在"
        )
    
    if not verify_password(password_data.old_password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="原密码错误"
        )
    
    user.password_hash = get_password_hash(password_data.new_password)
    db.commit()
    
    return ApiResponse(code=200, message="密码修改成功")


@router.get("/check-username", response_model=ApiResponse)
async def check_username(
    username: str = Query(...),
    uid: str = Query(default=None, description="用户 ID"),
    db: Session = Depends(get_db)
):
    """检查用户名是否可用"""
    # 将 uid 转换为整数
    user_id_int = None
    if uid:
        try:
            user_id_int = int(uid)
        except (ValueError, TypeError):
            pass
    
    # 查询是否存在该用户名的用户（排除当前用户自己）
    existing_user = db.query(User).filter(
        User.username == username,
        User.status != "deleted"  # 排除已删除的用户
    ).first()
    
    if existing_user:
        # 如果是当前用户自己，允许使用
        if user_id_int is not None and existing_user.user_id == user_id_int:
            return ApiResponse(code=200, message="用户名可用", data={"available": True})
        else:
            return ApiResponse(code=200, message="用户名已被使用", data={"available": False})
    else:
        return ApiResponse(code=200, message="用户名可用", data={"available": True})


@router.get("/{user_id}/resources", response_model=ApiResponse)
async def get_user_resources(
    user_id: int,
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db)
):
    """获取用户的资源列表"""
    user = db.query(User).filter(User.user_id == user_id).first()
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="用户不存在"
        )
    
    # 查询用户的资源（包括已删除的）
    query = db.query(Resource).filter(
        Resource.user_id == user_id
    )
    
    print(f"DEBUG: 查询用户 {user_id} 的资源，page={page}, limit={limit}")
    total = query.count()
    print(f"DEBUG: 总资源数：{total}")
    total_pages = (total + limit - 1) // limit
    
    resources = query.order_by(desc(Resource.upload_date)).offset((page - 1) * limit).limit(limit).all()
    print(f"DEBUG: 查询到的资源数：{len(resources)}")
    print(f"DEBUG: 资源列表：{[(r.resource_id, r.title, r.status.value) for r in resources]}")
    
    # 获取该用户被删除的资源记录
    deleted_resource_ids = [r.resource_id for r in resources if r.status == "deleted"]
    print(f"DEBUG: 已删除的资源 ID 列表：{deleted_resource_ids}")
    
    deleted_resources = db.query(ResourceDeletion).filter(
        ResourceDeletion.resource_id.in_(deleted_resource_ids)
    ).all()
    print(f"DEBUG: 查询到的删除记录数：{len(deleted_resources)}")
    deletion_map = {d.resource_id: d for d in deleted_resources}
    print(f"DEBUG: deletion_map = {deletion_map.keys()}")
    
    resource_list = []
    for resource in resources:
        deletion_info = deletion_map.get(resource.resource_id)
        resource_dict = {
            "resource_id": resource.resource_id,
            "title": resource.title,
            "description": resource.description,
            "category": resource.category,
            "size": resource.size,
            "downloads": resource.downloads,
            "likes": resource.likes,
            "upload_date": resource.upload_date,
            "status": resource.status.value if hasattr(resource.status, 'value') else str(resource.status),
            "tags": [tag.tag_name for tag in resource.tags] if resource.tags else []
        }
        
        print(f"DEBUG: 资源 {resource.title} 的状态：{resource_dict['status']}")
        
        # 如果是已拒绝的资源，添加拒绝原因
        if resource_dict["status"] == "rejected":
            print(f"DEBUG: 资源 {resource.title} 是已拒绝状态，rejection_reason={resource.rejection_reason}")
            resource_dict["rejection_reason"] = resource.rejection_reason
        
        # 如果是已删除的资源，添加删除信息
        resource_status = resource_dict["status"]
        print(f"DEBUG: 资源 {resource.title} 状态={resource_status}, deletion_info={deletion_info}")
        if resource_status == "deleted" and deletion_info:
            print(f"DEBUG: 添加删除原因：{deletion_info.reason}")
            resource_dict["deletion_reason"] = deletion_info.reason
            resource_dict["deleted_at"] = deletion_info.created_at
        elif resource_status == "deleted" and not deletion_info:
            print(f"WARNING: 资源 {resource.title} 状态为 deleted 但没有找到删除记录!")
        
        try:
            resource_item = ResourceListItem(**resource_dict)
            print(f"DEBUG: 成功创建 ResourceListItem: {resource_item.title}, status={resource_item.status}")
            resource_list.append(resource_item)
        except Exception as e:
            print(f"ERROR: 创建 ResourceListItem 失败：{e}")
            print(f"DEBUG: resource_dict = {resource_dict}")
    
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
