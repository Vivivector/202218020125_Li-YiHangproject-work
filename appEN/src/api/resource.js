/**
 * 资源相关 API 接口模块
 * 
 * 提供所有与资源相关的后端接口调用封装，包括：
 * - 资源列表获取、上传、更新、删除
 * - 资源文件上传和下载
 * - 资源点赞功能
 * - 评论和回复管理
 * 
 * @module api/resource
 */

import { get, post, put, del } from '../utils/api';

// ============================================================================
// 资源基础操作
// ============================================================================

/**
 * 获取资源列表（支持分页、筛选、搜索）
 * 
 * @param {Object} params - 查询参数对象
 * @param {number} [params.page=1] - 页码，默认第 1 页
 * @param {number} [params.limit=20] - 每页数量，默认 20 条
 * @param {string} [params.category] - 资源分类（games/tools/media/documents/other）
 * @param {string} [params.keyword] - 搜索关键词（标题、描述、标签）
 * @param {string} [params.sortBy='latest'] - 排序方式（latest 最新/downloads 最多/likes 最多）
 * @returns {Promise<Object>} 资源列表响应对象
 * 
 * @example
 * // 获取最新资源列表
 * const result = await getResources({ page: 1, limit: 20, sortBy: 'latest' });
 * 
 * // 搜索游戏类资源
 * const result = await getResources({ category: 'games', keyword: 'RPG' });
 */
export const getResources = async (params = {}) => {
  // 将参数对象转换为 URL 查询字符串
  const queryString = new URLSearchParams(params).toString();
  const url = `/resources${queryString ? `?${queryString}` : ''}`;
  return await get(url);
};

/**
 * 获取资源详情
 * 
 * @param {number} resourceId - 资源 ID
 * @returns {Promise<Object>} 资源详情响应对象
 * 
 * @example
 * const result = await getResourceDetail(123);
 * console.log(result.data.title); // 资源标题
 */
export const getResourceDetail = async (resourceId) => {
  return await get(`/resources/${resourceId}`);
};

/**
 * 上传资源文件（multipart/form-data）
 * 
 * 支持文件上传和表单数据一起提交，用于资源上传页面
 * 
 * @param {FormData} formData - FormData 对象，包含文件和元数据
 * @param {File} formData.file - 要上传的文件
 * @param {string} formData.title - 资源标题
 * @param {string} formData.description - 资源描述
 * @param {string} formData.category - 资源分类
 * @param {string[]} formData.tags - 标签数组
 * @param {Object[]} formData.download_links - 下载链接数组
 * @returns {Promise<Object>} 上传结果响应对象
 * 
 * @example
 * const formData = new FormData();
 * formData.append('file', fileInput.files[0]);
 * formData.append('title', '游戏资源');
 * formData.append('description', '这是一个游戏资源');
 * formData.append('category', 'games');
 * formData.append('tags', 'RPG,冒险');
 * 
 * const result = await uploadResourceFile(formData);
 */
export const uploadResourceFile = async (formData) => {
  return await post('/resources/upload', formData, {
    headers: {
      // 使用 multipart/form-data 格式上传文件
      'Content-Type': 'multipart/form-data'
    }
  });
};

/**
 * 上传资源（不使用文件，只提供下载链接）
 * 
 * @param {Object} resourceData - 资源数据对象
 * @param {string} resourceData.title - 资源标题
 * @param {string} resourceData.description - 资源描述
 * @param {string} resourceData.category - 资源分类
 * @param {string[]} resourceData.tags - 标签数组
 * @param {Object[]} resourceData.download_links - 下载链接数组
 * @returns {Promise<Object>} 上传结果响应对象
 */
export const uploadResource = async (resourceData) => {
  return await post('/resources', resourceData);
};

/**
 * 更新资源信息
 * 
 * @param {number} resourceId - 资源 ID
 * @param {Object} resourceData - 要更新的资源数据
 * @returns {Promise<Object>} 更新结果响应对象
 */
export const updateResource = async (resourceId, resourceData) => {
  return await put(`/resources/${resourceId}`, resourceData);
};

/**
 * 删除资源
 * 
 * @param {number} resourceId - 资源 ID
 * @returns {Promise<Object>} 删除结果响应对象
 */
export const deleteResource = async (resourceId) => {
  return await del(`/resources/${resourceId}`);
};

// ============================================================================
// 资源文件下载
// ============================================================================

/**
 * 下载资源文件
 * 
 * 触发浏览器下载资源文件，支持中文文件名
 * 使用 fetch API 和 blob 下载，而不是直接跳转链接
 * 
 * @param {number} resourceId - 资源 ID
 * @returns {Promise<Object>} 下载结果 { success: true }
 * @throws {Error} 下载失败时抛出错误
 * 
 * @example
 * try {
 *   await downloadResource(123);
 *   console.log('下载成功');
 * } catch (error) {
 *   console.error('下载失败:', error);
 * }
 */
export const downloadResource = async (resourceId) => {
  // 从本地存储获取 JWT Token
  const token = localStorage.getItem('token');
  
  // 使用 fetch API 发起下载请求
  const response = await fetch(`/api/v1/resources/download/${resourceId}`, {
    method: 'GET',
    headers: {
      // 添加认证 Token
      'Authorization': token ? `Bearer ${token}` : ''
    }
  });
  
  // 检查响应状态
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || '下载失败');
  }
  
  // 从 Content-Disposition 头提取文件名
  const contentDisposition = response.headers.get('Content-Disposition');
  let filename = `resource_${resourceId}`; // 默认文件名
  
  if (contentDisposition) {
    // 尝试匹配 RFC 5987 格式：filename*=UTF-8''xxx
    const utf8Match = contentDisposition.match(/filename\*=UTF-8''(.+)/i);
    if (utf8Match) {
      // 解码 UTF-8 编码的文件名（支持中文）
      filename = decodeURIComponent(utf8Match[1]);
    } else {
      // 尝试匹配传统格式：filename="xxx" 或 filename=xxx
      const regularMatch = contentDisposition.match(/filename="?([^";\n\r]+)"?/i);
      if (regularMatch) {
        filename = regularMatch[1];
      }
    }
  }
  
  // 将响应转换为 Blob 对象（二进制大对象）
  const blob = await response.blob();
  
  // 创建临时下载链接
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename; // 设置下载文件名
  
  // 触发下载
  document.body.appendChild(link);
  link.click();
  
  // 清理：移除链接并释放 URL 对象
  document.body.removeChild(link);
  window.URL.revokeObjectURL(url);
  
  return { success: true };
};

/**
 * 记录下载（增加下载计数）
 * 
 * @param {number} resourceId - 资源 ID
 * @returns {Promise<Object>} 记录结果响应对象
 */
export const recordDownload = async (resourceId) => {
  return await post(`/resources/${resourceId}/download`);
};

// ============================================================================
// 资源点赞功能
// ============================================================================

/**
 * 点赞资源
 * 
 * @param {number} resourceId - 资源 ID
 * @returns {Promise<Object>} 点赞结果响应对象
 */
export const likeResource = async (resourceId) => {
  return await post(`/resources/${resourceId}/like`);
};

/**
 * 取消点赞资源
 * 
 * @param {number} resourceId - 资源 ID
 * @returns {Promise<Object>} 取消点赞结果响应对象
 */
export const unlikeResource = async (resourceId) => {
  return await del(`/resources/${resourceId}/like`);
};

// ============================================================================
// 评论管理功能
// ============================================================================

/**
 * 获取资源评论列表（支持分页）
 * 
 * @param {number} resourceId - 资源 ID
 * @param {Object} [params] - 查询参数
 * @param {number} [params.page=1] - 页码
 * @param {number} [params.limit=20] - 每页数量
 * @returns {Promise<Object>} 评论列表响应对象
 */
export const getResourceComments = async (resourceId, params = {}) => {
  const queryString = new URLSearchParams(params).toString();
  const url = `/resources/${resourceId}/comments${queryString ? `?${queryString}` : ''}`;
  return await get(url);
};

/**
 * 发表评论
 * 
 * @param {number} resourceId - 资源 ID
 * @param {string} content - 评论内容（最多 1000 字符）
 * @returns {Promise<Object>} 发表结果响应对象
 */
export const addComment = async (resourceId, content) => {
  return await post(`/resources/${resourceId}/comments`, { content });
};

/**
 * 回复评论
 * 
 * @param {number} resourceId - 资源 ID
 * @param {number} commentId - 评论 ID
 * @param {string} content - 回复内容
 * @returns {Promise<Object>} 回复结果响应对象
 */
export const replyComment = async (resourceId, commentId, content) => {
  return await post(`/resources/${resourceId}/comments/${commentId}/replies`, { content });
};

/**
 * 点赞评论
 * 
 * @param {number} commentId - 评论 ID
 * @returns {Promise<Object>} 点赞结果响应对象
 */
export const likeComment = async (commentId) => {
  return await post(`/comments/${commentId}/like`);
};

/**
 * 点赞回复
 * 
 * @param {number} replyId - 回复 ID
 * @returns {Promise<Object>} 点赞结果响应对象
 */
export const likeReply = async (replyId) => {
  return await post(`/comments/replies/${replyId}/like`);
};

/**
 * 删除评论
 * 
 * @param {number} commentId - 评论 ID
 * @returns {Promise<Object>} 删除结果响应对象
 */
export const deleteComment = async (commentId) => {
  return await del(`/comments/${commentId}`);
};

/**
 * 删除回复
 * 
 * @param {number} replyId - 回复 ID
 * @returns {Promise<Object>} 删除结果响应对象
 */
export const deleteReply = async (replyId) => {
  return await del(`/comments/replies/${replyId}`);
};

