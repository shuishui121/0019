import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import dayjs from 'dayjs'
import { ticketApi, postApi, activityApi } from '../api/index.js'
import useAuthStore from '../store/useAuthStore.js'
import './Home.css'

function Home() {
  const navigate = useNavigate()
  const { isLoggedIn } = useAuthStore()
  const [bannerShows, setBannerShows] = useState([])
  const [hotShows, setHotShows] = useState([])
  const [hotPosts, setHotPosts] = useState([])
  const [upcomingActivities, setUpcomingActivities] = useState([])
  const [currentBanner, setCurrentBanner] = useState(0)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchData()
  }, [])

  useEffect(() => {
    if (bannerShows.length > 0) {
      const timer = setInterval(() => {
        setCurrentBanner((prev) => (prev + 1) % bannerShows.length)
      }, 4000)
      return () => clearInterval(timer)
    }
  }, [bannerShows])

  const fetchData = async () => {
    try {
      setLoading(true)
      const [showsRes, postsRes, activitiesRes] = await Promise.all([
        ticketApi.getShows({ page: 1, page_size: 10, sort: 'hot' }),
        postApi.getPostList({ page: 1, page_size: 5, sort: 'hot' }),
        activityApi.getActivityList({ page: 1, page_size: 4, status: 'upcoming' }),
      ])

      const shows = showsRes.list || showsRes.data || []
      setBannerShows(shows.slice(0, 3))
      setHotShows(shows)

      setHotPosts(postsRes.list || postsRes.data || [])
      setUpcomingActivities(activitiesRes.list || activitiesRes.data || [])
    } catch (e) {
      console.error('获取首页数据失败', e)
    } finally {
      setLoading(false)
    }
  }

  const quickEntries = [
    { icon: '🎭', label: '演出购票', path: '/shows', color: '#c41e3a' },
    { icon: '💬', label: '票友社区', path: '/posts', color: '#d4a574' },
    { icon: '👥', label: '活动约伴', path: '/activities', color: '#52c41a' },
    { icon: '👤', label: '个人中心', path: isLoggedIn ? '/user/center' : '/login', color: '#1890ff' },
  ]

  const handleQuickEntry = (entry) => {
    navigate(entry.path)
  }

  return (
    <div className="home-page">
      <div className="banner-section">
        {bannerShows.length > 0 ? (
          <>
            <div className="banner-wrapper">
              {bannerShows.map((show, index) => (
                <div
                  key={show.id}
                  className={`banner-slide ${index === currentBanner ? 'active' : ''}`}
                  style={{
                    backgroundImage: `linear-gradient(rgba(0,0,0,0.3), rgba(0,0,0,0.5)), url(${show.cover_image || 'https://picsum.photos/1200/400?random=' + show.id})`,
                  }}
                >
                  <div className="banner-content container">
                    <h2 className="banner-title">{show.title}</h2>
                    <p className="banner-desc">{show.description || show.theater_name || ''}</p>
                    <Link to={`/shows/${show.id}`} className="btn btn-primary banner-btn">
                      立即购票
                    </Link>
                  </div>
                </div>
              ))}
            </div>
            <div className="banner-dots">
              {bannerShows.map((_, index) => (
                <span
                  key={index}
                  className={`dot ${index === currentBanner ? 'active' : ''}`}
                  onClick={() => setCurrentBanner(index)}
                />
              ))}
            </div>
          </>
        ) : (
          <div className="banner-placeholder">
            <div className="banner-content container">
              <h2 className="banner-title">戏迷社区</h2>
              <p className="banner-desc">江南戏迷的精神家园</p>
            </div>
          </div>
        )}
      </div>

      <div className="quick-entry-section container">
        <div className="quick-entry-grid">
          {quickEntries.map((entry) => (
            <div
              key={entry.label}
              className="quick-entry-item"
              onClick={() => handleQuickEntry(entry)}
            >
              <div className="entry-icon" style={{ background: entry.color + '15', color: entry.color }}>
                {entry.icon}
              </div>
              <span className="entry-label">{entry.label}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="section container">
        <div className="section-header">
          <h3 className="section-title">
            <span className="title-bar" />
            热门演出
          </h3>
          <Link to="/shows" className="section-more">
            查看更多 →
          </Link>
        </div>
        <div className="hot-shows-scroll">
          {loading ? (
            <div className="loading-text">加载中...</div>
          ) : hotShows.length > 0 ? (
            hotShows.map((show) => (
              <Link key={show.id} to={`/shows/${show.id}`} className="show-card">
                <div className="show-cover">
                  <img
                    src={show.cover_image || 'https://picsum.photos/300/400?random=' + show.id}
                    alt={show.title}
                  />
                  {show.tag && <span className="show-tag">{show.tag}</span>}
                </div>
                <div className="show-info">
                  <h4 className="show-title">{show.title}</h4>
                  <p className="show-theater">{show.theater_name || '大剧院'}</p>
                  <div className="show-bottom">
                    <span className="show-price">
                      <span className="price-symbol">¥</span>
                      {show.min_price || 80}
                      <span className="price-suffix">起</span>
                    </span>
                    <span className="show-date">
                      {dayjs(show.start_time).format('MM.DD')}
                    </span>
                  </div>
                </div>
              </Link>
            ))
          ) : (
            <div className="empty">暂无演出数据</div>
          )}
        </div>
      </div>

      <div className="section container">
        <div className="section-header">
          <h3 className="section-title">
            <span className="title-bar" />
            热门帖子
          </h3>
          <Link to="/posts" className="section-more">
            查看更多 →
          </Link>
        </div>
        <div className="post-list">
          {loading ? (
            <div className="loading-text">加载中...</div>
          ) : hotPosts.length > 0 ? (
            hotPosts.map((post) => (
              <Link key={post.id} to={`/posts/${post.id}`} className="post-item card">
                <div className="post-header">
                  <img
                    src={post.author_avatar || 'https://api.dicebear.com/7.x/avataaars/svg?seed=' + post.author_id}
                    alt="avatar"
                    className="avatar avatar-sm"
                  />
                  <div className="post-author">
                    <span className="author-name">{post.author_nickname || post.author_username || '戏迷'}</span>
                    <span className="post-time">{dayjs(post.created_at).fromNow()}</span>
                  </div>
                </div>
                <h4 className="post-title">{post.title}</h4>
                {post.tags && post.tags.length > 0 && (
                  <div className="post-tags">
                    {post.tags.map((tag, idx) => (
                      <span key={idx} className="tag tag-primary">{tag}</span>
                    ))}
                  </div>
                )}
                {post.opera_type && (
                  <div className="post-tags">
                    <span className="tag tag-primary">{post.opera_type}</span>
                  </div>
                )}
                <div className="post-stats">
                  <span className="stat-item">💬 {post.comment_count || 0}</span>
                  <span className="stat-item">❤️ {post.like_count || 0}</span>
                  <span className="stat-item">👁️ {post.view_count || 0}</span>
                </div>
              </Link>
            ))
          ) : (
            <div className="empty">暂无帖子数据</div>
          )}
        </div>
      </div>

      <div className="section container">
        <div className="section-header">
          <h3 className="section-title">
            <span className="title-bar" />
            即将开始的活动
          </h3>
          <Link to="/activities" className="section-more">
            查看更多 →
          </Link>
        </div>
        <div className="activity-list">
          {loading ? (
            <div className="loading-text">加载中...</div>
          ) : upcomingActivities.length > 0 ? (
            upcomingActivities.map((activity) => (
              <Link key={activity.id} to={`/activities/${activity.id}`} className="activity-card card">
                <div className="activity-date">
                  <span className="date-month">{dayjs(activity.start_time).format('MM月')}</span>
                  <span className="date-day">{dayjs(activity.start_time).format('DD')}</span>
                </div>
                <div className="activity-info">
                  <h4 className="activity-title">{activity.title}</h4>
                  <p className="activity-desc">{activity.description || activity.location || ''}</p>
                  <div className="activity-meta">
                    <span className="meta-item">📍 {activity.location || '待定'}</span>
                    <span className="meta-item">👥 {activity.participant_count || 0}人参加</span>
                  </div>
                </div>
              </Link>
            ))
          ) : (
            <div className="empty">暂无活动数据</div>
          )}
        </div>
      </div>
    </div>
  )
}

export default Home
