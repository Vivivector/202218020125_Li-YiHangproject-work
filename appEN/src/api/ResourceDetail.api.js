/**
 * 资源详情页面 API 集成配置
 * 用于将模拟数据替换为真实 API 调用
 */

import {
  getResourceDetail,
  getResourceComments,
  addComment,
  replyComment,
  likeResource,
  unlikeResource,
  likeComment,
  likeReply,
  downloadResource
} from './resource';

/**
 * 加载资源详情
 * @param {string} resourceId - 资源 ID
 */
export const loadResourceDetail = async (resourceId) => {
  try {
    const response = await getResourceDetail(resourceId);
    if (response.code === 200) {
      return response.data;
    }
    throw new Error('加载资源失败');
  } catch (error) {
    console.error('加载资源详情失败:', error);
    throw error;
  }
};

/**
 * 加载评论列表
 * @param {string} resourceId - 资源 ID
 * @param {Object} params - 查询参数
 */
export const loadComments = async (resourceId, params = {}) => {
  try {
    const response = await getResourceComments(resourceId, params);
    if (response.code === 200) {
      return response.data;
    }
    throw new Error('加载评论失败');
  } catch (error) {
    console.error('加载评论失败:', error);
    throw error;
  }
};

/**
 * 发表评论
 * @param {string} resourceId - 资源 ID
 * @param {string} content - 评论内容
 */
export const submitComment = async (resourceId, content) => {
  try {
    const response = await addComment(resourceId, content);
    if (response.code === 200) {
      return response.data;
    }
    throw new Error('发表评论失败');
  } catch (error) {
    console.error('发表评论失败:', error);
    throw error;
  }
};

/**
 * 回复评论
 * @param {string} resourceId - 资源 ID
 * @param {number} commentId - 评论 ID
 * @param {string} content - 回复内容
 */
export const submitReply = async (resourceId, commentId, content) => {
  try {
    const response = await replyComment(resourceId, commentId, content);
    if (response.code === 200) {
      return response.data;
    }
    throw new Error('回复评论失败');
  } catch (error) {
    console.error('回复评论失败:', error);
    throw error;
  }
};

/**
 * 点赞资源
 * @param {string} resourceId - 资源 ID
 */
export const toggleResourceLike = async (resourceId) => {
  try {
    const response = await likeResource(resourceId);
    if (response.code === 200) {
      return response.data;
    }
    throw new Error('点赞失败');
  } catch (error) {
    console.error('点赞资源失败:', error);
    throw error;
  }
};

/**
 * 取消点赞资源
 * @param {string} resourceId - 资源 ID
 */
export const toggleResourceUnlike = async (resourceId) => {
  try {
    const response = await unlikeResource(resourceId);
    if (response.code === 200) {
      return response.data;
    }
    throw new Error('取消点赞失败');
  } catch (error) {
    console.error('取消点赞失败:', error);
    throw error;
  }
};

/**
 * 点赞评论
 * @param {number} commentId - 评论 ID
 */
export const toggleCommentLike = async (commentId) => {
  try {
    const response = await likeComment(commentId);
    if (response.code === 200) {
      return response.data;
    }
    throw new Error('点赞失败');
  } catch (error) {
    console.error('点赞评论失败:', error);
    throw error;
  }
};

/**
 * 点赞回复
 * @param {number} replyId - 回复 ID
 */
export const toggleReplyLike = async (replyId) => {
  try {
    const response = await likeReply(replyId);
    if (response.code === 200) {
      return response.data;
    }
    throw new Error('点赞失败');
  } catch (error) {
    console.error('点赞回复失败:', error);
    throw error;
  }
};

/**
 * 下载资源文件
 * @param {number} resourceId - 资源 ID
 */
export const downloadResourceFile = async (resourceId) => {
  try {
    await downloadResource(resourceId);
    return { success: true };
  } catch (error) {
    console.error('下载资源失败:', error);
    throw error;
  }
};
