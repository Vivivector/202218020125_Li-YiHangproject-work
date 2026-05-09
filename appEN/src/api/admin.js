/**
 * 管理员接口 API
 */
import { get, put, del, post } from '../utils/api';

/**
 * 获取管理后台数据概览
 */
export const getDashboardStats = async () => {
  return await get('/admin/dashboard');
};

/**
 * 获取全部动态
 * @param {Object} params - 查询参数
 */
export const getAllActivities = async (params = {}) => {
  const queryString = new URLSearchParams(params).toString();
  const url = `/admin/activities${queryString ? `?${queryString}` : ''}`;
  return await get(url);
};

/**
 * 获取用户管理列表
 * @param {Object} params - 查询参数
 */
export const getUserList = async (params = {}) => {
  const queryString = new URLSearchParams(params).toString();
  const url = `/admin/users${queryString ? `?${queryString}` : ''}`;
  return await get(url);
};

/**
 * 设置用户角色
 * @param {number} userId - 用户 ID
 * @param {string} role - 角色
 */
export const setUserRole = async (userId, role) => {
  return await put(`/admin/users/${userId}/role`, { role });
};

/**
 * 设置用户状态
 * @param {number} userId - 用户 ID
 * @param {string} status - 状态
 */
export const setUserStatus = async (userId, status) => {
  return await put(`/admin/users/${userId}/status`, { status });
};

/**
 * 更新用户信息
 * @param {number} userId - 用户 ID
 * @param {Object} userData - 用户数据
 */
export const updateUser = async (userId, userData) => {
  return await put(`/admin/users/${userId}`, userData);
};

/**
 * 删除用户
 * @param {number} userId - 用户 ID
 */
export const deleteUser = async (userId) => {
  return await del(`/admin/users/${userId}`);
};

/**
 * 获取资源管理列表
 * @param {Object} params - 查询参数
 */
export const getResourceList = async (params = {}) => {
  const queryString = new URLSearchParams(params).toString();
  const url = `/admin/resources${queryString ? `?${queryString}` : ''}`;
  return await get(url);
};

/**
 * 删除资源（管理员）
 * @param {number} resourceId - 资源 ID
 */
export const adminDeleteResource = async (resourceId) => {
  return await del(`/admin/resources/${resourceId}`);
};

/**
 * 获取评论管理列表
 * @param {Object} params - 查询参数
 */
export const getCommentList = async (params = {}) => {
  const queryString = new URLSearchParams(params).toString();
  const url = `/admin/comments${queryString ? `?${queryString}` : ''}`;
  return await get(url);
};

/**
 * 设置评论状态
 * @param {number} commentId - 评论 ID
 * @param {string} status - 状态
 */
export const setCommentStatus = async (commentId, status) => {
  return await put(`/admin/comments/${commentId}/status`, { status });
};

/**
 * 删除评论（管理员）
 * @param {number} commentId - 评论 ID
 */
export const adminDeleteComment = async (commentId) => {
  return await del(`/admin/comments/${commentId}`);
};

/**
 * 更新评论内容
 * @param {number} commentId - 评论 ID
 * @param {Object} commentData - 评论数据
 */
export const updateComment = async (commentId, commentData) => {
  return await put(`/admin/comments/${commentId}`, commentData);
};
