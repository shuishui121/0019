import { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import dayjs from 'dayjs'
import { QRCodeSVG } from 'qrcode.react'
import { ticketApi } from '../../api/index.js'
import './OrderDetail.css'

const ORDER_STATUS = {
  PENDING: 'pending',
  PAID: 'paid',
  CANCELLED: 'cancelled',
  REFUNDED: 'refunded',
  COMPLETED: 'completed',
}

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

function OrderDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [order, setOrder] = useState(null)
  const [loading, setLoading] = useState(true)
  const [paying, setPaying] = useState(false)
  const [showQr, setShowQr] = useState(false)

  useEffect(() => {
    fetchOrderDetail()
  }, [id])

  const fetchOrderDetail = async () => {
    try {
      setLoading(true)
      const data = await ticketApi.getOrderDetail(id)
      setOrder(data.order || data.data || data)
    } catch (e) {
      console.error('获取订单详情失败', e)
    } finally {
      setLoading(false)
    }
  }

  const handlePay = async () => {
    try {
      setPaying(true)
      await ticketApi.payOrder(id)
      alert('支付成功！')
      fetchOrderDetail()
    } catch (e) {
      console.error('支付失败', e)
      alert(e.message || '支付失败，请重试')
    } finally {
      setPaying(false)
    }
  }

  const handleShare = () => {
    const shareText = `我在戏迷社区购买了《${order.show_title}》的演出票，一起来看吧！`
    if (navigator.share) {
      navigator.share({
        title: '戏迷社区 - 演出票',
        text: shareText,
        url: window.location.href,
      })
    } else {
      navigator.clipboard.writeText(`${shareText} ${window.location.href}`)
      alert('分享链接已复制到剪贴板')
    }
  }

  const getSeatsText = () => {
    if (!order?.seats || order.seats.length === 0) return ''
    return order.seats
      .map((s) => s.seat_number || `${s.row}排${s.column}号`)
      .join('、')
  }

  const getTotalPrice = () => {
    if (!order?.seats || order.seats.length === 0) return order?.total_price || 0
    return order.seats.reduce((sum, seat) => sum + seat.price, 0)
  }

  const isPaid = order?.status === ORDER_STATUS.PAID || order?.status === ORDER_STATUS.COMPLETED

  if (loading) {
    return (
      <div className="order-detail-page page">
        <div className="loading-state">加载中...</div>
      </div>
    )
  }

  if (!order) {
    return (
      <div className="order-detail-page page">
        <div className="empty-state">订单不存在</div>
      </div>
    )
  }

  return (
    <div className="order-detail-page page">
      <div className="order-header" style={{ background: STATUS_COLOR[order.status] || '#999' }}>
        <div className="order-status">
          <span className="status-icon">{isPaid ? '✅' : '⏳'}</span>
          <span className="status-text">{STATUS_TEXT[order.status] || order.status}</span>
        </div>
        <p className="order-no">订单号：{order.order_no || order.id}</p>
      </div>

      <div className="order-content">
        <div className="order-section card show-section">
          <div className="show-poster-wrapper">
            <img
              src={order.cover_image || order.show_cover || `https://picsum.photos/120/170?random=${order.show_id}`}
              alt={order.show_title}
              className="show-poster"
            />
          </div>
          <div className="show-info">
            <h3 className="show-title">{order.show_title}</h3>
            <p className="show-time">
              <span className="info-icon">📅</span>
              {dayjs(order.show_time || order.start_time).format('YYYY-MM-DD HH:mm')}
            </p>
            <p className="show-theater">
              <span className="info-icon">📍</span>
              {order.theater_name}
            </p>
            {order.opera_type && (
              <span className="opera-tag">{order.opera_type}</span>
            )}
          </div>
        </div>

        <div className="order-section card seats-section">
          <div className="section-row">
            <span className="section-label">座位信息</span>
            <span className="section-value seat-count">{order.seats?.length || 0} 张</span>
          </div>
          <div className="seats-detail">
            <p className="seats-text">{getSeatsText()}</p>
          </div>
        </div>

        <div className="order-section card price-section">
          <div className="section-row">
            <span className="section-label">票价</span>
            <span className="section-value">¥{getTotalPrice()}</span>
          </div>
          <div className="section-row">
            <span className="section-label">服务费</span>
            <span className="section-value">¥0</span>
          </div>
          <div className="section-row total-row">
            <span className="section-label">实付金额</span>
            <span className="section-value total-price">¥{order.total_price || getTotalPrice()}</span>
          </div>
        </div>

        {isPaid && (
          <div className="order-section card ticket-section">
            <div className="ticket-header">
              <span className="ticket-title">电子票</span>
              <button className="btn btn-outline btn-sm" onClick={() => setShowQr(!showQr)}>
                {showQr ? '收起' : '查看二维码'}
              </button>
            </div>
            {showQr && (
              <div className="qr-wrapper">
                <div className="qr-code">
                  <QRCodeSVG
                    value={order.ticket_code || order.order_no || order.id}
                    size={180}
                    level="H"
                    includeMargin={true}
                  />
                </div>
                <p className="ticket-code">票号：{order.ticket_code || order.order_no || order.id}</p>
                <p className="qr-tip">请在演出开始前出示此二维码检票入场</p>
              </div>
            )}
          </div>
        )}

        <div className="order-section card info-section">
          <div className="section-row">
            <span className="section-label">下单时间</span>
            <span className="section-value">
              {dayjs(order.created_at || order.create_time).format('YYYY-MM-DD HH:mm:ss')}
            </span>
          </div>
          {order.pay_time && (
            <div className="section-row">
              <span className="section-label">支付时间</span>
              <span className="section-value">
                {dayjs(order.pay_time).format('YYYY-MM-DD HH:mm:ss')}
              </span>
            </div>
          )}
          <div className="section-row">
            <span className="section-label">订单编号</span>
            <span className="section-value">{order.order_no || order.id}</span>
          </div>
        </div>

        {isPaid && (
          <div className="action-section">
            <button className="btn btn-outline share-btn" onClick={handleShare}>
              <span className="share-icon">📤</span>
              分享给好友
            </button>
          </div>
        )}
      </div>

      {order.status === ORDER_STATUS.PENDING && (
        <div className="bottom-bar">
          <div className="bottom-content">
            <div className="bottom-price">
              <span className="price-label">待支付：</span>
              <span className="price-symbol">¥</span>
              <span className="price-value">{order.total_price || getTotalPrice()}</span>
            </div>
            <button
              className={`btn btn-primary pay-btn ${paying ? 'btn-disabled' : ''}`}
              onClick={handlePay}
              disabled={paying}
            >
              {paying ? '支付中...' : '立即支付'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default OrderDetail
