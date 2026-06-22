import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import dayjs from 'dayjs'
import { userApi } from '../../api/index.js'
import useAuthStore from '../../store/useAuthStore.js'
import './Messages.css'

function Messages() {
  const navigate = useNavigate()
  const { isLoggedIn } = useAuthStore()
  const [messages, setMessages] = useState([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(true)
  const pageSize = 20
  const initialFetch = useRef(true)

  useEffect(() => {
    if (!isLoggedIn) {
      navigate('/login')
      return
    }
    if (initialFetch.current) {
      initialFetch.current = false
      fetchMessages(1, true)
    }
  }, [isLoggedIn])

  const fetchMessages = async (pageNum = 1, reset = false) => {
    try {
      setLoading(true)
      const res = await userApi.getMessages({ page: pageNum, page_size: pageSize })
      const list = res.list || res.data || []
      const total = res.total || res.count || 0

      if (reset) {
        setMessages(list)
      } else {
        setMessages((prev) => [...prev, ...list])
      }

      if (list.length < pageSize || list.length >= total) {
        setHasMore(false)
      }
    } catch (e) {
      console.error('获取消息列表失败', e)
    } finally {
      setLoading(false)
    }
  }

  const getMessageIcon = (type) => {
    const icons = {
      system: '🔔',
      post: '📝',
      comment: '💬',
      like: '❤️',
      follow: '👤',
      activity: '🎭',
    }
    return icons[type] || '🔔'
  }

  const handleMessageClick = async (message) => {
    if (!message.is_read) {
      try {
        await userApi.markAsRead(message.id)
        setMessages((prev) =>
          prev.map((m) => (m.id === message.id ? { ...m, is_read: true } : m))
        )
      } catch (e) {
        console.error('标记已读失败', e)
      }
    }

    if (message.link || message.redirect_url) {
      navigate(message.link || message.redirect_url)
    }
  }

  const handleMarkAllRead = async () => {
    const unreadMessages = messages.filter((m) => !m.is_read)
    if (unreadMessages.length === 0) {
      alert('没有未读消息')
      return
    }

    try {
      await Promise.all(unreadMessages.map((m) => userApi.markAsRead(m.id)))
      setMessages((prev) => prev.map((m) => ({ ...m, is_read: true })))
      alert('已全部标为已读')
    } catch (e) {
      console.error('全部已读失败', e)
      alert(e.message || '操作失败')
    }
  }

  const loadMore = () => {
    if (!hasMore || loading) return
    const nextPage = page + 1
    setPage(nextPage)
    fetchMessages(nextPage, false)
  }

  const handleScroll = (e) => {
    const { scrollTop, scrollHeight, clientHeight } = e.target
    if (scrollTop + clientHeight >= scrollHeight - 50) {
      loadMore()
    }
  }

  const unreadCount = messages.filter((m) => !m.is_read).length

  return (
    <div className="messages-page page" onScroll={handleScroll}>
      <div className="page-header">
        <div className="back-btn" onClick={() => navigate(-1)}>
          ← 返回
        </div>
        <div className="header-content">
          <h1 className="page-title">消息中心</h1>
          {unreadCount > 0 && (
            <span className="unread-total">{unreadCount}条未读</span>
          )}
        </div>
        <button
          className="mark-all-btn"
          onClick={handleMarkAllRead}
          disabled={unreadCount === 0}
        >
          全部已读
        </button>
      </div>

      <div className="messages-list">
        {loading && messages.length === 0 ? (
          <div className="loading-state">
            <div className="loading-spinner"></div>
            <p>加载中...</p>
          </div>
        ) : messages.length === 0 ? (
          <div className="empty-state card">
            <div className="empty-icon">🔔</div>
            <p className="empty-text">暂无消息</p>
          </div>
        ) : (
          <div className="message-cards">
            {messages.map((message) => (
              <div
                key={message.id}
                className={`message-item card ${!message.is_read ? 'unread' : ''}`}
                onClick={() => handleMessageClick(message)}
              >
                <div className="message-icon">
                  {getMessageIcon(message.type)}
                  {!message.is_read && <span className="unread-dot" />}
                </div>
                <div className="message-content">
                  <div className="message-header">
                    <span className="message-title">{message.title || '消息通知'}</span>
                    <span className="message-time">
                      {dayjs(message.created_at).fromNow()}
                    </span>
                  </div>
                  <p className="message-summary">
                    {message.content || message.summary || ''}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}

        {loading && messages.length > 0 && (
          <div className="loading-more">
            <div className="loading-spinner small"></div>
            <span>加载更多...</span>
          </div>
        )}

        {!hasMore && messages.length > 0 && (
          <div className="end-message">— 没有更多消息了 —</div>
        )}
      </div>
    </div>
  )
}

export default Messages
