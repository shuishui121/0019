-- ============================================
-- 戏迷社区平台初始化脚本
-- 注意：实际表结构由 GORM AutoMigrate 自动创建
-- 此文件仅作为初始化占位，确保挂载目录有效
-- ============================================

-- 设置字符集
SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- 如果数据库不存在则创建（docker环境变量已自动创建，此处保险起见）
-- CREATE DATABASE IF NOT EXISTS ximi_community DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
-- USE ximi_community;

SET FOREIGN_KEY_CHECKS = 1;
