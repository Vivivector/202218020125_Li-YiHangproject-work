/**
 * 认证相关 API
 */
import { post, get, del } from '../utils/api';

/**
 * 用户登录
 * @param {string} username - 用户名或邮箱
 * @param {string} password - 密码
 */
export const login = async (username, password) => {
  const response = await post('/auth/login', { username, password });
  if (response.code === 200 && response.data.token) {
    localStorage.setItem('token', response.data.token);
    localStorage.setItem('user', JSON.stringify(response.data));
  }
  return response;
};

/**
 * 用户注册
 * @param {Object} userData - 用户数据
 * @param {string} userData.username - 用户名
 * @param {string} userData.email - 邮箱
 * @param {string} userData.password - 密码
 * @param {string} userData.confirmPassword - 确认密码
 */
export const register = async (userData) => {
  // 将驼峰命名转换为下划线命名，以匹配后端 API
  const requestData = {
    username: userData.username,
    email: userData.email,
    password: userData.password,
    confirm_password: userData.confirmPassword
  };
  
  const response = await post('/auth/register', requestData);
  if (response.code === 200 && response.data.token) {
    localStorage.setItem('token', response.data.token);
    localStorage.setItem('user', JSON.stringify(response.data));
  }
  return response;
};

/**
 * 退出登录
 */
export const logout = async () => {
  try {
    await post('/auth/logout');
  } catch (error) {
    console.error('登出 API 错误:', error);
  } finally {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  }
};

/**
 * 获取当前用户信息
 */
export const getCurrentUser = async () => {
  const response = await get('/auth/me');
  return response.data;
};

/**
 * 刷新 Token
 * @param {string} refreshToken - 刷新令牌
 */
export const refreshToken = async (refreshToken) => {
  const response = await post('/auth/refresh', { refreshToken });
  if (response.code === 200 && response.data.token) {
    localStorage.setItem('token', response.data.token);
  }
  return response;
};
