import { useState, useEffect, useRef } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import dayjs from 'dayjs'
import { userApi } from '../../api/index.js'
import useAuthStore from '../../store/useAuthStore.js'
import './WatchedShows.css'

function WatchedShows() {
  const navigate = useNavigate()
  const { isLoggedIn } = useAuthStore()
  const [shows, setShows] = useState([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(true)
  const pageSize = 10
  const initialFetch = useRef(true)

  useEffect(() => {
    if (!isLoggedIn) {
      navigate('/login')
      return
    }
    if (initialFetch.current) {
      initialFetch.current = false
      fetchShows(1, true)
    }
  }, [isLoggedIn])

  const fetchShows = async (pageNum = 1, reset = false) => {
    try {
      setLoading(true)
      const res = await userApi.getWatchedShows({ page: pageNum, page_size: pageSize })
      const list = res.list || res.data || []
      const total = res.total || res.count || 0

      if (reset) {
        setShows(list)
      } else {
        setShows((prev) => [...prev, ...list])
      }

      if (list.length < pageSize || list.length >= total) {
        setHasMore(false)
      }
    } catch (e) {
      console.error('获取看过的戏失败', e)
    } finally {
      setLoading(false)
    }
  }

  const handleRemove = async (showId) => {
    if (!window.confirm('确定要取消标记吗？')) {
      return
    }

    try {
      await userApi.removeWatchedShow(showId)
      setShows((prev) => prev.filter((s) => s.id !== showId || s.show_id !== showId))
    } catch (e) {
      console.error('取消标记失败', e)
      alert(e.message || '操作失败，请重试')
    }
  }

  const loadMore = () => {
    if (!hasMore || loading) return
    const nextPage = page + 1
    setPage(nextPage)
    fetchShows(nextPage, false)
  }

  const handleScroll = (e) => {
    const { scrollTop, scrollHeight, clientHeight } = e.target
    if (scrollTop + clientHeight >= scrollHeight - 100) {
      loadMore()
    }
  }

  const getShowId = (item) => item.show_id || item.id

  const getShowTitle = (item) => item.title || item.show_title || ''

  const getShowCover = (item) => item.cover_image || item.show_cover || `https://picsum.photos/200/280?random=${getShowId(item)}`

  const getTheaterName = (item) => item.theater_name || '未知剧场'

  const getWatchDate = (item) => item.watch_date || item.created_at || item.show_time || ''

  const renderStars = (rating) => {
    const stars = []
    const fullStars = Math.floor(rating || 0)
    const hasHalf = (rating || 0) % 1 >= 0.5

    for (let i = 0; i < 5; i++) {
      if (i < fullStars) {
        stars.push(<span key={i} className="star filled">★</span>)
      } else if (i === fullStars && hasHalf) {
        stars.push(<span key={i} className="star half">★</span>)
      } else {
        stars.push(<span key={i} className="star">☆</span>)
      }
    }
    return stars
  }

  return (
    <div className="watched-shows-page page" onScroll={handleScroll}>
      <div className="page-header">
        <div className="back-btn" onClick={() => navigate(-1)}>
          ← 返回
        </div>
        <h1 className="page-title">看过的戏</h1>
        <div className="header-placeholder" />
      </div>

      <div className="shows-list">
        {loading && shows.length === 0 ? (
          <div className="loading-state">
            <div className="loading-spinner"></div>
            <p>加载中...</p>
          </div>
        ) : shows.length === 0 ? (
          <div className="empty-state card">
            <div className="empty-icon">🎭</div>
            <p className="empty-text">还没有看过的戏</p>
            <button className="btn btn-primary" onClick={() => navigate('/shows')}>
              去看戏
            </button>
          </div>
        ) : (
          <div className="show-cards">
            {shows.map((item) => {
              const showId = getShowId(item)
              return (
                <div key={showId} className="show-item card">
                  <Link to={`/shows/${showId}`} className="show-link">
                    <img
                      src={getShowCover(item)}
                      alt={getShowTitle(item)}
                      className="show-cover"
                    />
                  </Link>

                  <div className="show-info">
                    <Link to={`/shows/${showId}`} className="show-title-link">
                      <h3 className="show-title">{getShowTitle(item)}</h3>
                    </Link>

                    <p className="show-theater">{getTheaterName(item)}</p>

                    {getWatchDate(item) && (
                      <p className="watch-date">
                        📅 观看于 {dayjs(getWatchDate(item)).format('YYYY-MM-DD')}
                      </p>
                    )}

                    <div className="rating-section">
                      <div className="stars">
                        {renderStars(item.rating || 0)}
                        <span className="rating-text">
                          {item.rating ? item.rating.toFixed(1) : '暂无评分'}
                        </span>
                      </div>
                    </div>

                    {item.comment && (
                      <p className="comment-text">"{item.comment}"</p>
                    )}

                    <button
                      className="remove-btn"
                      onClick={() => handleRemove(showId)}
                    >
                      取消标记
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {loading && shows.length > 0 && (
          <div className="loading-more">
            <div className="loading-spinner small"></div>
            <span>加载更多...</span>
          </div>
        )}

        {!hasMore && shows.length > 0 && (
          <div className="end-message">— 没有更多了 —</div>
        )}
      </div>
    </div>
  )
}

export default WatchedShows
