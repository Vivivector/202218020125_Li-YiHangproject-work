/**
 * 用户相关 API
 */
import { get, put } from '../utils/api';

/**
 * 获取用户资料
 * @param {number} userId - 用户 ID
 */
export const getUserProfile = async (userId) => {
  return await get(`/users/${userId}`);
};

/**
 * 更新用户资料
 * @param {number} userId - 用户 ID
 * @param {Object} userData - 用户数据
 */
export const updateUserProfile = async (userId, userData) => {
  return await put(`/users/${userId}`, userData);
};

/**
 * 修改密码
 * @param {number} userId - 用户 ID
 * @param {Object} passwordData - 密码数据
 */
export const changePassword = async (userId, passwordData) => {
  return await put(`/users/${userId}/password`, passwordData);
};

/**
 * 获取用户的资源列表
 * @param {number} userId - 用户 ID
 * @param {Object} params - 查询参数
 */
export const getUserResources = async (userId, params = {}) => {
  const queryString = new URLSearchParams(params).toString();
  const url = `/users/${userId}/resources${queryString ? `?${queryString}` : ''}`;
  return await get(url);
};

/**
 * 检查用户名是否可用
 * @param {string} username - 用户名
 * @param {number} userId - 当前用户 ID（可选）
 */
export const checkUsername = async (username, userId = null) => {
  const params = { username };
  if (userId !== null && userId !== undefined) {
    params.uid = String(userId);  // 使用 uid 参数名
  }
  const queryString = new URLSearchParams(params).toString();
  return await get(`/users/check-username?${queryString}`);
};
