import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import dayjs from 'dayjs'
import { ticketApi, userApi } from '../../api/index.js'
import './MyTickets.css'

const STATUS_TABS = [
  { label: '全部', value: 'all' },
  { label: '待支付', value: 'pending' },
  { label: '已支付', value: 'paid' },
]

const STATUS_TEXT = {
  pending: '待支付',
  paid: '已支付',
  cancelled: '已取消',
  refunded: '已退款',
  completed: '已完成',
}

const STATUS_COLOR = {
  pending: '#faad14',
  paid: '#52c41a',
  cancelled: '#999',
  refunded: '#999',
  completed: '#1890ff',
}

function MyTickets() {
  const navigate = useNavigate()
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(true)
  const [activeTab, setActiveTab] = useState('all')

  useEffect(() => {
    fetchOrders(1, true)
  }, [activeTab])

  const fetchOrders = async (pageNum, reset = false) => {
    if (loading && !reset) return
    try {
      setLoading(true)
      const params = {
        page: pageNum,
        page_size: 10,
      }
      if (activeTab !== 'all') {
        params.status = activeTab
      }

      let res
      try {
        res = await userApi.getMyOrders(params)
      } catch (e) {
        res = await ticketApi.getOrders(params)
      }

      const list = res.list || res.data || res.orders || []

      if (reset) {
        setOrders(list)
        setPage(1)
      } else {
        setOrders((prev) => [...prev, ...list])
        setPage(pageNum)
      }

      setHasMore(list.length >= 10)
    } catch (e) {
      console.error('获取订单列表失败', e)
    } finally {
      setLoading(false)
    }
  }

  const loadMore = () => {
    if (!loading && hasMore) {
      fetchOrders(page + 1)
    }
  }

  const handleTabClick = (tab) => {
    setActiveTab(tab)
  }

  const handleOrderClick = (orderId) => {
    navigate(`/orders/${orderId}`)
  }

  const getSeatsText = (order) => {
    if (!order.seats || order.seats.length === 0) return ''
    const seats = order.seats
    if (seats.length <= 2) {
      return seats.map((s) => s.seat_number || `${s.row}排${s.column}号`).join('、')
    }
    return `${seats[0].seat_number || seats[0].row + '排' + seats[0].column + '号'} 等${seats.length}个座位`
  }

  return (
    <div className="my-tickets-page page">
      <div className="page-header">
        <h1 className="page-title">我的票夹</h1>
      </div>

      <div className="tabs-section">
        <div className="tabs">
          {STATUS_TABS.map((tab) => (
            <span
              key={tab.value}
              className={`tab-item ${activeTab === tab.value ? 'active' : ''}`}
              onClick={() => handleTabClick(tab.value)}
            >
              {tab.label}
            </span>
          ))}
        </div>
      </div>

      <div className="order-list">
        {loading && orders.length === 0 ? (
          <div className="loading-state">加载中...</div>
        ) : orders.length > 0 ? (
          orders.map((order) => (
            <div
              key={order.id}
              className="order-card card"
              onClick={() => handleOrderClick(order.id)}
            >
              <div className="order-header">
                <span
                  className="order-status"
                  style={{ color: STATUS_COLOR[order.status] || '#999' }}
                >
                  {STATUS_TEXT[order.status] || order.status}
                </span>
                <span className="order-time">
                  {dayjs(order.created_at || order.create_time).format('MM-DD HH:mm')}
                </span>
              </div>

              <div className="order-body">
                <div className="show-cover-wrapper">
                  <img
                    src={
                      order.cover_image ||
                      order.show_cover ||
                      `https://picsum.photos/80/110?random=${order.show_id || order.id}`
                    }
                    alt={order.show_title}
                    className="show-cover"
                  />
                </div>
                <div className="order-info">
                  <h3 className="show-title">{order.show_title}</h3>
                  <p className="show-time">
                    <span className="info-icon">📅</span>
                    {dayjs(order.show_time || order.start_time).format('YYYY-MM-DD HH:mm')}
                  </p>
                  <p className="show-theater">
                    <span className="info-icon">📍</span>
                    {order.theater_name || '大剧院'}
                  </p>
                  {order.seats && order.seats.length > 0 && (
                    <p className="seat-info">
                      <span className="info-icon">💺</span>
                      {getSeatsText(order)}
                    </p>
                  )}
                </div>
              </div>

              <div className="order-footer">
                <div className="seat-count">
                  {order.seats?.length || 0} 张票
                </div>
                <div className="order-price">
                  <span className="price-label">合计：</span>
                  <span className="price-symbol">¥</span>
                  <span className="price-value">{order.total_price || 0}</span>
                </div>
              </div>

              {order.status === 'pending' && (
                <div className="order-actions">
                  <button
                    className="btn btn-primary btn-sm pay-btn"
                    onClick={(e) => {
                      e.stopPropagation()
                      navigate(`/orders/${order.id}`)
                    }}
                  >
                    去支付
                  </button>
                </div>
              )}
            </div>
          ))
        ) : (
          <div className="empty-state">
            <div className="empty-icon">🎫</div>
            <p className="empty-text">暂无订单</p>
            <Link to="/shows" className="btn btn-primary btn-sm">
              去购票
            </Link>
          </div>
        )}
      </div>

      {orders.length > 0 && (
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

export default MyTickets
