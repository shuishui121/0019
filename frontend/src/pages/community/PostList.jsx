import { useState, useEffect, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import dayjs from 'dayjs'
import relativeTime from 'dayjs/plugin/relativeTime'
import 'dayjs/locale/zh-cn'
import { postApi } from '../../api/index.js'
import useAuthStore from '../../store/useAuthStore.js'
import './PostList.css'

dayjs.extend(relativeTime)
dayjs.locale('zh-cn')

const tabs = [
  { key: 'all', label: '全部' },
  { key: '京剧', label: '京剧' },
  { key: '越剧', label: '越剧' },
  { key: '黄梅戏', label: '黄梅戏' },
  { key: '评剧', label: '评剧' },
  { key: '豫剧', label: '豫剧' },
]

function PostList() {
  const navigate = useNavigate()
  const { isLoggedIn } = useAuthStore()
  const [activeTab, setActiveTab] = useState('all')
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(false)
  const [hasMore, setHasMore] = useState(true)
  const [page, setPage] = useState(1)
  const pageSize = 10
  const observerRef = useRef()
  const loadingRef = useRef(false)

  useEffect(() => {
    setPosts([])
    setPage(1)
    setHasMore(true)
    fetchPosts(1)
  }, [activeTab])

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !loadingRef.current) {
          loadMore()
        }
      },
      { threshold: 0.1 }
    )

    if (observerRef.current) {
      observer.observe(observerRef.current)
    }

    return () => observer.disconnect()
  }, [hasMore])

  const fetchPosts = async (pageNum) => {
    if (loadingRef.current) return
    loadingRef.current = true
    setLoading(true)

    try {
      const params = {
        page: pageNum,
        page_size: pageSize,
      }
      if (activeTab !== 'all') {
        params.opera_type = activeTab
      }

      const res = await postApi.getPostList(params)
      const list = res.list || res.data || []

      if (pageNum === 1) {
        setPosts(list)
      } else {
        setPosts((prev) => [...prev, ...list])
      }

      if (list.length < pageSize) {
        setHasMore(false)
      }
    } catch (e) {
      console.error('获取帖子列表失败', e)
    } finally {
      setLoading(false)
      loadingRef.current = false
    }
  }

  const loadMore = () => {
    if (!hasMore || loadingRef.current) return
    const nextPage = page + 1
    setPage(nextPage)
    fetchPosts(nextPage)
  }

  const handleCreatePost = () => {
    if (!isLoggedIn) {
      navigate('/login')
      return
    }
    navigate('/post/create')
  }

  const handlePostClick = (id) => {
    navigate(`/posts/${id}`)
  }

  const formatTime = (time) => {
    return dayjs(time).fromNow()
  }

  const getContentSummary = (content, maxLength = 100) => {
    if (!content) return ''
    const text = content.replace(/<[^>]*>/g, '')
    if (text.length <= maxLength) return text
    return text.slice(0, maxLength) + '...'
  }

  return (
    <div className="post-list-page">
      <div className="page-header">
        <h1 className="page-title">票友社区</h1>
        <button className="create-post-btn" onClick={handleCreatePost}>
          <span className="plus-icon">+</span>
          发帖
        </button>
      </div>

      <div className="tabs-container">
        <div className="tabs-scroll">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              className={`tab-item ${activeTab === tab.key ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.key)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="post-list">
        {posts.length === 0 && !loading ? (
          <div className="empty">
            <p>暂无帖子</p>
            <button className="btn btn-primary mt-16" onClick={handleCreatePost}>
              发布第一篇帖子
            </button>
          </div>
        ) : (
          posts.map((post) => (
            <div
              key={post.id}
              className="post-card card"
              onClick={() => handlePostClick(post.id)}
            >
              <div className="post-header">
                <img
                  src={post.author_avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${post.author_id || post.id}`}
                  alt="avatar"
                  className="avatar"
                />
                <div className="post-author-info">
                  <span className="author-name">{post.author_nickname || post.author_username || '戏迷'}</span>
                  <span className="post-time">{formatTime(post.created_at)}</span>
                </div>
              </div>

              <h3 className="post-title">{post.title}</h3>

              {post.opera_type && (
                <div className="post-tags">
                  <span className="tag tag-opera">{post.opera_type}</span>
                  {post.post_type && post.post_type !== 'normal' && (
                    <span className="tag tag-type">
                      {post.post_type === 'singing' ? '唱段' : post.post_type === 'review' ? '观后感' : '普通'}
                    </span>
                  )}
                </div>
              )}

              <p className="post-content">{getContentSummary(post.content)}</p>

              {post.images && post.images.length > 0 && (
                <div className="post-images">
                  {post.images.slice(0, 3).map((img, idx) => (
                    <div key={idx} className="post-image">
                      <img src={img} alt="" />
                    </div>
                  ))}
                  {post.images.length > 3 && (
                    <div className="more-images">+{post.images.length - 3}</div>
                  )}
                </div>
              )}

              {post.audio_url && (
                <div className="post-audio">
                  <button className="audio-play-btn">
                    <span className="play-icon">▶</span>
                  </button>
                  <div className="audio-info">
                    <span className="audio-name">{post.audio_name || '唱段音频'}</span>
                    <span className="audio-duration">{post.audio_duration || '0:00'}</span>
                  </div>
                </div>
              )}

              <div className="post-footer">
                <div className="stat-item">
                  <span className="stat-icon">👁️</span>
                  <span className="stat-count">{post.view_count || 0}</span>
                </div>
                <div className="stat-item">
                  <span className="stat-icon">💬</span>
                  <span className="stat-count">{post.comment_count || 0}</span>
                </div>
                <div className="stat-item">
                  <span className="stat-icon">❤️</span>
                  <span className="stat-count">{post.like_count || 0}</span>
                </div>
              </div>
            </div>
          ))
        )}

        <div ref={observerRef} className="load-more-trigger">
          {loading && <div className="loading-text">加载中...</div>}
          {!hasMore && posts.length > 0 && <div className="no-more-text">没有更多了</div>}
        </div>
      </div>

      <div className="mobile-create-btn" onClick={handleCreatePost}>
        <span className="plus-icon">+</span>
      </div>
    </div>
  )
}

export default PostList
