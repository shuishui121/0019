import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import dayjs from 'dayjs'
import { ticketApi } from '../../api/index.js'
import './ShowDetail.css'

function ShowDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [show, setShow] = useState(null)
  const [loading, setLoading] = useState(true)
  const [ticketCache, setTicketCache] = useState(null)

  useEffect(() => {
    fetchShowDetail()
  }, [id])

  const fetchShowDetail = async () => {
    try {
      setLoading(true)
      const data = await ticketApi.getShowDetail(id)
      setShow(data.show || data)

      const cacheKey = `show_${id}_tickets`
      const cached = localStorage.getItem(cacheKey)
      if (cached) {
        const parsed = JSON.parse(cached)
        if (Date.now() - parsed.timestamp < 5 * 60 * 1000) {
          setTicketCache(parsed)
        }
      }
    } catch (e) {
      console.error('获取演出详情失败', e)
    } finally {
      setLoading(false)
    }
  }

  const handleBuyTicket = () => {
    navigate(`/shows/${id}/seats`)
  }

  if (loading) {
    return (
      <div className="show-detail-page page">
        <div className="loading-state">加载中...</div>
      </div>
    )
  }

  if (!show) {
    return (
      <div className="show-detail-page page">
        <div className="empty-state">演出不存在</div>
      </div>
    )
  }

  const remainingTickets = ticketCache?.remaining ?? show.remaining_tickets
  const cacheTime = ticketCache?.timestamp ? dayjs(ticketCache.timestamp).format('HH:mm:ss') : null

  return (
    <div className="show-detail-page page">
      <div className="detail-banner">
        <div
          className="banner-bg"
          style={{
            backgroundImage: `url(${show.cover_image || `https://picsum.photos/800/500?random=${show.id}`})`,
          }}
        />
        <div className="banner-overlay" />
        <div className="banner-content container">
          <div className="poster-wrapper">
            <img
              src={show.cover_image || `https://picsum.photos/300/420?random=${show.id}`}
              alt={show.title}
              className="show-poster"
            />
          </div>
          <div className="show-basic-info">
            {show.opera_type && (
              <span className="opera-type-tag">{show.opera_type}</span>
            )}
            <h1 className="show-title">{show.title}</h1>
            <div className="info-row">
              <span className="info-icon">📍</span>
              <span className="info-text">{show.theater_name || '大剧院'}</span>
            </div>
            {show.theater_address && (
              <div className="info-row secondary">
                <span className="info-text">{show.theater_address}</span>
              </div>
            )}
            <div className="info-row">
              <span className="info-icon">📅</span>
              <span className="info-text">
                {dayjs(show.start_time).format('YYYY年MM月DD日 HH:mm')}
              </span>
            </div>
            {show.duration && (
              <div className="info-row">
                <span className="info-icon">⏱️</span>
                <span className="info-text">时长约 {show.duration} 分钟</span>
              </div>
            )}
            <div className="price-row">
              <span className="price-label">票价：</span>
              <span className="price-symbol">¥</span>
              <span className="price-value">{show.min_price || 80}</span>
              <span className="price-suffix">起</span>
            </div>
          </div>
        </div>
      </div>

      <div className="detail-content container">
        <div className="ticket-status-card card">
          <div className="ticket-status-left">
            <span className="status-label">剩余票量</span>
            <span className={`status-value ${remainingTickets > 0 ? 'available' : 'sold-out'}`}>
              {remainingTickets !== undefined ? `${remainingTickets} 张` : '有票'}
            </span>
            {cacheTime && (
              <span className="update-time">更新于 {cacheTime}</span>
            )}
          </div>
          <button
            className={`btn btn-primary buy-btn ${remainingTickets === 0 ? 'btn-disabled' : ''}`}
            onClick={handleBuyTicket}
            disabled={remainingTickets === 0}
          >
            {remainingTickets === 0 ? '已售罄' : '立即购票'}
          </button>
        </div>

        <div className="description-section card">
          <h3 className="section-title">
            <span className="title-bar" />
            演出介绍
          </h3>
          <div className="description-content">
            {show.description ? (
              <p className="desc-text">{show.description}</p>
            ) : (
              <p className="desc-text placeholder">暂无演出介绍</p>
            )}
          </div>
        </div>

        {show.cast && show.cast.length > 0 && (
          <div className="cast-section card">
            <h3 className="section-title">
              <span className="title-bar" />
              主要演员
            </h3>
            <div className="cast-list">
              {show.cast.map((actor, index) => (
                <div key={index} className="cast-item">
                  <img
                    src={actor.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${actor.name}`}
                    alt={actor.name}
                    className="cast-avatar"
                  />
                  <div className="cast-info">
                    <span className="cast-name">{actor.name}</span>
                    {actor.role && <span className="cast-role">饰 {actor.role}</span>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="theater-section card">
          <h3 className="section-title">
            <span className="title-bar" />
            剧场信息
          </h3>
          <div className="theater-info">
            <div className="theater-name">{show.theater_name || '大剧院'}</div>
            {show.theater_address && (
              <div className="theater-address">
                <span className="info-icon">📍</span>
                {show.theater_address}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="bottom-bar">
        <div className="bottom-bar-content container">
          <div className="bottom-price">
            <span className="price-label">票价</span>
            <div className="price-display">
              <span className="price-symbol">¥</span>
              <span className="price-value">{show.min_price || 80}</span>
              <span className="price-suffix">起</span>
            </div>
          </div>
          <button
            className={`btn btn-primary buy-now-btn ${remainingTickets === 0 ? 'btn-disabled' : ''}`}
            onClick={handleBuyTicket}
            disabled={remainingTickets === 0}
          >
            {remainingTickets === 0 ? '已售罄' : '立即购票'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default ShowDetail
