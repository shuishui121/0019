import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import dayjs from 'dayjs'
import { ticketApi } from '../../api/index.js'
import './OrderConfirm.css'

function OrderConfirm() {
  const navigate = useNavigate()
  const [orderData, setOrderData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [showOrderInfo, setShowOrderInfo] = useState(true)

  useEffect(() => {
    const pending = sessionStorage.getItem('pendingOrder')
    if (pending) {
      setOrderData(JSON.parse(pending))
    } else {
      alert('订单信息不存在，请重新选择座位')
      navigate(-1)
    }
  }, [navigate])

  const handleSubmitOrder = async () => {
    if (!orderData) return

    try {
      setLoading(true)
      const res = await ticketApi.createOrder({
        show_id: orderData.show_id,
        seats: orderData.seats.map((s) => ({
          seat_id: s.id,
          row: s.row,
          column: s.column,
          seat_number: s.seat_number,
          price: s.price,
        })),
      })

      sessionStorage.removeItem('pendingOrder')

      const orderId = res.order_id || res.id || res.data?.id
      if (orderId) {
        navigate(`/orders/${orderId}`)
      } else {
        alert('订单创建成功，请在我的订单中查看')
        navigate('/my/tickets')
      }
    } catch (e) {
      console.error('创建订单失败', e)
      alert(e.message || '订单创建失败，请重试')
    } finally {
      setLoading(false)
    }
  }

  const getTotalPrice = () => {
    if (!orderData?.seats) return 0
    return orderData.seats.reduce((sum, seat) => sum + seat.price, 0)
  }

  const toggleOrderInfo = () => {
    setShowOrderInfo(!showOrderInfo)
  }

  if (!orderData) {
    return (
      <div className="order-confirm-page page">
        <div className="loading-state">加载中...</div>
      </div>
    )
  }

  return (
    <div className="order-confirm-page page">
      <div className="page-header">
        <h1 className="page-title">订单确认</h1>
      </div>

      <div className="order-section card show-info-section">
        <div className="section-header" onClick={toggleOrderInfo}>
          <span className="section-title-text">演出信息</span>
          <span className={`toggle-icon ${showOrderInfo ? 'open' : ''}`}>▼</span>
        </div>
        {showOrderInfo && (
          <div className="show-info-content">
            <img
              src={orderData.cover_image || `https://picsum.photos/100/140?random=${orderData.show_id}`}
              alt={orderData.show_title}
              className="show-cover"
            />
            <div className="show-details">
              <h3 className="show-title">{orderData.show_title}</h3>
              <p className="show-time">
                <span className="info-icon">📅</span>
                {dayjs(orderData.show_time).format('YYYY-MM-DD HH:mm')}
              </p>
              <p className="show-theater">
                <span className="info-icon">📍</span>
                {orderData.theater_name}
              </p>
            </div>
          </div>
        )}
      </div>

      <div className="order-section card seats-section">
        <div className="section-header">
          <span className="section-title-text">座位信息</span>
          <span className="seat-count">{orderData.seats.length} 张</span>
        </div>
        <div className="seats-list">
          {orderData.seats.map((seat, index) => (
            <div key={index} className="seat-item">
              <div className="seat-info">
                <span className="seat-number">
                  {seat.seat_number || `${seat.row}排${seat.column}号`}
                </span>
              </div>
              <div className="seat-price">¥{seat.price}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="order-section card price-section">
        <div className="price-row">
          <span className="price-label">票价合计</span>
          <span className="price-value">¥{getTotalPrice()}</span>
        </div>
        <div className="price-row">
          <span className="price-label">服务费</span>
          <span className="price-value">¥0</span>
        </div>
        <div className="price-row total">
          <span className="price-label">应付金额</span>
          <span className="price-value total-price">¥{getTotalPrice()}</span>
        </div>
      </div>

      <div className="order-section card notice-section">
        <div className="notice-title">
          <span className="notice-icon">📌</span>
          购票须知
        </div>
        <ul className="notice-list">
          <li>演出票品为有价证券，非普通商品，其背后承载的文化服务具有时效性、稀缺性等特征，不支持退换。</li>
          <li>请在演出开始前30分钟到达剧场，凭订单二维码入场。</li>
          <li>一人一票，对号入座，儿童需购票入场。</li>
          <li>剧场内禁止携带食品、饮料、专业摄像设备等。</li>
        </ul>
      </div>

      <div className="bottom-bar">
        <div className="bottom-content">
          <div className="bottom-price">
            <span className="price-label">应付：</span>
            <span className="price-symbol">¥</span>
            <span className="price-value">{getTotalPrice()}</span>
          </div>
          <button
            className={`btn btn-primary submit-btn ${loading ? 'btn-disabled' : ''}`}
            onClick={handleSubmitOrder}
            disabled={loading}
          >
            {loading ? '提交中...' : '确认下单'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default OrderConfirm
