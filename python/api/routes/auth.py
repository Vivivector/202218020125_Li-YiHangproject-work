from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.orm import Session
from datetime import datetime, timedelta

from core.database import get_db
from core.security import get_password_hash, verify_password, create_access_token
from core.dependencies import get_current_user
from models import User, UserToken, UserRole, UserStatus
from schemas import UserCreate, UserLogin, UserResponse, Token, ApiResponse

router = APIRouter()


@router.post("/register", response_model=ApiResponse)
async def register(user_data: UserCreate, db: Session = Depends(get_db)):
    if user_data.password != user_data.confirm_password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="两次输入的密码不一致"
        )
    
    existing_user = db.query(User).filter(
        (User.username == user_data.username) | (User.email == user_data.email)
    ).first()
    
    if existing_user:
        if existing_user.username == user_data.username:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="用户名已存在"
            )
        if existing_user.email == user_data.email:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="邮箱已被注册"
            )
    
    hashed_password = get_password_hash(user_data.password)
    new_user = User(
        username=user_data.username,
        email=user_data.email,
        password_hash=hashed_password,
        role=UserRole.user,
        status=UserStatus.active
    )
    
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    
    access_token = create_access_token(
        data={"sub": new_user.user_id, "username": new_user.username}
    )
    
    return ApiResponse(
        code=200,
        message="注册成功",
        data={
            "userId": new_user.user_id,
            "username": new_user.username,
            "email": new_user.email,
            "token": access_token
        }
    )


@router.post("/login", response_model=ApiResponse)
async def login(login_data: UserLogin, request: Request, db: Session = Depends(get_db)):
    user = db.query(User).filter(
        (User.username == login_data.username) | (User.email == login_data.username)
    ).first()
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="用户名或密码错误"
        )
    
    if not verify_password(login_data.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="用户名或密码错误"
        )
    
    if user.status.value == "banned":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="账号已被封禁"
        )
    
    user.last_login_at = datetime.utcnow()
    user.last_login_ip = request.client.host if request.client else None
    db.commit()
    
    access_token = create_access_token(
        data={"sub": user.user_id, "username": user.username}
    )
    
    refresh_token = create_access_token(
        data={"sub": user.user_id, "username": user.username},
        expires_delta=timedelta(days=30)
    )
    
    user_token = UserToken(
        user_id=user.user_id,
        access_token=access_token,
        refresh_token=refresh_token,
        expires_at=datetime.utcnow() + timedelta(days=7)
    )
    db.add(user_token)
    db.commit()
    
    return ApiResponse(
        code=200,
        message="登录成功",
        data={
            "userId": user.user_id,
            "username": user.username,
            "email": user.email,
            "avatar": user.avatar,
            "role": user.role.value,
            "token": access_token
        }
    )


@router.post("/logout", response_model=ApiResponse)
async def logout(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    db.query(UserToken).filter(UserToken.user_id == current_user.user_id).delete()
    db.commit()
    
    return ApiResponse(code=200, message="退出成功")


@router.get("/me", response_model=ApiResponse)
async def get_current_user_info(
    current_user: User = Depends(get_current_user)
):
    return ApiResponse(
        code=200,
        data={
            "userId": current_user.user_id,
            "username": current_user.username,
            "email": current_user.email,
            "avatar": current_user.avatar,
            "role": current_user.role.value,
            "createdAt": current_user.created_at
        }
    )


@router.post("/refresh", response_model=ApiResponse)
async def refresh_token(
    refresh_token_data: dict,
    db: Session = Depends(get_db)
):
    refresh_token = refresh_token_data.get("refreshToken")
    
    if not refresh_token:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="刷新令牌不能为空"
        )
    
    from core.security import decode_access_token
    payload = decode_access_token(refresh_token)
    
    if payload is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="刷新令牌无效或已过期"
        )
    
    user_id = payload.get("sub")
    user = db.query(User).filter(User.user_id == user_id).first()
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="用户不存在"
        )
    
    new_access_token = create_access_token(
        data={"sub": user.user_id, "username": user.username}
    )
    
    new_refresh_token = create_access_token(
        data={"sub": user.user_id, "username": user.username},
        expires_delta=timedelta(days=30)
    )
    
    db.query(UserToken).filter(UserToken.user_id == user.user_id).delete()
    
    user_token = UserToken(
        user_id=user.user_id,
        access_token=new_access_token,
        refresh_token=new_refresh_token,
        expires_at=datetime.utcnow() + timedelta(days=7)
    )
    db.add(user_token)
    db.commit()
    
    return ApiResponse(
        code=200,
        data={
            "token": new_access_token,
            "refreshToken": new_refresh_token
        }
    )
