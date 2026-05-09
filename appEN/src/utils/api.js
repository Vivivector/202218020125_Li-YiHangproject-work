/**
 * API 基础配置
 */
const API_BASE_URL = '/api/v1';

/**
 * 获取存储的 Token
 */
const getToken = () => {
  const token = localStorage.getItem('token');
  return token;
};

/**
 * 存储 Token
 */
const setToken = (token) => {
  localStorage.setItem('token', token);
};

/**
 * 移除 Token
 */
const removeToken = () => {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
};

/**
 * 通用请求函数
 * @param {string} url - 请求 URL
 * @param {Object} options - 请求选项
 * @returns {Promise<any>} 响应数据
 */
export const request = async (url, options = {}) => {
  const token = getToken();
  
  // 调试信息：检查 token 是否存在
  console.log('API 请求:', url, 'Token 存在:', !!token);
  console.log('完整 URL:', `${API_BASE_URL}${url}`);
  console.log('请求方法:', options.method || 'GET');
  console.log('请求体:', options.body);
  
  const defaultOptions = {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { 'Authorization': `Bearer ${token}` } : {})
    }
  };

  const config = {
    ...defaultOptions,
    ...options,
    headers: {
      ...defaultOptions.headers,
      ...(options.headers || {})
    }
  };

  try {
    const response = await fetch(`${API_BASE_URL}${url}`, config);
    const data = await response.json();

    if (!response.ok) {
      if (response.status === 401 && !url.includes('/auth/login')) {
        // Token 过期或无效，清除登录状态
        // 注意：登录请求本身的 401 错误不需要清除本地存储和跳转
        removeToken();
        window.location.href = '/auth/login';
      }
      
      // 处理 422 验证错误，显示详细的错误信息
      let errorMessage = data.message || '请求失败';
      if (response.status === 422 && data.errors && data.errors.length > 0) {
        errorMessage = data.errors.map(err => `${err.field}: ${err.message}`).join('; ');
      }
      
      throw new Error(errorMessage);
    }

    return data;
  } catch (error) {
    console.error('API 请求错误:', error);
    throw error;
  }
};

/**
 * GET 请求
 */
export const get = (url, options = {}) => {
  return request(url, { ...options, method: 'GET' });
};

/**
 * POST 请求
 */
export const post = (url, data, options = {}) => {
  return request(url, {
    ...options,
    method: 'POST',
    body: JSON.stringify(data)
  });
};

/**
 * PUT 请求
 */
export const put = (url, data, options = {}) => {
  return request(url, {
    ...options,
    method: 'PUT',
    body: JSON.stringify(data)
  });
};

/**
 * DELETE 请求
 */
export const del = (url, options = {}) => {
  return request(url, { ...options, method: 'DELETE' });
};
