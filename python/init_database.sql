-- 游戏资源共享平台数据库初始化脚本
-- 数据库：MySQL 8.0+
-- 字符集：utf8mb4
-- 常用命令（请不要全部执行）：
-- 查看所有数据库
show databases;

-- 删除数据库
DROP DATABASE game_resource_db;

-- 查询表 
select * from users;

-- 删除表
DROP TABLE users;

-- 查看所有表
show table status;

-- 创建数据库
CREATE DATABASE IF NOT EXISTS `game_resource_db` 
DEFAULT CHARACTER SET utf8mb4 
COLLATE utf8mb4_unicode_ci;

USE `game_resource_db`;

-- 1. 用户表
CREATE TABLE IF NOT EXISTS `users` (
  `user_id` INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '用户 ID',
  `username` VARCHAR(50) NOT NULL COMMENT '用户名',
  `email` VARCHAR(100) NOT NULL COMMENT '邮箱',
  `password_hash` VARCHAR(255) NOT NULL COMMENT '密码哈希',
  `avatar` VARCHAR(255) DEFAULT '/default-avatar.png' COMMENT '头像 URL',
  `bio` VARCHAR(500) DEFAULT '这个人很懒，什么都没写' COMMENT '个人简介',
  `role` ENUM('user', 'admin') DEFAULT 'user' COMMENT '用户角色',
  `status` ENUM('active', 'banned') DEFAULT 'active' COMMENT '用户状态',
  `last_login_at` DATETIME DEFAULT NULL COMMENT '最后登录时间',
  `last_login_ip` VARCHAR(45) DEFAULT NULL COMMENT '最后登录 IP',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`user_id`),
  UNIQUE KEY `uk_username` (`username`),
  UNIQUE KEY `uk_email` (`email`),
  KEY `idx_role` (`role`),
  KEY `idx_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='用户表';

-- 2. 资源表
CREATE TABLE IF NOT EXISTS `resources` (
  `resource_id` INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '资源 ID',
  `user_id` INT UNSIGNED NOT NULL COMMENT '上传者 ID',
  `title` VARCHAR(200) NOT NULL COMMENT '资源标题',
  `description` TEXT NOT NULL COMMENT '资源描述',
  `category` VARCHAR(50) NOT NULL COMMENT '分类',
  `size` VARCHAR(50) DEFAULT NULL COMMENT '文件大小',
  `downloads` INT UNSIGNED DEFAULT 0 COMMENT '下载次数',
  `likes` INT UNSIGNED DEFAULT 0 COMMENT '点赞数',
  `file_path` VARCHAR(500) DEFAULT NULL COMMENT '文件存储路径',
  `original_filename` VARCHAR(255) DEFAULT NULL COMMENT '原始文件名',
  `status` ENUM('normal', 'pending', 'rejected', 'hidden', 'deleted') DEFAULT 'pending' COMMENT '资源状态',
  `rejection_reason` TEXT DEFAULT NULL COMMENT '拒绝原因',
  `upload_date` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '上传时间',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`resource_id`),
  KEY `idx_user_id` (`user_id`),
  KEY `idx_category` (`category`),
  KEY `idx_status` (`status`),
  KEY `idx_downloads` (`downloads`),
  KEY `idx_likes` (`likes`),
  KEY `idx_upload_date` (`upload_date`),
  CONSTRAINT `fk_resources_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='资源表';

-- 3. 资源标签表
CREATE TABLE IF NOT EXISTS `resource_tags` (
  `tag_id` INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '标签 ID',
  `resource_id` INT UNSIGNED NOT NULL COMMENT '资源 ID',
  `tag_name` VARCHAR(50) NOT NULL COMMENT '标签名称',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (`tag_id`),
  KEY `idx_resource_id` (`resource_id`),
  KEY `idx_tag_name` (`tag_name`),
  CONSTRAINT `fk_resource_tags_resource` FOREIGN KEY (`resource_id`) REFERENCES `resources` (`resource_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='资源标签表';

-- 4. 资源下载链接表
CREATE TABLE IF NOT EXISTS `resource_download_links` (
  `link_id` INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '链接 ID',
  `resource_id` INT UNSIGNED NOT NULL COMMENT '资源 ID',
  `platform` VARCHAR(50) NOT NULL COMMENT '平台名称',
  `url` VARCHAR(500) NOT NULL COMMENT '下载链接',
  `password` VARCHAR(20) DEFAULT NULL COMMENT '提取码',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (`link_id`),
  KEY `idx_resource_id` (`resource_id`),
  CONSTRAINT `fk_resource_links_resource` FOREIGN KEY (`resource_id`) REFERENCES `resources` (`resource_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='资源下载链接表';

-- 5. 资源截图表
CREATE TABLE IF NOT EXISTS `resource_screenshots` (
  `screenshot_id` INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '截图 ID',
  `resource_id` INT UNSIGNED NOT NULL COMMENT '资源 ID',
  `image_url` VARCHAR(255) NOT NULL COMMENT '截图 URL',
  `sort_order` INT UNSIGNED DEFAULT 0 COMMENT '排序',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (`screenshot_id`),
  KEY `idx_resource_id` (`resource_id`),
  CONSTRAINT `fk_resource_screenshots_resource` FOREIGN KEY (`resource_id`) REFERENCES `resources` (`resource_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='资源截图表';

-- 6. 评论表
CREATE TABLE IF NOT EXISTS `comments` (
  `comment_id` INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '评论 ID',
  `resource_id` INT UNSIGNED NOT NULL COMMENT '资源 ID',
  `user_id` INT UNSIGNED NOT NULL COMMENT '用户 ID',
  `content` VARCHAR(1000) NOT NULL COMMENT '评论内容',
  `likes` INT UNSIGNED DEFAULT 0 COMMENT '点赞数',
  `status` ENUM('normal', 'pending', 'rejected', 'hidden', 'deleted') DEFAULT 'normal' COMMENT '评论状态',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`comment_id`),
  KEY `idx_resource_id` (`resource_id`),
  KEY `idx_user_id` (`user_id`),
  KEY `idx_status` (`status`),
  KEY `idx_likes` (`likes`),
  KEY `idx_created_at` (`created_at`),
  CONSTRAINT `fk_comments_resource` FOREIGN KEY (`resource_id`) REFERENCES `resources` (`resource_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_comments_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='评论表';

-- 7. 评论回复表
CREATE TABLE IF NOT EXISTS `comment_replies` (
  `reply_id` INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '回复 ID',
  `comment_id` INT UNSIGNED NOT NULL COMMENT '评论 ID',
  `user_id` INT UNSIGNED NOT NULL COMMENT '用户 ID',
  `content` VARCHAR(1000) NOT NULL COMMENT '回复内容',
  `likes` INT UNSIGNED DEFAULT 0 COMMENT '点赞数',
  `status` ENUM('normal', 'pending', 'rejected', 'hidden', 'deleted') DEFAULT 'normal' COMMENT '回复状态',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`reply_id`),
  KEY `idx_comment_id` (`comment_id`),
  KEY `idx_user_id` (`user_id`),
  KEY `idx_status` (`status`),
  KEY `idx_created_at` (`created_at`),
  CONSTRAINT `fk_replies_comment` FOREIGN KEY (`comment_id`) REFERENCES `comments` (`comment_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_replies_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='评论回复表';

-- 8. 资源点赞表
CREATE TABLE IF NOT EXISTS `resource_likes` (
  `like_id` INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '点赞 ID',
  `resource_id` INT UNSIGNED NOT NULL COMMENT '资源 ID',
  `user_id` INT UNSIGNED NOT NULL COMMENT '用户 ID',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (`like_id`),
  UNIQUE KEY `uk_resource_user` (`resource_id`, `user_id`),
  KEY `idx_user_id` (`user_id`),
  CONSTRAINT `fk_resource_likes_resource` FOREIGN KEY (`resource_id`) REFERENCES `resources` (`resource_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_resource_likes_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='资源点赞表';

-- 9. 评论点赞表
CREATE TABLE IF NOT EXISTS `comment_likes` (
  `like_id` INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '点赞 ID',
  `comment_id` INT UNSIGNED NOT NULL COMMENT '评论 ID',
  `user_id` INT UNSIGNED NOT NULL COMMENT '用户 ID',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (`like_id`),
  UNIQUE KEY `uk_comment_user` (`comment_id`, `user_id`),
  KEY `idx_user_id` (`user_id`),
  CONSTRAINT `fk_comment_likes_comment` FOREIGN KEY (`comment_id`) REFERENCES `comments` (`comment_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_comment_likes_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='评论点赞表';

-- 10. 回复点赞表
CREATE TABLE IF NOT EXISTS `reply_likes` (
  `like_id` INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '点赞 ID',
  `reply_id` INT UNSIGNED NOT NULL COMMENT '回复 ID',
  `user_id` INT UNSIGNED NOT NULL COMMENT '用户 ID',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (`like_id`),
  UNIQUE KEY `uk_reply_user` (`reply_id`, `user_id`),
  KEY `idx_user_id` (`user_id`),
  CONSTRAINT `fk_reply_likes_reply` FOREIGN KEY (`reply_id`) REFERENCES `comment_replies` (`reply_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_reply_likes_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='回复点赞表';

-- 11. 用户 Token 表
CREATE TABLE IF NOT EXISTS `user_tokens` (
  `token_id` INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT 'Token ID',
  `user_id` INT UNSIGNED NOT NULL COMMENT '用户 ID',
  `access_token` VARCHAR(500) NOT NULL COMMENT '访问令牌',
  `refresh_token` VARCHAR(500) NOT NULL COMMENT '刷新令牌',
  `expires_at` DATETIME NOT NULL COMMENT '过期时间',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (`token_id`),
  KEY `idx_user_id` (`user_id`),
  KEY `idx_access_token` (`access_token`(255)),
  KEY `idx_refresh_token` (`refresh_token`(255)),
  KEY `idx_expires_at` (`expires_at`),
  CONSTRAINT `fk_user_tokens_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='用户 Token 表';

-- 12. 下载记录表
CREATE TABLE IF NOT EXISTS `download_records` (
  `record_id` INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '记录 ID',
  `resource_id` INT UNSIGNED NOT NULL COMMENT '资源 ID',
  `user_id` INT UNSIGNED DEFAULT NULL COMMENT '用户 ID',
  `download_ip` VARCHAR(45) DEFAULT NULL COMMENT '下载 IP',
  `download_date` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '下载时间',
  PRIMARY KEY (`record_id`),
  KEY `idx_resource_id` (`resource_id`),
  KEY `idx_user_id` (`user_id`),
  KEY `idx_download_date` (`download_date`),
  CONSTRAINT `fk_download_records_resource` FOREIGN KEY (`resource_id`) REFERENCES `resources` (`resource_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_download_records_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='下载记录表';

-- 13. 资源删除记录表
CREATE TABLE IF NOT EXISTS `resource_deletions` (
  `deletion_id` INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '删除记录 ID',
  `resource_id` INT UNSIGNED NOT NULL COMMENT '资源 ID',
  `admin_id` INT UNSIGNED NOT NULL COMMENT '管理员 ID',
  `reason` TEXT NOT NULL COMMENT '删除原因',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '删除时间',
  PRIMARY KEY (`deletion_id`),
  KEY `idx_resource_id` (`resource_id`),
  KEY `idx_admin_id` (`admin_id`),
  KEY `idx_created_at` (`created_at`),
  CONSTRAINT `fk_resource_deletions_resource` FOREIGN KEY (`resource_id`) REFERENCES `resources` (`resource_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_resource_deletions_admin` FOREIGN KEY (`admin_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='资源删除记录表';

-- 14. 管理员操作日志表
CREATE TABLE IF NOT EXISTS `admin_logs` (
  `log_id` INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '日志 ID',
  `admin_id` INT UNSIGNED NOT NULL COMMENT '管理员 ID',
  `action` VARCHAR(100) NOT NULL COMMENT '操作类型',
  `target_type` VARCHAR(50) DEFAULT NULL COMMENT '目标类型',
  `target_id` INT UNSIGNED DEFAULT NULL COMMENT '目标 ID',
  `details` VARCHAR(1000) DEFAULT NULL COMMENT '操作详情',
  `ip_address` VARCHAR(45) DEFAULT NULL COMMENT '操作 IP',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (`log_id`),
  KEY `idx_admin_id` (`admin_id`),
  KEY `idx_action` (`action`),
  KEY `idx_target` (`target_type`, `target_id`),
  KEY `idx_created_at` (`created_at`),
  CONSTRAINT `fk_admin_logs_admin` FOREIGN KEY (`admin_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='管理员操作日志表';

-- 15. 举报表
CREATE TABLE IF NOT EXISTS `reports` (
  `report_id` INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '举报 ID',
  `reporter_id` INT UNSIGNED NOT NULL COMMENT '举报人 ID',
  `target_type` VARCHAR(50) NOT NULL COMMENT '举报类型',
  `target_id` INT UNSIGNED NOT NULL COMMENT '目标 ID',
  `reason` VARCHAR(500) NOT NULL COMMENT '举报原因',
  `status` ENUM('pending', 'processed', 'rejected') DEFAULT 'pending' COMMENT '处理状态',
  `handler_id` INT UNSIGNED DEFAULT NULL COMMENT '处理人 ID',
  `handled_at` DATETIME DEFAULT NULL COMMENT '处理时间',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (`report_id`),
  KEY `idx_reporter_id` (`reporter_id`),
  KEY `idx_target` (`target_type`, `target_id`),
  KEY `idx_status` (`status`),
  KEY `idx_created_at` (`created_at`),
  CONSTRAINT `fk_reports_reporter` FOREIGN KEY (`reporter_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='举报表';

