import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import dayjs from 'dayjs'
import relativeTime from 'dayjs/plugin/relativeTime'
import 'dayjs/locale/zh-cn'
import { postApi, userApi, rewardApi } from '../../api/index.js'
import useAuthStore from '../../store/useAuthStore.js'
import RewardButton from '../../components/RewardButton.jsx'
import './PostDetail.css'

dayjs.extend(relativeTime)
dayjs.locale('zh-cn')

function PostDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { isLoggedIn, user } = useAuthStore()
  const [post, setPost] = useState(null)
  const [comments, setComments] = useState([])
  const [commentText, setCommentText] = useState('')
  const [replyTo, setReplyTo] = useState(null)
  const [loading, setLoading] = useState(true)
  const [commentsLoading, setCommentsLoading] = useState(false)
  const [isLiked, setIsLiked] = useState(false)
  const [isFollowed, setIsFollowed] = useState(false)
  const [likeCount, setLikeCount] = useState(0)
  const [commentCount, setCommentCount] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [audioProgress, setAudioProgress] = useState(0)
  const audioRef = useRef(null)
  const commentsEndRef = useRef(null)
  const [rewardCount, setRewardCount] = useState(0)
  const [rewardAmount, setRewardAmount] = useState(0)

  useEffect(() => {
    fetchPostDetail()
    fetchComments()
    fetchRewardStats()
  }, [id])

  const fetchRewardStats = async () => {
    try {
      const data = await rewardApi.getRewardStats({ target_type: 1, target_id: id })
      setRewardCount(data?.count || 0)
      setRewardAmount(data?.total_amount || 0)
    } catch (e) {
      console.error('获取打赏统计失败', e)
    }
  }

  useEffect(() => {
    if (audioRef.current) {
      const audio = audioRef.current
      const updateProgress = () => {
        if (audio.duration) {
          setAudioProgress((audio.currentTime / audio.duration) * 100)
        }
      }
      audio.addEventListener('timeupdate', updateProgress)
      audio.addEventListener('ended', () => setIsPlaying(false))
      return () => {
        audio.removeEventListener('timeupdate', updateProgress)
        audio.removeEventListener('ended', () => setIsPlaying(false))
      }
    }
  }, [post?.audio_url])

  const fetchPostDetail = async () => {
    try {
      setLoading(true)
      const data = await postApi.getPostDetail(id)
      setPost(data)
      setIsLiked(data.is_liked || false)
      setIsFollowed(data.author?.is_followed || false)
      setLikeCount(data.like_count || 0)
      setCommentCount(data.comment_count || 0)
    } catch (e) {
      console.error('获取帖子详情失败', e)
    } finally {
      setLoading(false)
    }
  }

  const fetchComments = async () => {
    try {
      setCommentsLoading(true)
      const res = await postApi.getComments(id, { page: 1, page_size: 50 })
      const list = res.list || res.data || []
      setComments(list)
    } catch (e) {
      console.error('获取评论列表失败', e)
    } finally {
      setCommentsLoading(false)
    }
  }

  const handleLike = async () => {
    if (!isLoggedIn) {
      navigate('/login')
      return
    }
    try {
      await postApi.likePost(id)
      setIsLiked(!isLiked)
      setLikeCount((prev) => (isLiked ? prev - 1 : prev + 1))
    } catch (e) {
      console.error('点赞失败', e)
    }
  }

  const handleFollow = async () => {
    if (!isLoggedIn) {
      navigate('/login')
      return
    }
    try {
      if (isFollowed) {
        await userApi.unfollowUser(post.author_id)
      } else {
        await userApi.followUser(post.author_id)
      }
      setIsFollowed(!isFollowed)
    } catch (e) {
      console.error('关注失败', e)
    }
  }

  const handleSubmitComment = async () => {
    if (!isLoggedIn) {
      navigate('/login')
      return
    }
    if (!commentText.trim()) return

    try {
      const data = {
        content: commentText.trim(),
        ...(replyTo && { reply_to: replyTo.id, reply_to_user: replyTo.user_id }),
      }
      const newComment = await postApi.createComment(id, data)
      setComments((prev) => [...prev, newComment])
      setCommentCount((prev) => prev + 1)
      setCommentText('')
      setReplyTo(null)

      setTimeout(() => {
        commentsEndRef.current?.scrollIntoView({ behavior: 'smooth' })
      }, 100)
    } catch (e) {
      console.error('发布评论失败', e)
    }
  }

  const handleReply = (comment) => {
    if (!isLoggedIn) {
      navigate('/login')
      return
    }
    setReplyTo({
      id: comment.id,
      user_id: comment.user_id,
      nickname: comment.nickname || comment.username,
    })
  }

  const cancelReply = () => {
    setReplyTo(null)
  }

  const togglePlay = () => {
    if (!audioRef.current) return
    if (isPlaying) {
      audioRef.current.pause()
    } else {
      audioRef.current.play()
    }
    setIsPlaying(!isPlaying)
  }

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: post?.title,
        text: post?.content?.slice(0, 100),
        url: window.location.href,
      })
    } else {
      navigator.clipboard.writeText(window.location.href)
      alert('链接已复制到剪贴板')
    }
  }

  const formatTime = (time) => {
    return dayjs(time).fromNow()
  }

  const formatFullTime = (time) => {
    return dayjs(time).format('YYYY-MM-DD HH:mm')
  }

  if (loading) {
    return (
      <div className="post-detail-page">
        <div className="loading-container">
          <div className="loading-text">加载中...</div>
        </div>
      </div>
    )
  }

  if (!post) {
    return (
      <div className="post-detail-page">
        <div className="empty">帖子不存在或已被删除</div>
      </div>
    )
  }

  return (
    <div className="post-detail-page">
      <div className="post-detail-card card">
        <div className="detail-header">
          <div className="author-section">
            <img
              src={post.author_avatar || post.author?.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${post.author_id || id}`}
              alt="avatar"
              className="avatar avatar-lg"
              onClick={() => navigate(`/users/${post.author_id}`)}
            />
            <div className="author-info">
              <span
                className="author-name"
                onClick={() => navigate(`/users/${post.author_id}`)}
              >
                {post.author_nickname || post.author?.nickname || post.author_username || '戏迷'}
              </span>
              <span className="post-time">{formatFullTime(post.created_at)}</span>
            </div>
          </div>
          {user?.id !== post.author_id && (
            <button
              className={`follow-btn ${isFollowed ? 'followed' : ''}`}
              onClick={handleFollow}
            >
              {isFollowed ? '已关注' : '+ 关注'}
            </button>
          )}
        </div>

        <h1 className="detail-title">{post.title}</h1>

        <div className="detail-tags">
          {post.opera_type && <span className="tag tag-opera">{post.opera_type}</span>}
          {post.post_type && post.post_type !== 'normal' && (
            <span className="tag tag-type">
              {post.post_type === 'singing' ? '唱段' : post.post_type === 'review' ? '观后感' : '普通'}
            </span>
          )}
        </div>

        <div className="detail-content">
          {post.content?.split('\n').map((paragraph, idx) => (
            <p key={idx}>{paragraph}</p>
          ))}
        </div>

        {post.images && post.images.length > 0 && (
          <div className="detail-images">
            {post.images.map((img, idx) => (
              <div key={idx} className="detail-image">
                <img src={img} alt="" />
              </div>
            ))}
          </div>
        )}

        {post.audio_url && (
          <div className="detail-audio">
            <audio ref={audioRef} src={post.audio_url} preload="metadata" />
            <div className="audio-player">
              <button className="audio-play-btn-large" onClick={togglePlay}>
                <span className="play-icon-large">{isPlaying ? '❚❚' : '▶'}</span>
              </button>
              <div className="audio-info-large">
                <span className="audio-name-large">{post.audio_name || '唱段音频'}</span>
                <div className="audio-progress-bar">
                  <div
                    className="audio-progress-fill"
                    style={{ width: `${audioProgress}%` }}
                  />
                </div>
              </div>
              <span className="audio-duration-large">{post.audio_duration || '0:00'}</span>
            </div>
          </div>
        )}

        <div className="detail-actions">
          <button className={`action-btn ${isLiked ? 'liked' : ''}`} onClick={handleLike}>
            <span className="action-icon">{isLiked ? '❤️' : '🤍'}</span>
            <span className="action-text">{likeCount}</span>
          </button>
          <button className="action-btn">
            <span className="action-icon">💬</span>
            <span className="action-text">{commentCount}</span>
          </button>
          <div className="action-btn">
            <span className="action-icon">🎁</span>
            <span className="action-text">
              {rewardCount}人打赏 · ¥{Number(rewardAmount).toFixed(2)}
            </span>
          </div>
          <button className="action-btn" onClick={handleShare}>
            <span className="action-icon">📤</span>
            <span className="action-text">分享</span>
          </button>
        </div>

        <div className="reward-section">
          <RewardButton
            postId={Number(id)}
            targetType={1}
            onSuccess={fetchRewardStats}
          />
        </div>
      </div>

      <div className="comments-section">
        <div className="comments-header">
          <h3 className="comments-title">评论 ({commentCount})</h3>
        </div>

        {commentsLoading ? (
          <div className="loading-text">加载评论中...</div>
        ) : comments.length === 0 ? (
          <div className="empty-comments">
            <p>暂无评论，快来抢沙发吧~</p>
          </div>
        ) : (
          <div className="comments-list">
            {comments.map((comment) => (
              <div key={comment.id} className="comment-item">
                <img
                  src={comment.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${comment.user_id}`}
                  alt="avatar"
                  className="avatar avatar-sm"
                  onClick={() => navigate(`/users/${comment.user_id}`)}
                />
                <div className="comment-content">
                  <div className="comment-header">
                    <span
                      className="comment-author"
                      onClick={() => navigate(`/users/${comment.user_id}`)}
                    >
                      {comment.nickname || comment.username || '戏迷'}
                    </span>
                    <span className="comment-time">{formatTime(comment.created_at)}</span>
                  </div>
                  {comment.reply_to_nickname && (
                    <div className="comment-reply-to">
                      回复 @{comment.reply_to_nickname}
                    </div>
                  )}
                  <p className="comment-text">{comment.content}</p>
                  <button className="reply-btn" onClick={() => handleReply(comment)}>
                    回复
                  </button>
                </div>
              </div>
            ))}
            <div ref={commentsEndRef} />
          </div>
        )}
      </div>

      <div className="comment-input-section">
        {replyTo && (
          <div className="reply-to-bar">
            <span className="reply-to-text">回复 @{replyTo.nickname}</span>
            <button className="cancel-reply-btn" onClick={cancelReply}>
              ✕
            </button>
          </div>
        )}
        <div className="comment-input-wrapper">
          <input
            type="text"
            className="comment-input"
            placeholder={replyTo ? `回复 @${replyTo.nickname}...` : '写下你的评论...'}
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSubmitComment()}
          />
          <button
            className={`send-btn ${commentText.trim() ? 'active' : ''}`}
            onClick={handleSubmitComment}
            disabled={!commentText.trim()}
          >
            发送
          </button>
        </div>
      </div>
    </div>
  )
}

export default PostDetail
