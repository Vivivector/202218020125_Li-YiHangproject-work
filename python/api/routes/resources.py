from fastapi import APIRouter, Depends, HTTPException, status, Query, Request, UploadFile, File, Form
from sqlalchemy.orm import Session
from typing import Optional, List, Dict, Any
from datetime import datetime
from fastapi.responses import FileResponse
import os
import shutil
from pathlib import Path

from core.database import get_db
from core.dependencies import get_current_user, get_optional_user
from models import User, Resource, ResourceTag, ResourceDownloadLink, ResourceScreenshot, ResourceLike, DownloadRecord
from schemas import ResourceCreate, ResourceUpdate, ResourceResponse, ResourceListResponse, ResourceListItem, UserPublicResponse, LikeResponse, DownloadResponse, ApiResponse
from core.config import RESOURCE_UPLOAD_DIR, ALLOWED_EXTENSIONS, MAX_FILE_SIZE

router = APIRouter()


def resource_to_response(resource: Resource, db: Session) -> Dict[str, Any]:
    uploader = db.query(User).filter(User.user_id == resource.user_id).first()
    uploader_response = None
    if uploader:
        uploaded_resources = db.query(Resource).filter(
            Resource.user_id == uploader.user_id,
            Resource.status == "normal"
        ).count()
        total_likes = db.query(ResourceLike).filter(
            ResourceLike.resource_id.in_(
                db.query(Resource.resource_id).filter(Resource.user_id == uploader.user_id)
            )
        ).count()
        uploader_response = UserPublicResponse(
            user_id=uploader.user_id,
            username=uploader.username,
            avatar=uploader.avatar,
            bio=uploader.bio,
            uploaded_resources=uploaded_resources,
            total_likes=total_likes,
            joined_at=uploader.created_at
        )
    
    tags = [tag.tag_name for tag in resource.tags]
    
    return {
        "resource_id": resource.resource_id,
        "title": resource.title,
        "description": resource.description,
        "category": resource.category,
        "size": resource.size,
        "downloads": resource.downloads,
        "likes": resource.likes,
        "upload_date": resource.upload_date,
        "status": resource.status.value if hasattr(resource.status, 'value') else str(resource.status),
        "uploader": uploader_response,
        "tags": tags
    }


@router.get("", response_model=ApiResponse)
async def get_resources(
    page: int = Query(1, ge=1),
    limit: int = Query(10, ge=1, le=100),
    category: Optional[str] = None,
    keyword: Optional[str] = None,
    sortBy: str = Query("latest"),
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_user)
):
    # 基础查询：只显示已通过的资源
    query = db.query(Resource).filter(Resource.status == "normal")
    
    if category:
        query = query.filter(Resource.category == category)
    
    if keyword:
        # 搜索标题、描述和标签
        query = query.filter(
            (Resource.title.contains(keyword)) |
            (Resource.description.contains(keyword)) |
            (Resource.tags.any(tag_name=keyword))  # 搜索标签
        )
    
    if sortBy == "hottest":
        query = query.order_by(Resource.likes.desc(), Resource.downloads.desc())
    elif sortBy == "mostDownloaded":
        query = query.order_by(Resource.downloads.desc())
    else:
        query = query.order_by(Resource.upload_date.desc())
    
    total = query.count()
    total_pages = (total + limit - 1) // limit
    
    resources = query.offset((page - 1) * limit).limit(limit).all()
    
    resource_list = []
    for resource in resources:
        item = resource_to_response(resource, db)
        resource_list.append(ResourceListItem(**item))
    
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


@router.get("/{resource_id}", response_model=ApiResponse)
async def get_resource_detail(
    resource_id: int,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_user)
):
    resource = db.query(Resource).filter(Resource.resource_id == resource_id).first()
    
    if not resource:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="资源不存在"
        )
    
    # 检查访问权限：待审核资源只有管理员可以访问
    is_admin = current_user and current_user.role.value == 'admin'
    
    if resource.status.value != "normal":
        # 如果不是正常状态，只有管理员可以访问
        if not is_admin:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="资源不存在"
            )
    
    uploader = db.query(User).filter(User.user_id == resource.user_id).first()
    uploaded_resources = db.query(Resource).filter(
        Resource.user_id == uploader.user_id,
        Resource.status == "normal"
    ).count() if uploader else 0
    total_likes = db.query(ResourceLike).filter(
        ResourceLike.resource_id.in_(
            db.query(Resource.resource_id).filter(Resource.user_id == resource.user_id)
        )
    ).count() if uploader else 0
    
    uploader_response = None
    if uploader:
        uploader_response = UserPublicResponse(
            user_id=uploader.user_id,
            username=uploader.username,
            avatar=uploader.avatar,
            bio=uploader.bio,
            uploaded_resources=uploaded_resources,
            total_likes=total_likes,
            joined_at=uploader.created_at
        )
    
    tags = [tag.tag_name for tag in resource.tags]
    download_links = [
        {
            "link_id": link.link_id,
            "platform": link.platform,
            "url": link.url,
            "password": link.password,
            "resource_id": link.resource_id,
            "created_at": link.created_at
        }
        for link in resource.download_links
    ]
    screenshots = [
        {
            "screenshot_id": ss.screenshot_id,
            "image_url": ss.image_url,
            "sort_order": ss.sort_order,
            "resource_id": ss.resource_id,
            "created_at": ss.created_at
        }
        for ss in resource.screenshots
    ]
    
    user_has_liked = False
    if current_user:
        user_has_liked = db.query(ResourceLike).filter(
            ResourceLike.resource_id == resource_id,
            ResourceLike.user_id == current_user.user_id
        ).first() is not None
    
    return ApiResponse(
        code=200,
        data={
            "resource_id": resource.resource_id,
            "title": resource.title,
            "description": resource.description,
            "category": resource.category,
            "size": resource.size,
            "downloads": resource.downloads,
            "likes": resource.likes,
            "upload_date": resource.upload_date,
            "uploader": uploader_response,
            "tags": tags,
            "download_links": download_links,
            "screenshots": screenshots,
            "user_has_liked": user_has_liked
        }
    )


@router.post("/upload", response_model=ApiResponse)
async def upload_resource(
    title: str = Form(...),
    description: str = Form(...),
    category: str = Form(...),
    tags: str = Form(default=""),
    download_links: str = Form(default=""),
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """上传资源文件"""
    # 验证文件类型
    file_ext = Path(file.filename).suffix.lower()
    allowed = ALLOWED_EXTENSIONS.get(category, ALLOWED_EXTENSIONS['other'])
    
    if file_ext not in allowed:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"不允许的文件类型：{file_ext}"
        )
    
    # 验证文件大小
    content = await file.read()
    file_size = len(content)
    
    if file_size > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"文件大小超过限制（{MAX_FILE_SIZE // 1024 // 1024}MB）"
        )
    
    # 重新创建文件对象以便后续使用
    from io import BytesIO
    file.file = BytesIO(content)
    
    # 创建分类目录
    category_dir = RESOURCE_UPLOAD_DIR / category
    category_dir.mkdir(exist_ok=True)
    
    # 生成唯一文件名
    import uuid
    unique_filename = f"{uuid.uuid4().hex}{file_ext}"
    file_path = category_dir / unique_filename
    
    # 保存文件
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    
    # 计算文件大小（MB）
    size_mb = f"{file_size / 1024 / 1024:.2f} MB"
    
    # 创建资源记录
    new_resource = Resource(
        user_id=current_user.user_id,
        title=title,
        description=description,
        category=category,
        size=size_mb,
        file_path=str(file_path),
        original_filename=file.filename,
        status="pending"  # 待审核状态
    )
    
    db.add(new_resource)
    db.commit()
    db.refresh(new_resource)
    
    # 添加标签
    if tags:
        tag_list = [t.strip() for t in tags.split(",") if t.strip()]
        for tag_name in tag_list:
            tag = ResourceTag(
                resource_id=new_resource.resource_id,
                tag_name=tag_name
            )
            db.add(tag)
    
    # 添加下载链接（如果有）
    if download_links:
        try:
            links = eval(download_links)  # 解析 JSON
            for link_data in links:
                link = ResourceDownloadLink(
                    resource_id=new_resource.resource_id,
                    platform=link_data.get("platform", "其他"),
                    url=link_data.get("url", ""),
                    password=link_data.get("password")
                )
                db.add(link)
        except:
            pass
    
    db.commit()
    
    return ApiResponse(
        code=200,
        message="资源上传成功，等待管理员审核",
        data={
            "resourceId": new_resource.resource_id,
            "title": new_resource.title,
            "category": new_resource.category
        }
    )


@router.get("/download/{resource_id}", response_model=ApiResponse)
async def download_resource(
    resource_id: int,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_user)
):
    """下载资源文件"""
    resource = db.query(Resource).filter(Resource.resource_id == resource_id).first()
    
    if not resource:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="资源不存在"
        )
    
    # 检查访问权限：待审核资源只有管理员可以下载
    is_admin = current_user and current_user.role.value == 'admin'
    
    if resource.status.value != "normal":
        # 如果不是正常状态，只有管理员可以下载
        if not is_admin:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="资源不可用"
            )
    
    if not resource.file_path or not os.path.exists(resource.file_path):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="文件不存在"
        )
    
    # 记录下载（如果已登录）
    if current_user:
        download_record = DownloadRecord(
            resource_id=resource_id,
            user_id=current_user.user_id
        )
        db.add(download_record)
    else:
        download_record = DownloadRecord(
            resource_id=resource_id
        )
        db.add(download_record)
    
    # 增加下载次数
    resource.downloads += 1
    db.commit()
    
    # 返回文件下载响应
    from fastapi.responses import StreamingResponse
    from urllib.parse import quote
    
    # 对中文文件名进行 URL 编码
    encoded_filename = quote(resource.original_filename)
    
    # 使用 StreamingResponse 完全控制响应头
    def file_iterator(file_path: str):
        with open(file_path, "rb") as f:
            while chunk := f.read(8192):
                yield chunk
    
    response = StreamingResponse(
        file_iterator(resource.file_path),
        media_type="application/octet-stream"
    )
    
    # 手动设置所有必要的头部
    response.headers["Content-Disposition"] = f'attachment; filename*=UTF-8\'\'{encoded_filename}'
    response.headers["Content-Length"] = str(os.path.getsize(resource.file_path))
    
    return response


@router.post("", response_model=ApiResponse)
async def create_resource(
    resource_data: ResourceCreate,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    new_resource = Resource(
        user_id=current_user.user_id,
        title=resource_data.title,
        description=resource_data.description,
        category=resource_data.category,
        size=resource_data.size,
        status="pending"  # 待审核状态
    )
    
    db.add(new_resource)
    db.commit()
    db.refresh(new_resource)
    
    if resource_data.tags:
        for tag_name in resource_data.tags:
            tag = ResourceTag(
                resource_id=new_resource.resource_id,
                tag_name=tag_name
            )
            db.add(tag)
    
    if resource_data.download_links:
        for link_data in resource_data.download_links:
            link = ResourceDownloadLink(
                resource_id=new_resource.resource_id,
                platform=link_data.platform,
                url=link_data.url,
                password=link_data.password
            )
            db.add(link)
    
    if resource_data.screenshots:
        for idx, screenshot_url in enumerate(resource_data.screenshots):
            screenshot = ResourceScreenshot(
                resource_id=new_resource.resource_id,
                image_url=screenshot_url,
                sort_order=idx
            )
            db.add(screenshot)
    
    db.commit()
    db.refresh(new_resource)
    
    return ApiResponse(
        code=200,
        message="资源上传成功，等待管理员审核",
        data={
            "resourceId": new_resource.resource_id,
            "title": new_resource.title,
            "category": new_resource.category
        }
    )


@router.put("/{resource_id}", response_model=ApiResponse)
async def update_resource(
    resource_id: int,
    resource_data: ResourceUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    resource = db.query(Resource).filter(Resource.resource_id == resource_id).first()
    
    if not resource:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="资源不存在"
        )
    
    if resource.user_id != current_user.user_id and current_user.role.value != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="无权修改其他用户的资源"
        )
    
    if resource_data.title is not None:
        resource.title = resource_data.title
    if resource_data.description is not None:
        resource.description = resource_data.description
    if resource_data.category is not None:
        resource.category = resource_data.category
    if resource_data.size is not None:
        resource.size = resource_data.size
    
    if resource_data.tags is not None:
        db.query(ResourceTag).filter(ResourceTag.resource_id == resource_id).delete()
        for tag_name in resource_data.tags:
            tag = ResourceTag(resource_id=resource_id, tag_name=tag_name)
            db.add(tag)
    
    if resource_data.download_links is not None:
        db.query(ResourceDownloadLink).filter(ResourceDownloadLink.resource_id == resource_id).delete()
        for link_data in resource_data.download_links:
            link = ResourceDownloadLink(
                resource_id=resource_id,
                platform=link_data.platform,
                url=link_data.url,
                password=link_data.password
            )
            db.add(link)
    
    if resource_data.screenshots is not None:
        db.query(ResourceScreenshot).filter(ResourceScreenshot.resource_id == resource_id).delete()
        for idx, screenshot_url in enumerate(resource_data.screenshots):
            screenshot = ResourceScreenshot(
                resource_id=resource_id,
                image_url=screenshot_url,
                sort_order=idx
            )
            db.add(screenshot)
    
    db.commit()
    db.refresh(resource)
    
    return ApiResponse(code=200, message="资源更新成功")


@router.delete("/{resource_id}", response_model=ApiResponse)
async def delete_resource(
    resource_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    resource = db.query(Resource).filter(Resource.resource_id == resource_id).first()
    
    if not resource:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="资源不存在"
        )
    
    if resource.user_id != current_user.user_id and current_user.role.value != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="无权删除其他用户的资源"
        )
    
    resource.status = "deleted"
    db.commit()
    
    return ApiResponse(code=200, message="资源已删除")


@router.post("/{resource_id}/like", response_model=ApiResponse)
async def like_resource(
    resource_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    resource = db.query(Resource).filter(Resource.resource_id == resource_id).first()
    
    if not resource:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="资源不存在"
        )
    
    existing_like = db.query(ResourceLike).filter(
        ResourceLike.resource_id == resource_id,
        ResourceLike.user_id == current_user.user_id
    ).first()
    
    if existing_like:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="已点赞过该资源"
        )
    
    new_like = ResourceLike(
        resource_id=resource_id,
        user_id=current_user.user_id
    )
    db.add(new_like)
    
    resource.likes += 1
    db.commit()
    
    return ApiResponse(
        code=200,
        message="点赞成功",
        data={
            "likes": resource.likes,
            "userHasLiked": True
        }
    )


@router.delete("/{resource_id}/like", response_model=ApiResponse)
async def unlike_resource(
    resource_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    resource = db.query(Resource).filter(Resource.resource_id == resource_id).first()
    
    if not resource:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="资源不存在"
        )
    
    existing_like = db.query(ResourceLike).filter(
        ResourceLike.resource_id == resource_id,
        ResourceLike.user_id == current_user.user_id
    ).first()
    
    if not existing_like:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="未点赞过该资源"
        )
    
    db.delete(existing_like)
    resource.likes -= 1
    db.commit()
    
    return ApiResponse(
        code=200,
        message="已取消点赞",
        data={
            "likes": resource.likes,
            "userHasLiked": False
        }
    )


@router.post("/{resource_id}/download", response_model=ApiResponse)
async def record_download(
    resource_id: int,
    request: Request,
    current_user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db)
):
    resource = db.query(Resource).filter(Resource.resource_id == resource_id).first()
    
    if not resource:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="资源不存在"
        )
    
    download_record = DownloadRecord(
        resource_id=resource_id,
        user_id=current_user.user_id if current_user else None,
        download_ip=request.client.host if request.client else None
    )
    db.add(download_record)
    
    resource.downloads += 1
    db.commit()
    
    return ApiResponse(
        code=200,
        data={
            "downloads": resource.downloads
        }
    )
