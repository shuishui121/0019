import { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import dayjs from 'dayjs'
import { userApi, postApi } from '../../api/index.js'
import useAuthStore from '../../store/useAuthStore.js'
import './Profile.css'

function Profile() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { isLoggedIn, user: currentUser } = useAuthStore()
  const [user, setUser] = useState(null)
  const [posts, setPosts] = useState([])
  const [works, setWorks] = useState([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('posts')
  const [isFollowing, setIsFollowing] = useState(false)
  const [followLoading, setFollowLoading] = useState(false)

  useEffect(() => {
    fetchUserData()
    fetchPosts()
    fetchWorks()
  }, [id])

  const fetchUserData = async () => {
    try {
      setLoading(true)
      const data = await userApi.getUserProfile(id)
      setUser(data)
      setIsFollowing(data.is_following || false)
    } catch (e) {
      console.error('获取用户信息失败', e)
    } finally {
      setLoading(false)
    }
  }

  const fetchPosts = async () => {
    try {
      const res = await userApi.getUserPosts(id, { page: 1, page_size: 10 })
      setPosts(res.list || res.data || [])
    } catch (e) {
      console.error('获取用户帖子失败', e)
    }
  }

  const fetchWorks = async () => {
    try {
      const res = await userApi.getMyWorks?.({ page: 1, page_size: 10 }) || { list: [] }
      setWorks(res.list || res.data || [])
    } catch (e) {
      console.error('获取用户作品失败', e)
    }
  }

  const isOwnProfile = () => {
    if (!currentUser || !user) return false
    return currentUser.id === user.id
  }

  const handleFollow = async () => {
    if (!isLoggedIn) {
      navigate('/login')
      return
    }
    if (followLoading) return

    try {
      setFollowLoading(true)
      if (isFollowing) {
        await userApi.unfollowUser(id)
        setIsFollowing(false)
        if (user) {
          setUser({ ...user, follower_count: (user.follower_count || 0) - 1 })
        }
      } else {
        await userApi.followUser(id)
        setIsFollowing(true)
        if (user) {
          setUser({ ...user, follower_count: (user.follower_count || 0) + 1 })
        }
      }
    } catch (e) {
      console.error('关注/取消关注失败', e)
      alert(e.message || '操作失败，请重试')
    } finally {
      setFollowLoading(false)
    }
  }

  if (loading && !user) {
    return (
      <div className="profile-page page">
        <div className="loading-state">
          <div className="loading-spinner"></div>
          <p>加载中...</p>
        </div>
      </div>
    )
  }

  if (!user) {
    return (
      <div className="profile-page page">
        <div className="empty-state card">
          <p>用户不存在</p>
        </div>
      </div>
    )
  }

  return (
    <div className="profile-page page">
      <div className="profile-header card">
        <div className="back-btn" onClick={() => navigate(-1)}>
          ← 返回
        </div>

        <div className="profile-info">
          <img
            src={user.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.id}`}
            alt="avatar"
            className="avatar avatar-lg"
          />
          <div className="profile-detail">
            <h2 className="nickname">{user.nickname || user.username || '戏迷用户'}</h2>
            <p className="bio">{user.bio || '这个人很懒，什么都没留下~'}</p>
          </div>
        </div>

        {isOwnProfile() ? (
          <button
            className="btn btn-outline btn-action"
            onClick={() => navigate('/user/center')}
          >
            进入个人中心
          </button>
        ) : (
          <button
            className={`btn ${isFollowing ? 'btn-outline' : 'btn-primary'} btn-action ${followLoading ? 'btn-disabled' : ''}`}
            onClick={handleFollow}
            disabled={followLoading}
          >
            {followLoading ? '操作中...' : isFollowing ? '已关注' : '+ 关注'}
          </button>
        )}
      </div>

      <div className="stats-card card">
        <div className="stats-item">
          <span className="stats-num">{user.following_count || 0}</span>
          <span className="stats-label">关注</span>
        </div>
        <div className="stats-divider" />
        <div className="stats-item">
          <span className="stats-num">{user.follower_count || 0}</span>
          <span className="stats-label">粉丝</span>
        </div>
        <div className="stats-divider" />
        <div className="stats-item">
          <span className="stats-num">{user.post_count || 0}</span>
          <span className="stats-label">帖子</span>
        </div>
        <div className="stats-divider" />
        <div className="stats-item">
          <span className="stats-num">{user.work_count || 0}</span>
          <span className="stats-label">作品</span>
        </div>
      </div>

      <div className="tabs card">
        <div
          className={`tab-item ${activeTab === 'posts' ? 'active' : ''}`}
          onClick={() => setActiveTab('posts')}
        >
          帖子
        </div>
        <div
          className={`tab-item ${activeTab === 'works' ? 'active' : ''}`}
          onClick={() => setActiveTab('works')}
        >
          作品
        </div>
      </div>

      <div className="tab-content">
        {activeTab === 'posts' && (
          <div className="posts-list">
            {posts.length === 0 ? (
              <div className="empty-state card">
                <div className="empty-icon">💬</div>
                <p className="empty-text">暂无帖子</p>
              </div>
            ) : (
              posts.map((post) => (
                <Link
                  key={post.id}
                  to={`/posts/${post.id}`}
                  className="post-item card"
                >
                  <h4 className="post-title">{post.title}</h4>
                  {post.tags && post.tags.length > 0 && (
                    <div className="post-tags">
                      {post.tags.slice(0, 3).map((tag, idx) => (
                        <span key={idx} className="tag tag-primary">{tag}</span>
                      ))}
                    </div>
                  )}
                  <div className="post-stats">
                    <span className="stat-item">💬 {post.comment_count || 0}</span>
                    <span className="stat-item">❤️ {post.like_count || 0}</span>
                    <span className="post-time">{dayjs(post.created_at).fromNow()}</span>
                  </div>
                </Link>
              ))
            )}
          </div>
        )}

        {activeTab === 'works' && (
          <div className="works-list">
            {works.length === 0 ? (
              <div className="empty-state card">
                <div className="empty-icon">🎵</div>
                <p className="empty-text">暂无作品</p>
              </div>
            ) : (
              works.map((work) => (
                <div key={work.id} className="work-item card">
                  <div className="work-cover">
                    <span className="play-icon">▶</span>
                  </div>
                  <div className="work-info">
                    <h4 className="work-title">{work.title}</h4>
                    <p className="work-meta">
                      {work.opera_type || '未知剧种'} · {work.duration || '0'}分钟
                    </p>
                    <div className="work-stats">
                      <span className="stat-item">▶️ {work.play_count || 0}</span>
                      <span className="stat-item">❤️ {work.like_count || 0}</span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export default Profile
