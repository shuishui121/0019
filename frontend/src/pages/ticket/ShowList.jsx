import { useState, useEffect } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import dayjs from 'dayjs'
import { ticketApi } from '../../api/index.js'
import './ShowList.css'

const OPERA_TYPES = ['全部', '京剧', '越剧', '黄梅戏', '昆曲', '豫剧', '评剧', '粤剧', '沪剧']

const TIME_FILTERS = [
  { label: '全部', value: 'all' },
  { label: '今天', value: 'today' },
  { label: '本周', value: 'week' },
  { label: '本月', value: 'month' },
  { label: '下月', value: 'next_month' },
]

function ShowList() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [shows, setShows] = useState([])
  const [loading, setLoading] = useState(false)
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(true)
  const [selectedType, setSelectedType] = useState(searchParams.get('type') || '全部')
  const [selectedTime, setSelectedTime] = useState(searchParams.get('time') || 'all')

  useEffect(() => {
    fetchShows(1, true)
  }, [selectedType, selectedTime])

  const fetchShows = async (pageNum, reset = false) => {
    if (loading) return
    try {
      setLoading(true)
      const params = {
        page: pageNum,
        page_size: 10,
      }
      if (selectedType !== '全部') {
        params.opera_type = selectedType
      }
      if (selectedTime !== 'all') {
        params.time_range = selectedTime
      }

      const res = await ticketApi.getShows(params)
      const list = res.list || res.data || []

      if (reset) {
        setShows(list)
        setPage(1)
      } else {
        setShows((prev) => [...prev, ...list])
        setPage(pageNum)
      }

      setHasMore(list.length >= 10)
    } catch (e) {
      console.error('获取演出列表失败', e)
    } finally {
      setLoading(false)
    }
  }

  const handleTypeClick = (type) => {
    setSelectedType(type)
    setSearchParams({ type, time: selectedTime })
  }

  const handleTimeClick = (time) => {
    setSelectedTime(time)
    setSearchParams({ type: selectedType, time })
  }

  const loadMore = () => {
    if (!loading && hasMore) {
      fetchShows(page + 1)
    }
  }

  return (
    <div className="show-list-page page">
      <div className="filter-section card">
        <div className="filter-row">
          <span className="filter-label">剧种：</span>
          <div className="filter-tags">
            {OPERA_TYPES.map((type) => (
              <span
                key={type}
                className={`filter-tag ${selectedType === type ? 'active' : ''}`}
                onClick={() => handleTypeClick(type)}
              >
                {type}
              </span>
            ))}
          </div>
        </div>
        <div className="filter-row">
          <span className="filter-label">时间：</span>
          <div className="filter-tags">
            {TIME_FILTERS.map((item) => (
              <span
                key={item.value}
                className={`filter-tag ${selectedTime === item.value ? 'active' : ''}`}
                onClick={() => handleTimeClick(item.value)}
              >
                {item.label}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="show-list">
        {shows.length > 0 ? (
          shows.map((show) => (
            <Link key={show.id} to={`/shows/${show.id}`} className="show-item card">
              <div className="show-cover-wrapper">
                <img
                  src={show.cover_image || `https://picsum.photos/200/280?random=${show.id}`}
                  alt={show.title}
                  className="show-cover"
                />
                {show.opera_type && (
                  <span className="opera-tag">{show.opera_type}</span>
                )}
              </div>
              <div className="show-content">
                <h3 className="show-title">{show.title}</h3>
                <div className="show-meta">
                  <span className="meta-item">
                    <span className="meta-icon">📍</span>
                    {show.theater_name || '大剧院'}
                  </span>
                </div>
                <div className="show-meta">
                  <span className="meta-item">
                    <span className="meta-icon">📅</span>
                    {dayjs(show.start_time).format('YYYY-MM-DD HH:mm')}
                  </span>
                </div>
                {show.duration && (
                  <div className="show-meta">
                    <span className="meta-item">
                      <span className="meta-icon">⏱️</span>
                      时长约 {show.duration} 分钟
                    </span>
                  </div>
                )}
                <div className="show-bottom">
                  <div className="price-info">
                    <span className="price-symbol">¥</span>
                    <span className="price-value">{show.min_price || 80}</span>
                    <span className="price-suffix">起</span>
                  </div>
                  <div className="ticket-info">
                    {show.remaining_tickets !== undefined ? (
                      show.remaining_tickets > 0 ? (
                        <span className="remaining">剩 {show.remaining_tickets} 张</span>
                      ) : (
                        <span className="sold-out">已售罄</span>
                      )
                    ) : (
                      <span className="remaining">有票</span>
                    )}
                  </div>
                </div>
              </div>
            </Link>
          ))
        ) : loading ? (
          <div className="loading-state">加载中...</div>
        ) : (
          <div className="empty-state">暂无演出数据</div>
        )}
      </div>

      {shows.length > 0 && (
        <div className="load-more-section">
          {loading ? (
            <div className="loading-more">加载中...</div>
          ) : hasMore ? (
            <button className="btn btn-outline load-more-btn" onClick={loadMore}>
              加载更多
            </button>
          ) : (
            <div className="no-more">没有更多了</div>
          )}
        </div>
      )}
    </div>
  )
}

export default ShowList
