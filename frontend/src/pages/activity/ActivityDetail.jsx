import { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import dayjs from 'dayjs'
import { activityApi, userApi } from '../../api/index.js'
import useAuthStore from '../../store/useAuthStore.js'
import './ActivityDetail.css'

function ActivityDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { isLoggedIn, user } = useAuthStore()
  const [activity, setActivity] = useState(null)
  const [participants, setParticipants] = useState([])
  const [loading, setLoading] = useState(true)
  const [joining, setJoining] = useState(false)
  const [quitting, setQuitting] = useState(false)
  const [showAllParticipants, setShowAllParticipants] = useState(false)

  useEffect(() => {
    fetchActivityDetail()
    fetchParticipants()
  }, [id])

  const fetchActivityDetail = async () => {
    try {
      setLoading(true)
      const data = await activityApi.getActivityDetail(id)
      setActivity(data)
    } catch (e) {
      console.error('获取活动详情失败', e)
    } finally {
      setLoading(false)
    }
  }

  const fetchParticipants = async () => {
    try {
      const data = await activityApi.getParticipants(id)
      setParticipants(data.list || data.data || [])
    } catch (e) {
      console.error('获取报名名单失败', e)
    }
  }

  const isOrganizer = () => {
    if (!activity || !user) return false
    return activity.organizer_id === user.id || activity.organizer === user.id
  }

  const hasJoined = () => {
    if (!user || participants.length === 0) return false
    return participants.some((p) => p.user_id === user.id || p.id === user.id)
  }

  const isActivityEnded = () => {
    if (!activity) return false
    const endTime = dayjs(activity.end_time || activity.start_time)
    return dayjs().isAfter(endTime)
  }

  const isFull = () => {
    if (!activity || !activity.max_participants) return false
    return (activity.participant_count || 0) >= activity.max_participants
  }

  const handleJoin = async () => {
    if (!isLoggedIn) {
      navigate('/login')
      return
    }
    if (joining || isActivityEnded() || isFull()) return

    try {
      setJoining(true)
      await activityApi.joinActivity(id, {})
      await fetchActivityDetail()
      await fetchParticipants()
    } catch (e) {
      console.error('报名失败', e)
      alert(e.message || '报名失败，请重试')
    } finally {
      setJoining(false)
    }
  }

  const handleQuit = async () => {
    if (quitting) return

    if (!window.confirm('确定要取消报名吗？')) {
      return
    }

    try {
      setQuitting(true)
      await activityApi.quitActivity(id)
      await fetchActivityDetail()
      await fetchParticipants()
    } catch (e) {
      console.error('取消报名失败', e)
      alert(e.message || '取消失败，请重试')
    } finally {
      setQuitting(false)
    }
  }

  const getStatusInfo = () => {
    if (isActivityEnded()) {
      return { text: '已结束', className: 'status-ended' }
    }
    const startTime = dayjs(activity.start_time)
    if (dayjs().isAfter(startTime)) {
      return { text: '进行中', className: 'status-ongoing' }
    }
    return { text: '即将开始', className: 'status-upcoming' }
  }

  if (loading && !activity) {
    return (
      <div className="activity-detail-page page">
        <div className="loading-state">
          <div className="loading-spinner"></div>
          <p>加载中...</p>
        </div>
      </div>
    )
  }

  if (!activity) {
    return (
      <div className="activity-detail-page page">
        <div className="empty-state card">
          <p>活动不存在或已删除</p>
          <button className="btn btn-primary" onClick={() => navigate('/activities')}>
            返回活动列表
          </button>
        </div>
      </div>
    )
  }

  const statusInfo = getStatusInfo()
  const displayedParticipants = showAllParticipants ? participants : participants.slice(0, 6)

  return (
    <div className="activity-detail-page page">
      <div className="detail-header card">
        <div className="back-btn" onClick={() => navigate(-1)}>
          ← 返回
        </div>
        <div className="activity-title-section">
          <span className={`status-tag ${statusInfo.className}`}>{statusInfo.text}</span>
          <h1 className="activity-title">{activity.title}</h1>
        </div>

        <div className="activity-time-place">
          <div className="info-item">
            <span className="info-icon">⏰</span>
            <div className="info-content">
              <span className="info-label">活动时间</span>
              <span className="info-value">
                {dayjs(activity.start_time).format('YYYY年MM月DD日 HH:mm')}
                {activity.end_time && (
                  <> - {dayjs(activity.end_time).format('HH:mm')}</>
                )}
              </span>
            </div>
          </div>

          <div className="info-item">
            <span className="info-icon">📍</span>
            <div className="info-content">
              <span className="info-label">集合地点</span>
              <span className="info-value">{activity.location || '待定'}</span>
            </div>
          </div>

          {activity.theater_name && (
            <div className="info-item">
              <span className="info-icon">🏛️</span>
              <div className="info-content">
                <span className="info-label">剧场</span>
                <span className="info-value">{activity.theater_name}</span>
              </div>
            </div>
          )}

          <div className="info-item">
            <span className="info-icon">👥</span>
            <div className="info-content">
              <span className="info-label">报名人数</span>
              <span className="info-value">
                <span className="count-highlight">
                  {activity.participant_count || 0}
                </span>
                / {activity.max_participants || '不限'} 人
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="detail-section card">
        <h3 className="section-title">
          <span className="title-bar" />
          活动介绍
        </h3>
        <div className="activity-description">
          {activity.description || '暂无活动介绍'}
        </div>
      </div>

      {activity.show_id && (
        <div className="detail-section card">
          <h3 className="section-title">
            <span className="title-bar" />
            关联演出
          </h3>
          {activity.show ? (
            <Link to={`/shows/${activity.show_id}`} className="show-link">
              <div className="show-item">
                <img
                  src={
                    activity.show.cover_image ||
                    `https://picsum.photos/120/160?random=${activity.show_id}`
                  }
                  alt={activity.show.title}
                  className="show-cover"
                />
                <div className="show-info">
                  <h4 className="show-title">{activity.show.title}</h4>
                  <p className="show-meta">{activity.show.theater_name}</p>
                  <p className="show-meta">
                    {dayjs(activity.show.start_time).format('YYYY-MM-DD HH:mm')}
                  </p>
                </div>
                <span className="arrow">→</span>
              </div>
            </Link>
          ) : (
            <p className="text-light">暂无关联演出信息</p>
          )}
        </div>
      )}

      <div className="detail-section card">
        <h3 className="section-title">
          <span className="title-bar" />
          组织者
        </h3>
        <div className="organizer-section">
          <Link
            to={`/users/${activity.organizer_id || activity.organizer}`}
            className="organizer-info"
          >
            <img
              src={
                activity.organizer_avatar ||
                `https://api.dicebear.com/7.x/avataaars/svg?seed=${activity.organizer_id || activity.organizer}`
              }
              alt="organizer"
              className="avatar avatar-lg"
            />
            <div className="organizer-detail">
              <span className="organizer-name">
                {activity.organizer_nickname || activity.organizer_name || '戏迷组织者'}
              </span>
              <span className="organizer-label">组织者</span>
            </div>
          </Link>
        </div>
      </div>

      <div className="detail-section card">
        <h3 className="section-title">
          <span className="title-bar" />
          报名名单 ({activity.participant_count || 0}人)
        </h3>
        {participants.length === 0 ? (
          <p className="empty-text">暂无报名人员</p>
        ) : (
          <>
            <div className="participants-grid">
              {displayedParticipants.map((p) => (
                <Link
                  key={p.user_id || p.id}
                  to={`/users/${p.user_id || p.id}`}
                  className="participant-item"
                >
                  <img
                    src={
                      p.avatar ||
                      `https://api.dicebear.com/7.x/avataaars/svg?seed=${p.user_id || p.id}`
                    }
                    alt={p.nickname || p.username}
                    className="avatar"
                  />
                  <span className="participant-name">
                    {p.nickname || p.username || '戏迷'}
                  </span>
                </Link>
              ))}
            </div>
            {participants.length > 6 && (
              <button
                className="show-more-btn"
                onClick={() => setShowAllParticipants(!showAllParticipants)}
              >
                {showAllParticipants ? '收起' : `查看全部 ${participants.length} 人`}
              </button>
            )}
          </>
        )}
      </div>

      <div className="action-bar">
        {isOrganizer() ? (
          <button className="btn btn-primary btn-block" disabled>
            您是组织者
          </button>
        ) : hasJoined() ? (
          <button
            className={`btn btn-outline btn-block ${quitting ? 'btn-disabled' : ''}`}
            onClick={handleQuit}
            disabled={quitting || isActivityEnded()}
          >
            {quitting ? '取消中...' : isActivityEnded() ? '活动已结束' : '取消报名'}
          </button>
        ) : (
          <button
            className={`btn btn-primary btn-block ${joining ? 'btn-disabled' : ''}`}
            onClick={handleJoin}
            disabled={joining || isActivityEnded() || isFull()}
          >
            {joining
              ? '报名中...'
              : isActivityEnded()
              ? '活动已结束'
              : isFull()
              ? '名额已满'
              : '立即报名'}
          </button>
        )}
      </div>
    </div>
  )
}

export default ActivityDetail
