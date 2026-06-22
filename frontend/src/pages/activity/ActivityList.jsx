import { useState, useEffect, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import dayjs from 'dayjs'
import { activityApi } from '../../api/index.js'
import useAuthStore from '../../store/useAuthStore.js'
import InfiniteScroll from 'react-infinite-scroll-component'
import './ActivityList.css'

function ActivityList() {
  const navigate = useNavigate()
  const { isLoggedIn } = useAuthStore()
  const [activeTab, setActiveTab] = useState('upcoming')
  const [activities, setActivities] = useState([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(true)
  const [total, setTotal] = useState(0)
  const pageSize = 10
  const initialFetch = useRef(true)

  useEffect(() => {
    if (initialFetch.current) {
      initialFetch.current = false
      return
    }
    setPage(1)
    setActivities([])
    setHasMore(true)
    fetchActivities(1, true)
  }, [activeTab])

  const fetchActivities = async (pageNum = 1, reset = false) => {
    try {
      setLoading(true)
      const params = {
        page: pageNum,
        page_size: pageSize,
      }
      if (activeTab !== 'all') {
        params.status = activeTab
      }
      const res = await activityApi.getActivityList(params)
      const list = res.list || res.data || []
      const totalCount = res.total || res.count || 0
      setTotal(totalCount)
      if (reset) {
        setActivities(list)
      } else {
        setActivities((prev) => [...prev, ...list])
      }
      if (list.length < pageSize || (reset && list.length >= totalCount)) {
        setHasMore(false)
      }
    } catch (e) {
      console.error('获取活动列表失败', e)
    } finally {
      setLoading(false)
    }
  }

  const loadMore = () => {
    if (!hasMore || loading) return
    const nextPage = page + 1
    setPage(nextPage)
    fetchActivities(nextPage, false)
  }

  const handleCreate = () => {
    if (!isLoggedIn) {
      navigate('/login')
      return
    }
    navigate('/activity/create')
  }

  const tabs = [
    { key: 'upcoming', label: '即将开始' },
    { key: 'ended', label: '已结束' },
    { key: 'all', label: '全部' },
  ]

  const getStatusBadge = (activity) => {
    const now = dayjs()
    const startTime = dayjs(activity.start_time)
    const endTime = dayjs(activity.end_time || activity.start_time)

    if (now.isAfter(endTime)) {
      return <span className="status-badge status-ended">已结束</span>
    } else if (now.isAfter(startTime)) {
      return <span className="status-badge status-ongoing">进行中</span>
    } else {
      return <span className="status-badge status-upcoming">即将开始</span>
    }
  }

  return (
    <div className="activity-list-page page">
      <div className="page-header">
        <h1 className="page-title">活动约伴</h1>
        <button className="btn btn-primary create-btn" onClick={handleCreate}>
          + 发起活动
        </button>
      </div>

      <div className="tabs">
        {tabs.map((tab) => (
          <div
            key={tab.key}
            className={`tab-item ${activeTab === tab.key ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.key)}
          >
            {tab.label}
          </div>
        ))}
      </div>

      <div className="activity-list-content">
        {loading && activities.length === 0 ? (
          <div className="loading-state">
            <div className="loading-spinner"></div>
            <p>加载中...</p>
          </div>
        ) : activities.length === 0 ? (
          <div className="empty-state card">
            <div className="empty-icon">🎭</div>
            <p className="empty-text">暂无活动</p>
            <button className="btn btn-primary" onClick={handleCreate}>
              发起第一个活动
            </button>
          </div>
        ) : (
          <InfiniteScroll
            dataLength={activities.length}
            next={loadMore}
            hasMore={hasMore}
            loader={
              <div className="loading-more">
                <div className="loading-spinner small"></div>
                <span>加载更多...</span>
              </div>
            }
            endMessage={<div className="end-message">— 没有更多活动了 —</div>}
            scrollThreshold={0.8}
          >
            <div className="activity-cards">
              {activities.map((activity) => (
                <Link
                  key={activity.id}
                  to={`/activities/${activity.id}`}
                  className="activity-card card"
                >
                  <div className="activity-date-box">
                    <span className="date-month">
                      {dayjs(activity.start_time).format('MM月')}
                    </span>
                    <span className="date-day">
                      {dayjs(activity.start_time).format('DD')}
                    </span>
                    <span className="date-weekday">
                      {dayjs(activity.start_time).format('周dd')
                        .replace('周0', '周日')
                        .replace('周1', '周一')
                        .replace('周2', '周二')
                        .replace('周3', '周三')
                        .replace('周4', '周四')
                        .replace('周5', '周五')
                        .replace('周6', '周六')}
                    </span>
                  </div>

                  <div className="activity-content">
                    <div className="activity-header">
                      <h3 className="activity-title">{activity.title}</h3>
                      {getStatusBadge(activity)}
                    </div>

                    <div className="activity-meta">
                      <div className="meta-item">
                        <span className="meta-icon">⏰</span>
                        <span>
                          {dayjs(activity.start_time).format('YYYY-MM-DD HH:mm')}
                        </span>
                      </div>
                      <div className="meta-item">
                        <span className="meta-icon">📍</span>
                        <span>{activity.theater_name || activity.location || '地点待定'}</span>
                      </div>
                    </div>

                    <p className="activity-desc">
                      {activity.description || '暂无描述'}
                    </p>

                    <div className="activity-footer">
                      <div className="organizer">
                        <img
                          src={
                            activity.organizer_avatar ||
                            `https://api.dicebear.com/7.x/avataaars/svg?seed=${activity.organizer_id || activity.organizer}`
                          }
                          alt="organizer"
                          className="avatar avatar-sm"
                        />
                        <span className="organizer-name">
                          {activity.organizer_nickname || activity.organizer_name || '组织者'}
                        </span>
                      </div>
                      <div className="participant-info">
                        <span className="participant-count">
                          👥 {activity.participant_count || 0}/{activity.max_participants || '不限'}
                        </span>
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </InfiniteScroll>
        )}
      </div>
    </div>
  )
}

export default ActivityList
