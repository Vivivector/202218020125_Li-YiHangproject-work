from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from typing import Optional
from datetime import datetime

from core.database import get_db
from core.dependencies import get_current_user, get_optional_user
from models import User, Resource, Comment, CommentReply, CommentLike, ReplyLike, ResourceLike
from schemas import CommentCreate, ReplyCreate, CommentResponse, CommentListResponse, ReplyResponse, LikeResponse, ApiResponse

router = APIRouter()


def get_user_avatar(user_id: int, db: Session) -> str:
    user: Optional[User] = db.query(User).filter(User.user_id == user_id).first()
    return user.avatar if user else "/default-avatar.png"


def get_username(user_id: int, db: Session) -> str:
    user: Optional[User] = db.query(User).filter(User.user_id == user_id).first()
    return user.username if user else "未知用户"


def user_has_liked_comment(comment_id: int, user_id: int, db: Session) -> bool:
    like = db.query(CommentLike).filter(
        CommentLike.comment_id == comment_id,
        CommentLike.user_id == user_id
    ).first()
    return like is not None


def user_has_liked_reply(reply_id: int, user_id: int, db: Session) -> bool:
    like = db.query(ReplyLike).filter(
        ReplyLike.reply_id == reply_id,
        ReplyLike.user_id == user_id
    ).first()
    return like is not None


@router.get("/resources/{resource_id}/comments")
async def get_comments(
    resource_id: int,
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    sortBy: str = Query("latest"),
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_user)
):
    resource = db.query(Resource).filter(Resource.resource_id == resource_id).first()
    if not resource:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="资源不存在"
        )
    
    query = db.query(Comment).filter(
        Comment.resource_id == resource_id,
        Comment.status == "normal"
    )
    
    if sortBy == "hottest":
        query = query.order_by(Comment.likes.desc(), Comment.created_at.desc())
    else:
        query = query.order_by(Comment.created_at.desc())
    
    total = query.count()
    total_pages = (total + limit - 1) // limit
    
    comments = query.offset((page - 1) * limit).limit(limit).all()
    
    comment_list = []
    for comment in comments:
        replies_query = db.query(CommentReply).filter(
            CommentReply.comment_id == comment.comment_id,
            CommentReply.status == "normal"
        ).order_by(CommentReply.created_at.asc())
        replies = replies_query.all()
        
        reply_list = []
        for reply in replies:
            reply_response = ReplyResponse(
                reply_id=reply.reply_id,
                user_id=reply.user_id,
                username=get_username(reply.user_id, db),
                avatar=get_user_avatar(reply.user_id, db),
                content=reply.content,
                date=reply.created_at,
                likes=reply.likes,
                userHasLiked=user_has_liked_reply(reply.reply_id, current_user.user_id, db) if current_user else False
            )
            reply_list.append(reply_response)
        
        comment_response = CommentResponse(
            comment_id=comment.comment_id,
            user_id=comment.user_id,
            username=get_username(comment.user_id, db),
            avatar=get_user_avatar(comment.user_id, db),
            content=comment.content,
            date=comment.created_at,
            likes=comment.likes,
            userHasLiked=user_has_liked_comment(comment.comment_id, current_user.user_id, db) if current_user else False,
            replies=reply_list
        )
        comment_list.append(comment_response)
    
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


@router.post("/resources/{resource_id}/comments", response_model=ApiResponse)
async def create_comment(
    resource_id: int,
    comment_data: CommentCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    resource = db.query(Resource).filter(Resource.resource_id == resource_id).first()
    if not resource:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="资源不存在"
        )
    
    new_comment = Comment(
        resource_id=resource_id,
        user_id=current_user.user_id,
        content=comment_data.content,
        status="normal"
    )
    
    db.add(new_comment)
    db.commit()
    db.refresh(new_comment)
    
    return ApiResponse(
        code=200,
        message="评论成功",
        data={
            "commentId": new_comment.comment_id,
            "content": new_comment.content,
            "date": new_comment.created_at
        }
    )


@router.post("/resources/{resource_id}/comments/{comment_id}/replies", response_model=ApiResponse)
async def create_reply(
    resource_id: int,
    comment_id: int,
    reply_data: ReplyCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    comment = db.query(Comment).filter(
        Comment.comment_id == comment_id,
        Comment.resource_id == resource_id
    ).first()
    
    if not comment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="评论不存在"
        )
    
    new_reply = CommentReply(
        comment_id=comment_id,
        user_id=current_user.user_id,
        content=reply_data.content,
        status="normal"
    )
    
    db.add(new_reply)
    db.commit()
    db.refresh(new_reply)
    
    return ApiResponse(
        code=200,
        message="回复成功",
        data={
            "replyId": new_reply.reply_id,
            "content": new_reply.content,
            "date": new_reply.created_at
        }
    )


@router.post("/comments/{comment_id}/like", response_model=ApiResponse)
async def like_comment(
    comment_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    comment = db.query(Comment).filter(Comment.comment_id == comment_id).first()
    
    if not comment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="评论不存在"
        )
    
    existing_like = db.query(CommentLike).filter(
        CommentLike.comment_id == comment_id,
        CommentLike.user_id == current_user.user_id
    ).first()
    
    # 切换点赞状态
    if existing_like:
        # 取消点赞
        db.delete(existing_like)
        comment.likes = max(0, comment.likes - 1)
        user_has_liked = False
    else:
        # 添加点赞
        new_like = CommentLike(
            comment_id=comment_id,
            user_id=current_user.user_id
        )
        db.add(new_like)
        comment.likes += 1
        user_has_liked = True
    
    db.commit()
    
    return ApiResponse(
        code=200,
        data={
            "likes": comment.likes,
            "userHasLiked": user_has_liked
        }
    )


@router.post("/comments/replies/{reply_id}/like", response_model=ApiResponse)
async def like_reply(
    reply_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    reply = db.query(CommentReply).filter(CommentReply.reply_id == reply_id).first()
    
    if not reply:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="回复不存在"
        )
    
    existing_like = db.query(ReplyLike).filter(
        ReplyLike.reply_id == reply_id,
        ReplyLike.user_id == current_user.user_id
    ).first()
    
    # 切换点赞状态
    if existing_like:
        # 取消点赞
        db.delete(existing_like)
        reply.likes = max(0, reply.likes - 1)
        user_has_liked = False
    else:
        # 添加点赞
        new_like = ReplyLike(
            reply_id=reply_id,
            user_id=current_user.user_id
        )
        db.add(new_like)
        reply.likes += 1
        user_has_liked = True
    
    db.commit()
    
    return ApiResponse(
        code=200,
        data={
            "likes": reply.likes,
            "userHasLiked": user_has_liked
        }
    )


@router.delete("/comments/{comment_id}", response_model=ApiResponse)
async def delete_comment(
    comment_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    comment = db.query(Comment).filter(Comment.comment_id == comment_id).first()
    
    if not comment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="评论不存在"
        )
    
    if comment.user_id != current_user.user_id and current_user.role.value != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="无权删除其他用户的评论"
        )
    
    comment.status = "deleted"
    db.commit()
    
    return ApiResponse(code=200, message="评论已删除")


@router.delete("/comments/replies/{reply_id}", response_model=ApiResponse)
async def delete_reply(
    reply_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    reply = db.query(CommentReply).filter(CommentReply.reply_id == reply_id).first()
    
    if not reply:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="回复不存在"
        )
    
    if reply.user_id != current_user.user_id and current_user.role.value != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="无权删除其他用户的回复"
        )
    
    reply.status = "deleted"
    db.commit()
    
    return ApiResponse(code=200, message="回复已删除")
