"""
管理员账号初始化脚本

用途：在数据库中创建默认管理员账号
使用方法：python init_admin.py

注意：
1. 请确保数据库已初始化（执行过 init_database.sql）
2. 请确保已安装所有依赖（pip install -r requirements.txt）
3. 执行前请修改下方的管理员账号配置
"""

import sys
from getpass import getpass
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

# 导入项目模块
from core.database import SessionLocal, engine, Base
from models import User, UserRole, UserStatus
from core.security import get_password_hash


def create_admin_account(db: Session, username: str, email: str, password: str):
    """
    创建管理员账号
    
    Args:
        db: 数据库会话
        username: 用户名
        email: 邮箱
        password: 密码（明文）
    
    Returns:
        User: 创建的管理员对象，如果失败返回 None
    """
    # 检查用户名是否已存在
    existing_user = db.query(User).filter(User.username == username).first()
    if existing_user:
        print(f"❌ 用户名 '{username}' 已存在！")
        if existing_user.role == UserRole.admin:
            print(f"   该用户已经是管理员")
        return None
    
    # 检查邮箱是否已存在
    existing_email = db.query(User).filter(User.email == email).first()
    if existing_email:
        print(f"❌ 邮箱 '{email}' 已被注册！")
        return None
    
    # 创建管理员账号
    try:
        admin = User(
            username=username,
            email=email,
            password_hash=get_password_hash(password),
            role=UserRole.admin,
            status=UserStatus.active,
            bio="系统管理员"
        )
        
        db.add(admin)
        db.commit()
        db.refresh(admin)
        
        print(f"   管理员账号创建成功！")
        print(f"   用户 ID: {admin.user_id}")
        print(f"   用户名：{username}")
        print(f"   邮箱：{email}")
        print(f"   角色：管理员")
        print(f"   状态：正常")
        
        return admin
        
    except IntegrityError as e:
        db.rollback()
        print(f"   创建失败：数据库完整性错误")
        print(f"   详情：{str(e)}")
        return None
    except Exception as e:
        db.rollback()
        print(f"   创建失败：{str(e)}")
        return None


def main():
    """主函数"""
    print("=" * 60)
    print(" " * 18 + "管理员账号初始化工具")
    print("=" * 60)
    print()
    
    # 默认配置（可在此处修改）
    DEFAULT_USERNAME = "admin"
    DEFAULT_EMAIL = "admin@example.com"
    
    print("    配置信息：")
    print(f"   默认用户名：{DEFAULT_USERNAME}")
    print(f"   默认邮箱：{DEFAULT_EMAIL}")
    print()
    
    # 获取用户输入
    print("请输入管理员账号信息（直接回车使用默认值）：")
    print()
    
    username = input(f"用户名 [{DEFAULT_USERNAME}]: ").strip() or DEFAULT_USERNAME
    email = input(f"邮箱 [{DEFAULT_EMAIL}]: ").strip() or DEFAULT_EMAIL
    
    print()
    print("请输入密码（输入时不会显示）：")
    password = getpass("密码：")
    password_confirm = getpass("确认密码：")
    
    # 验证密码
    if password != password_confirm:
        print("   两次输入的密码不一致！")
        sys.exit(1)
    
    if len(password) < 6:
        print("   密码长度至少为 6 位！")
        sys.exit(1)
    
    print()
    print("=" * 60)
    print("确认信息：")
    print(f"   用户名：{username}")
    print(f"   邮箱：{email}")
    print(f"   密码：{'*' * len(password)}")
    print()
    
    confirm = input("是否创建管理员账号？(y/n): ").strip().lower()
    if confirm != 'y':
        print("   已取消操作")
        sys.exit(0)
    
    print()
    print("   正在创建管理员账号...")
    print()
    
    # 创建数据库会话
    db = SessionLocal()
    
    try:
        # 创建管理员账号
        admin = create_admin_account(db, username, email, password)
        
        if admin:
            print()
            print("=" * 60)
            print("   初始化完成！")
            print()
            print("   重要提示：")
            print(f"   1. 请妥善保管管理员账号信息")
            print(f"   2. 首次登录后建议立即修改密码")
            print(f"   3. 管理员可以访问管理后台：/admin")
            print()
            print("    登录信息：")
            print(f"   用户名：{username}")
            print(f"   密码：{'*' * len(password)} (您设置的密码)")
            print()
            print("=" * 60)
        else:
            print()
            print("=" * 60)
            print("    创建失败，请检查错误信息")
            print("=" * 60)
            sys.exit(1)
            
    finally:
        db.close()


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        print("\n\n   操作已取消")
        sys.exit(1)
    except Exception as e:
        print(f"\n    发生错误：{str(e)}")
        sys.exit(1)
