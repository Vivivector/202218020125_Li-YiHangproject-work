import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  loadResourceDetail,
  loadComments,
  submitComment,
  submitReply,
  toggleResourceLike,
  toggleResourceUnlike,
  toggleCommentLike,
  toggleReplyLike,
  downloadResourceFile
} from '../api/ResourceDetail.api';

/**
 * Resource detail page component
 * Displays resource information and comments section
 */
const ResourceDetail = () => {
  const { id } = useParams();
  const { isAuthenticated, user } = useAuth();
  const [resource, setResource] = useState(null);
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [expandedComments, setExpandedComments] = useState({});
  const [likedComments, setLikedComments] = useState({});
  const [likedReplies, setLikedReplies] = useState({});
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [modalAction, setModalAction] = useState('');
  const [replyToComment, setReplyToComment] = useState(null);
  const [replyContent, setReplyContent] = useState('');
  const [visibleReplyCounts, setVisibleReplyCounts] = useState({});
  const [loading, setLoading] = useState(true);
  const [isLiked, setIsLiked] = useState(false);

  const categoryMap = {
    'games': 'Games',
    'tools': 'Software Tools',
    'media': 'Audio & Video',
    'documents': 'Documents',
    'other': 'Other'
  };

  const loadCommentsData = async () => {
    try {
      const commentsData = await loadComments(id);
      const commentsList = commentsData.list || [];
      setComments(commentsList);

      const initialLikedComments = {};
      const initialLikedReplies = {};

      commentsList.forEach(comment => {
        if (comment.userHasLiked) {
          initialLikedComments[comment.comment_id] = true;
        }

        if (comment.replies && comment.replies.length > 0) {
          comment.replies.forEach(reply => {
            if (reply.userHasLiked) {
              initialLikedReplies[reply.reply_id] = true;
            }
          });
        }
      });

      setLikedComments(initialLikedComments);
      setLikedReplies(initialLikedReplies);
    } catch (error) {
      console.error('Failed to load comments:', error);
    }
  };

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        const [resourceData, commentsData] = await Promise.all([
          loadResourceDetail(id),
          loadComments(id)
        ]);

        setResource(resourceData);
        setComments(commentsData.list || []);

        setIsLiked(resourceData.user_has_liked || false);

        const initialLikedComments = {};
        const initialLikedReplies = {};

        commentsData.list.forEach(comment => {
          if (comment.userHasLiked) {
            initialLikedComments[comment.comment_id] = true;
          }

          if (comment.replies && comment.replies.length > 0) {
            comment.replies.forEach(reply => {
              if (reply.userHasLiked) {
                initialLikedReplies[reply.reply_id] = true;
              }
            });
          }
        });

        setLikedComments(initialLikedComments);
        setLikedReplies(initialLikedReplies);
      } catch (error) {
        console.error('Failed to load data:', error);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [id]);

  const toggleExpand = (commentId) => {
    const isExpanded = expandedComments[commentId];

    if (!isExpanded) {
      if (!visibleReplyCounts[commentId]) {
        setVisibleReplyCounts(prev => ({
          ...prev,
          [commentId]: 3
        }));
      }
    }

    setExpandedComments(prev => ({
      ...prev,
      [commentId]: !prev[commentId]
    }));
  };

  const handleLoadMoreReplies = (commentId, totalReplies) => {
    setVisibleReplyCounts(prev => ({
      ...prev,
      [commentId]: Math.min((prev[commentId] || 3) + 10, totalReplies)
    }));
  };

  const handleLoadLessReplies = (commentId) => {
    setVisibleReplyCounts(prev => ({
      ...prev,
      [commentId]: Math.max((prev[commentId] || 3) - 3, 3)
    }));
  };

  const handleCommentLike = async (commentId) => {
    if (!isAuthenticated) {
      setModalAction('commentLike');
      setShowLoginModal(true);
      return;
    }

    try {
      const isCurrentlyLiked = likedComments[commentId];
      setLikedComments(prev => ({
        ...prev,
        [commentId]: !prev[commentId]
      }));

      setComments(prev => prev.map(comment => {
        if (comment.comment_id === commentId) {
          return {
            ...comment,
            likes: isCurrentlyLiked ? comment.likes - 1 : comment.likes + 1,
            userHasLiked: !isCurrentlyLiked
          };
        }
        return comment;
      }));

      await toggleCommentLike(commentId);
    } catch (error) {
      console.error('Like failed:', error);
      const isCurrentlyLiked = likedComments[commentId];
      setLikedComments(prev => ({
        ...prev,
        [commentId]: !prev[commentId]
      }));

      setComments(prev => prev.map(comment => {
        if (comment.comment_id === commentId) {
          return {
            ...comment,
            likes: isCurrentlyLiked ? comment.likes + 1 : comment.likes - 1,
            userHasLiked: isCurrentlyLiked
          };
        }
        return comment;
      }));
    }
  };

  const handleReplyLike = async (commentId, replyId) => {
    if (!isAuthenticated) {
      setModalAction('replyLike');
      setShowLoginModal(true);
      return;
    }

    try {
      const isCurrentlyLiked = likedReplies[replyId];
      setLikedReplies(prev => ({
        ...prev,
        [replyId]: !prev[replyId]
      }));

      setComments(prev => prev.map(comment => {
        if (comment.comment_id === commentId && comment.replies) {
          return {
            ...comment,
            replies: comment.replies.map(reply => {
              if (reply.reply_id === replyId) {
                return {
                  ...reply,
                  likes: isCurrentlyLiked ? reply.likes - 1 : reply.likes + 1,
                  userHasLiked: !isCurrentlyLiked
                };
              }
              return reply;
            })
          };
        }
        return comment;
      }));

      await toggleReplyLike(replyId);
    } catch (error) {
      console.error('Like failed:', error);
      const isCurrentlyLiked = likedReplies[replyId];
      setLikedReplies(prev => ({
        ...prev,
        [replyId]: !prev[replyId]
      }));

      setComments(prev => prev.map(comment => {
        if (comment.comment_id === commentId && comment.replies) {
          return {
            ...comment,
            replies: comment.replies.map(reply => {
              if (reply.reply_id === replyId) {
                return {
                  ...reply,
                  likes: isCurrentlyLiked ? reply.likes + 1 : reply.likes - 1,
                  userHasLiked: isCurrentlyLiked
                };
              }
              return reply;
            })
          };
        }
        return comment;
      }));
    }
  };

  const handleCommentSubmit = async (e) => {
    e.preventDefault();

    if (!isAuthenticated) {
      setModalAction('comment');
      setShowLoginModal(true);
      return;
    }

    if (!newComment.trim()) return;

    try {
      await submitComment(id, newComment);
      const commentsData = await loadComments(id);
      setComments(commentsData.list || []);
      setNewComment('');
    } catch (error) {
      console.error('Failed to post comment:', error);
    }
  };

  const handleReplyClick = (commentId, username) => {
    if (!isAuthenticated) {
      setModalAction('comment');
      setShowLoginModal(true);
      return;
    }

    setReplyToComment({ id: commentId, username });
    setReplyContent('');
    setExpandedComments(prev => ({
      ...prev,
      [commentId]: true
    }));
  };

  const handleReplySubmit = async (e) => {
    e.preventDefault();

    if (!isAuthenticated) {
      setModalAction('comment');
      setShowLoginModal(true);
      return;
    }

    if (!replyContent.trim() || !replyToComment) return;

    try {
      await submitReply(id, replyToComment.id, replyContent);
      const commentsData = await loadComments(id);
      setComments(commentsData.list || []);
      setReplyContent('');
      setReplyToComment(null);
    } catch (error) {
      console.error('Failed to post reply:', error);
    }
  };

  const handleCancelReply = () => {
    setReplyContent('');
    setReplyToComment(null);
  };

  const handleResourceLike = async () => {
    if (!isAuthenticated) {
      setModalAction('resourceLike');
      setShowLoginModal(true);
      return;
    }

    try {
      const wasLiked = isLiked;
      setIsLiked(!wasLiked);

      setResource(prev => ({
        ...prev,
        likes: wasLiked ? prev.likes - 1 : prev.likes + 1,
        user_has_liked: !wasLiked
      }));

      if (wasLiked) {
        await toggleResourceUnlike(id);
      } else {
        await toggleResourceLike(id);
      }
    } catch (error) {
      console.error('Like failed:', error);
      const wasLiked = isLiked;
      setIsLiked(!wasLiked);

      setResource(prev => ({
        ...prev,
        likes: wasLiked ? prev.likes + 1 : prev.likes - 1,
        user_has_liked: wasLiked
      }));
    }
  };

  const handleDownload = async () => {
    if (!isAuthenticated) {
      setModalAction('download');
      setShowLoginModal(true);
      return;
    }

    try {
      await downloadResourceFile(id);
      alert('Download started!');
    } catch (error) {
      console.error('Download failed:', error);
      alert('Download failed: ' + error.message);
    }
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
      </div>
    );
  }

  if (!resource) {
    return (
      <div className="error-container">
        <h2>Resource not found</h2>
      </div>
    );
  }

  return (
    <div className="resource-detail-page">
      <div className="resource-card-detail">
        <div className="resource-header">
          <h1 className="resource-title">{resource.title}</h1>
          <div className="resource-meta">
            <span className="badge bg-primary">{categoryMap[resource.category] || resource.category}</span>
            <span className="meta-item">
              <i className="bi bi-calendar"></i> {resource.upload_date}
            </span>
            <span className="meta-item">
              <i className="bi bi-download"></i> {resource.downloads} downloads
            </span>
            <span className="meta-item">
              <i className="bi bi-hdd"></i> {resource.size}
            </span>
            <span className="meta-item">
              Likes
              <button
                className={`btn btn-sm btn-like ${isLiked ? 'liked' : ''}`}
                onClick={handleResourceLike}
              >
                <i className={`bi bi-${isLiked ? 'heart-fill' : 'heart'}`}></i>
                {resource.likes}
              </button>
            </span>
          </div>
        </div>

        <div className="resource-body">
          <div className="resource-description">
            <h3>Description</h3>
            <p style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word', lineHeight: '1.8' }}>{resource.description}</p>
          </div>

          <div className="resource-tags" style={{ marginTop: '30px' }}>
            <h4>Tags</h4>
            <div className="tags-container">
              {resource.tags.map((tag, index) => (
                <span key={index} className="tag-badge">{tag}</span>
              ))}
            </div>
          </div>

          <div className="resource-uploader">
            <h4>Uploader</h4>
            <div className="uploader-info">
              <i className="bi bi-person-circle avatar-icon"></i>
              <span>{resource.uploader.username}</span>
            </div>
          </div>
        </div>

        <div className="resource-footer">
          <h3>Download</h3>
          <div className="download-links">
            <button
              onClick={handleDownload}
              className="btn btn-download btn-primary"
            >
              <i className="bi bi-download"></i> Direct Download
            </button>

            {resource.download_links && resource.download_links
              .filter(link => link.url && link.url.trim() !== '')
              .map((link, index) => (
                <a
                  key={index}
                  href={link.url}
                  className="btn btn-download"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <i className="bi bi-download"></i> {link.platform || 'Download Link'}
                </a>
              ))
            }
          </div>
        </div>
      </div>

      <div className="comments-section">
        <h3 className="section-title">
          <i className="bi bi-chat-dots"></i> Comments ({comments.length})
        </h3>

        <form onSubmit={handleCommentSubmit} className="comment-form">
          <div className="form-group">
            <textarea
              className="form-control"
              rows="3"
              placeholder={isAuthenticated ? "Write your comment..." : "Please login to comment"}
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              disabled={!isAuthenticated}
            ></textarea>
          </div>
          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={!isAuthenticated}>
              <i className="bi bi-send"></i> Post Comment
            </button>
          </div>
        </form>

        <div className="comments-list">
          {comments.map((comment, index) => (
            <div key={comment.comment_id || index} className="comment-item">
              <div className="comment-avatar">
                <i className="bi bi-person-circle avatar-icon"></i>
              </div>
              <div className="comment-content">
                <div className="comment-header">
                  <span className="comment-author">{comment.username}</span>
                </div>
                <div className="comment-text">{comment.content}</div>
                <div className="comment-actions">
                  <button
                    className={`btn btn-sm btn-link ${likedComments[comment.comment_id] ? 'liked' : ''}`}
                    onClick={() => handleCommentLike(comment.comment_id)}
                  >
                    <i className={`bi bi-${likedComments[comment.comment_id] ? 'heart-fill' : 'heart'}`}></i> {comment.likes}
                  </button>
                  <button
                    className="btn btn-sm btn-link"
                    onClick={() => handleReplyClick(comment.comment_id, comment.username)}
                  >
                    <i className="bi bi-reply"></i> Reply
                  </button>
                  <span className="comment-date">{comment.created_at}</span>
                </div>

                {comment.replies && comment.replies.length > 0 && (
                  <div className="comment-replies">
                    {!expandedComments[comment.comment_id] ? (
                      <button
                        className="btn btn-sm btn-link expand-btn"
                        onClick={() => toggleExpand(comment.comment_id)}
                      >
                        Show {comment.replies.length} replies
                      </button>
                    ) : (
                      <>
                        {comment.replies.slice(0, visibleReplyCounts[comment.comment_id] || 3).map((reply) => (
                          <div key={reply.reply_id || index} className="reply-item">
                            <div className="reply-author">{reply.username}</div>
                            <div className="reply-text">{reply.content}</div>
                            <div className="reply-actions">
                              <button
                                className={`btn btn-sm btn-link reply-like-btn ${likedReplies[reply.reply_id] ? 'liked' : ''}`}
                                onClick={() => handleReplyLike(comment.comment_id, reply.reply_id)}
                              >
                                <i className={`bi bi-${likedReplies[reply.reply_id] ? 'heart-fill' : 'heart'}`}></i> {reply.likes}
                              </button>
                              <span className="reply-date">{reply.created_at}</span>
                            </div>
                          </div>
                        ))}

                        {(visibleReplyCounts[comment.comment_id] || 3) < comment.replies.length ? (
                          <button
                            className="btn btn-sm btn-link load-more-btn"
                            onClick={() => handleLoadMoreReplies(comment.comment_id, comment.replies.length)}
                          >
                            Show more ({comment.replies.length - (visibleReplyCounts[comment.comment_id] || 3)} more)
                          </button>
                        ) : (
                          <button
                            className="btn btn-sm btn-link collapse-btn"
                            onClick={() => toggleExpand(comment.comment_id)}
                          >
                            Collapse replies
                          </button>
                        )}

                        {replyToComment && replyToComment.id === comment.comment_id && (
                          <form onSubmit={handleReplySubmit} className="reply-form">
                            <div className="form-group">
                              <textarea
                                className="form-control"
                                rows="2"
                                placeholder={`Reply to @${replyToComment.username}...`}
                                value={replyContent}
                                onChange={(e) => setReplyContent(e.target.value)}
                                autoFocus
                              ></textarea>
                            </div>
                            <div className="reply-form-actions">
                              <button
                                type="submit"
                                className="btn btn-sm reply-btn"
                                style={{ height: '36px', padding: '0.25rem 0.75rem' }}
                              >
                                Send
                              </button>
                              <button
                                type="button"
                                className="btn btn-sm reply-btn"
                                style={{ height: '36px', padding: '0.25rem 0.75rem' }}
                                onClick={handleCancelReply}
                              >
                                Cancel
                              </button>
                            </div>
                          </form>
                        )}
                      </>
                    )}
                  </div>
                )}

                {(!comment.replies || comment.replies.length === 0) && replyToComment && replyToComment.id === comment.comment_id && (
                  <form onSubmit={handleReplySubmit} className="reply-form">
                    <div className="form-group">
                      <textarea
                        className="form-control"
                        rows="2"
                        placeholder={`Reply to @${replyToComment.username}...`}
                        value={replyContent}
                        onChange={(e) => setReplyContent(e.target.value)}
                        autoFocus
                      ></textarea>
                    </div>
                    <div className="reply-form-actions">
                      <button
                        type="submit"
                        className="btn btn-sm reply-btn"
                        style={{ height: '36px', padding: '0.25rem 0.75rem' }}
                      >
                        Send
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm reply-btn"
                        style={{ height: '36px', padding: '0.25rem 0.75rem' }}
                        onClick={handleCancelReply}
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {showLoginModal && (
        <>
          <div
            className="modal fade show"
            id="loginModal"
            tabIndex="-1"
            aria-labelledby="loginModalLabel"
            aria-hidden="true"
            style={{ display: 'block' }}
            onClick={() => setShowLoginModal(false)}
          >
            <div
              className="modal-dialog modal-dialog-centered"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="modal-content">
                <div className="modal-header">
                  <h1 className="modal-title fs-5" id="loginModalLabel">
                    <i className="bi bi-exclamation-circle text-primary"></i> Login Required
                  </h1>
                  <button
                    type="button"
                    className="btn-close"
                    aria-label="Close"
                    onClick={() => setShowLoginModal(false)}
                  ></button>
                </div>
                <div className="modal-body text-center py-4">
                  <p className="mb-0 fs-6">
                    {modalAction === 'comment' ? 'Please login to comment' : 'Please login to like'}
                  </p>
                </div>
                <div className="modal-footer border-0 justify-content-center">
                  <button
                    type="button"
                    className="btn btn-outline-secondary px-4"
                    onClick={() => setShowLoginModal(false)}
                  >
                    Cancel
                  </button>
                  <Link
                    to="/auth/login"
                    className="btn btn-primary px-4"
                    onClick={() => setShowLoginModal(false)}
                  >
                    Login
                  </Link>
                </div>
              </div>
            </div>
          </div>
          <div className="modal-backdrop fade show"></div>
        </>
      )}
    </div>
  );
};

export default ResourceDetail;
