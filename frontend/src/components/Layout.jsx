import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import useAuthStore from '../store/useAuthStore.js'
import { userApi } from '../api/index.js'
import './Layout.css'

function Layout() {
  const location = useLocation()
  const navigate = useNavigate()
  const { isLoggedIn, user, logout } = useAuthStore()
  const [unreadCount, setUnreadCount] = useState(0)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  useEffect(() => {
    if (isLoggedIn) {
      fetchUnreadCount()
    }
  }, [isLoggedIn, location.pathname])

  const fetchUnreadCount = async () => {
    try {
      const data = await userApi.getUnreadCount()
      setUnreadCount(data.unread_count || 0)
    } catch (e) {
      console.error('获取未读消息数失败', e)
    }
  }

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const navItems = [
    { path: '/', label: '首页', icon: '🏠' },
    { path: '/shows', label: '演出', icon: '🎭' },
    { path: '/posts', label: '社区', icon: '💬' },
    { path: '/activities', label: '约伴', icon: '👥' },
    { path: '/nfts/leaderboard', label: '排行', icon: '🏆' },
  ]

  const isActive = (path) => {
    if (path === '/') return location.pathname === '/'
    return location.pathname.startsWith(path)
  }

  return (
    <div className="layout">
      <header className="header">
        <div className="header-content container">
          <Link to="/" className="logo">
            <span className="logo-icon">戏</span>
            <span className="logo-text">戏迷社区</span>
          </Link>

          <nav className="nav">
            {navItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                className={`nav-item ${isActive(item.path) ? 'active' : ''}`}
              >
                <span className="nav-icon">{item.icon}</span>
                <span>{item.label}</span>
              </Link>
            ))}
          </nav>

          <div className="user-area">
            {isLoggedIn ? (
              <div className="user-menu">
                <Link to="/user/messages" className="message-btn">
                  🔔
                  {unreadCount > 0 && (
                    <span className="badge">{unreadCount > 99 ? '99+' : unreadCount}</span>
                  )}
                </Link>
                <div className="user-info" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
                  <img
                    src={user?.avatar || 'https://api.dicebear.com/7.x/avataaars/svg?seed=user'}
                    alt="avatar"
                    className="avatar avatar-sm"
                  />
                  <span className="username">{user?.nickname || user?.username}</span>
                </div>
                {mobileMenuOpen && (
                  <div className="dropdown">
                    <Link to="/user/center" onClick={() => setMobileMenuOpen(false)}>个人中心</Link>
                    <Link to="/user/works" onClick={() => setMobileMenuOpen(false)}>我的作品</Link>
                    <Link to="/user/watched" onClick={() => setMobileMenuOpen(false)}>看过的戏</Link>
                    <Link to="/my/tickets" onClick={() => setMobileMenuOpen(false)}>我的票夹</Link>
                    <hr />
                    <Link to="/user/nfts" onClick={() => setMobileMenuOpen(false)}>🎁 我的藏品</Link>
                    <Link to="/wallet" onClick={() => setMobileMenuOpen(false)}>💰 我的钱包</Link>
                    <Link to="/exchange" onClick={() => setMobileMenuOpen(false)}>🎁 周边兑换</Link>
                    <hr />
                    <button onClick={handleLogout} className="logout-btn">退出登录</button>
                  </div>
                )}
              </div>
            ) : (
              <div className="auth-buttons">
                <Link to="/login" className="btn btn-outline btn-sm">登录</Link>
                <Link to="/register" className="btn btn-primary btn-sm">注册</Link>
              </div>
            )}
          </div>
        </div>
      </header>

      <nav className="mobile-nav">
        {navItems.map((item) => (
          <Link
            key={item.path}
            to={item.path}
            className={`mobile-nav-item ${isActive(item.path) ? 'active' : ''}`}
          >
            <span className="mobile-nav-icon">{item.icon}</span>
            <span>{item.label}</span>
          </Link>
        ))}
        <Link
          to={isLoggedIn ? '/user/center' : '/login'}
          className={`mobile-nav-item ${isActive('/user') ? 'active' : ''}`}
        >
          <span className="mobile-nav-icon">👤</span>
          <span>我的</span>
        </Link>
      </nav>

      <main className="main container">
        <Outlet />
      </main>

      <footer className="footer">
        <div className="container">
          <p>© 2024 戏迷社区 - 江南戏迷的精神家园</p>
        </div>
      </footer>
    </div>
  )
}

export default Layout
