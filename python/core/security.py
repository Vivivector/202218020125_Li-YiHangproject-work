"""
安全认证模块

提供用户认证相关的安全功能：
- 密码哈希与验证（bcrypt）
- JWT Token 生成与解码
- Token 过期时间管理
"""

import bcrypt
from datetime import datetime, timedelta
from jose import JWTError, jwt
from typing import Optional
from core.config import settings

# ============================================================================
# 密码处理函数
# ============================================================================

def verify_password(plain_password: str, hashed_password: str) -> bool:
    """
    验证密码
    
    使用 bcrypt 算法验证明文密码是否与哈希密码匹配
    用于用户登录时验证密码
    
    Args:
        plain_password (str): 明文密码
        hashed_password (str): 数据库存储的哈希密码
    
    Returns:
        bool: 密码匹配返回 True，否则返回 False
    
    Example:
        if verify_password("user_password", user.password_hash):
            # 密码正确，生成 Token
            pass
    """
    try:
        # bcrypt.checkpw 要求两个参数都是 bytes 类型
        return bcrypt.checkpw(
            plain_password.encode('utf-8'),
            hashed_password.encode('utf-8')
        )
    except Exception:
        # 发生异常时返回 False，防止错误信息泄露
        return False


def get_password_hash(password: str) -> str:
    """
    生成密码哈希
    
    使用 bcrypt 算法对明文密码进行哈希处理
    用于用户注册时加密密码
    
    Args:
        password (str): 明文密码
    
    Returns:
        str: 哈希后的密码字符串
    
    Example:
        password_hash = get_password_hash("user_password")
        # 将 password_hash 存储到数据库
    """
    # bcrypt.gensalt() 生成随机盐
    # bcrypt.hashpw 使用盐对密码进行哈希
    return bcrypt.hashpw(
        password.encode('utf-8'),
        bcrypt.gensalt()
    ).decode('utf-8')

# ============================================================================
# JWT Token 处理函数
# ============================================================================

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    """
    生成 Access Token
    
    创建 JWT 访问令牌，包含用户信息和过期时间
    
    Args:
        data (dict): 要编码到 Token 中的数据，通常包含 user_id (sub 字段)
        expires_delta (Optional[timedelta]): 自定义过期时间，不传则使用配置的默认值
    
    Returns:
        str: 生成的 JWT Token 字符串
    
    Example:
        # 生成默认 7 天有效期的 Token
        token = create_access_token(data={"sub": str(user.user_id)})
        
        # 生成自定义有效期的 Token（30 分钟）
        from datetime import timedelta
        token = create_access_token(
            data={"sub": str(user.user_id)},
            expires_delta=timedelta(minutes=30)
        )
    
    Note:
        - sub 字段必须是字符串类型（JWT 规范要求）
        - exp 字段会自动添加，表示过期时间
        - 使用配置中的 SECRET_KEY 进行签名
    """
    # 复制数据字典，避免修改原始数据
    to_encode = data.copy()
    
    # 计算过期时间
    if expires_delta:
        # 使用自定义的过期时间
        expire = datetime.utcnow() + expires_delta
    else:
        # 使用配置文件中的默认过期时间
        expire = datetime.utcnow() + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    
    # 【重要】确保 sub 字段是字符串类型（JWT 规范要求）
    # sub 通常存储用户 ID，用于标识用户身份
    if "sub" in to_encode:
        to_encode["sub"] = str(to_encode["sub"])
    
    # 添加过期时间字段
    to_encode.update({"exp": expire})
    
    # 生成 JWT Token
    # 使用 HS256 算法和配置的密钥进行签名
    encoded_jwt = jwt.encode(
        to_encode,
        settings.SECRET_KEY,
        algorithm=settings.ALGORITHM
    )
    return encoded_jwt


def decode_access_token(token: str) -> Optional[dict]:
    """
    解码 Access Token
    
    验证并解码 JWT Token，提取用户信息
    
    Args:
        token (str): JWT Token 字符串
    
    Returns:
        Optional[dict]: 解码成功返回 payload 字典，失败返回 None
    
    Example:
        payload = decode_access_token(token)
        if payload:
            user_id = payload.get("sub")
    
    Note:
        - 会自动验证 Token 签名是否有效
        - 会检查 Token 是否过期
        - 验证失败时返回 None，不抛出异常
    """
    try:
        # 解码 Token
        # jwt.decode 会自动验证签名和过期时间
        payload = jwt.decode(
            token,
            settings.SECRET_KEY,
            algorithms=[settings.ALGORITHM]
        )
        return payload
    except JWTError:
        # 解码失败（签名错误、Token 过期等）返回 None
        return None

