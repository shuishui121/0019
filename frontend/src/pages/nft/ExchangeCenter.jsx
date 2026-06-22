import { useState, useEffect } from 'react'
import dayjs from 'dayjs'
import { nftApi } from '../../api/index.js'
import './ExchangeCenter.css'

const EXCHANGE_TABS = [
  { label: '可兑换商品', value: 'items' },
  { label: '我的兑换记录', value: 'orders' },
]

const OPERA_TYPES = ['京剧', '昆曲', '越剧', '黄梅戏', '豫剧']

const OPERA_COLORS = {
  '京剧': '#c41e3a',
  '昆曲': '#1890ff',
  '越剧': '#52c41a',
  '黄梅戏': '#faad14',
  '豫剧': '#722ed1',
}

function ExchangeCenter() {
  const [activeTab, setActiveTab] = useState('items')
  const [nftStats, setNftStats] = useState(null)
  const [items, setItems] = useState([])
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(false)
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(true)
  const [selectedType, setSelectedType] = useState('全部')

  const [showExchangeModal, setShowExchangeModal] = useState(false)
  const [selectedItem, setSelectedItem] = useState(null)
  const [exchangeForm, setExchangeForm] = useState({
    receiver_name: '',
    receiver_phone: '',
    address: '',
  })
  const [exchangeLoading, setExchangeLoading] = useState(false)
  const [showSuccessModal, setShowSuccessModal] = useState(false)

  useEffect(() => {
    fetchData()
  }, [])

  useEffect(() => {
    if (activeTab === 'items') {
      fetchItems(1, true)
    } else {
      fetchOrders(1, true)
    }
  }, [activeTab, selectedType])

  const fetchData = async () => {
    try {
      const res = await nftApi.getNFTStats()
      setNftStats(res.data || res)
    } catch (e) {
      console.error('获取藏品统计失败', e)
    }
  }

  const fetchItems = async (pageNum, reset = false) => {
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

      const res = await nftApi.getExchangeItems(params)
      const list = res.list || res.data || []

      if (reset) {
        setItems(list)
        setPage(1)
      } else {
        setItems((prev) => [...prev, ...list])
        setPage(pageNum)
      }

      setHasMore(list.length >= 10)
    } catch (e) {
      console.error('获取兑换商品列表失败', e)
    } finally {
      setLoading(false)
    }
  }

  const fetchOrders = async (pageNum, reset = false) => {
    if (loading) return
    try {
      setLoading(true)
      const res = await nftApi.getExchangeOrders({
        page: pageNum,
        page_size: 10,
      })
      const list = res.list || res.data || []

      if (reset) {
        setOrders(list)
        setPage(1)
      } else {
        setOrders((prev) => [...prev, ...list])
        setPage(pageNum)
      }

      setHasMore(list.length >= 10)
    } catch (e) {
      console.error('获取兑换记录失败', e)
    } finally {
      setLoading(false)
    }
  }

  const handleExchangeClick = (item) => {
    const userCount = nftStats?.by_opera?.[item.opera_type] || 0
    if (userCount < 10) {
      alert(`藏品数量不足，需要10个${item.opera_type}藏品，当前只有${userCount}个`)
      return
    }
    setSelectedItem(item)
    setShowExchangeModal(true)
  }

  const handleFormChange = (field, value) => {
    setExchangeForm((prev) => ({
      ...prev,
      [field]: value,
    }))
  }

  const handleConfirmExchange = async () => {
    if (!exchangeForm.receiver_name) {
      alert('请填写收货人')
      return
    }
    if (!exchangeForm.receiver_phone) {
      alert('请填写联系电话')
      return
    }
    if (!exchangeForm.address) {
      alert('请填写收货地址')
      return
    }

    try {
      setExchangeLoading(true)
      await nftApi.exchangeNFTs({
        item_id: selectedItem.id,
        opera_type: selectedItem.opera_type,
        receiver_name: exchangeForm.receiver_name,
        receiver_phone: exchangeForm.receiver_phone,
        address: exchangeForm.address,
      })

      setShowExchangeModal(false)
      setShowSuccessModal(true)
      setExchangeForm({ receiver_name: '', receiver_phone: '', address: '' })

      fetchData()
      fetchItems(1, true)
    } catch (e) {
      console.error('兑换失败', e)
      alert('兑换失败，请重试')
    } finally {
      setExchangeLoading(false)
    }
  }

  const handleCloseSuccessModal = () => {
    setShowSuccessModal(false)
    setSelectedItem(null)
  }

  const loadMore = () => {
    if (!loading && hasMore) {
      if (activeTab === 'items') {
        fetchItems(page + 1)
      } else {
        fetchOrders(page + 1)
      }
    }
  }

  const getOrderStatusText = (status) => {
    const statusMap = {
      pending: '待发货',
      shipped: '已发货',
      delivered: '已签收',
      cancelled: '已取消',
    }
    return statusMap[status] || status
  }

  const getOrderStatusClass = (status) => {
    const classMap = {
      pending: 'status-pending',
      shipped: 'status-shipped',
      delivered: 'status-delivered',
      cancelled: 'status-cancelled',
    }
    return classMap[status] || ''
  }

  const getUserNftCount = (operaType) => {
    return nftStats?.by_opera?.[operaType] || 0
  }

  return (
    <div className="exchange-center-page page container">
      <div className="page-header">
        <h1 className="page-title">周边兑换</h1>
        <p className="page-desc">集齐某个剧种的10个徽章可以兑换实体周边</p>
      </div>

      {nftStats && (
        <div className="stats-section card">
          <h3 className="stats-title">我的藏品统计</h3>
          <div className="stats-grid">
            {OPERA_TYPES.map((type) => (
              <div key={type} className="stat-item">
                <div className="stat-opera-type" style={{ color: OPERA_COLORS[type] }}>
                  {type}
                </div>
                <div className="stat-count">
                  <span className="stat-value">{getUserNftCount(type)}</span>
                  <span className="stat-unit">/10</span>
                </div>
                <div className="stat-progress-bar">
                  <div
                    className="stat-progress-fill"
                    style={{
                      width: `${Math.min(100, getUserNftCount(type) * 10)}%`,
                      background: OPERA_COLORS[type],
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="tabs-section">
        {EXCHANGE_TABS.map((tab) => (
          <div
            key={tab.value}
            className={`tab-item ${activeTab === tab.value ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.value)}
          >
            {tab.label}
          </div>
        ))}
      </div>

      {activeTab === 'items' && (
        <div className="exchange-items-section">
          <div className="filter-section card">
            <div className="filter-row">
              <span className="filter-label">剧种：</span>
              <div className="filter-tags">
                {['全部', ...OPERA_TYPES].map((type) => (
                  <span
                    key={type}
                    className={`filter-tag ${selectedType === type ? 'active' : ''}`}
                    onClick={() => setSelectedType(type)}
                  >
                    {type}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="items-grid">
            {items.length > 0 ? (
              items.map((item) => {
                const userCount = getUserNftCount(item.opera_type)
                const canExchange = userCount >= 10 && item.stock > 0
                return (
                  <div key={item.id} className="item-card card">
                    <div className="item-image">
                      <img
                        src={item.image || `https://picsum.photos/200/200?random=${item.id}`}
                        alt={item.name}
                      />
                      <span
                        className="item-opera-tag"
                        style={{ background: OPERA_COLORS[item.opera_type] }}
                      >
                        {item.opera_type}
                      </span>
                    </div>
                    <div className="item-info">
                      <h4 className="item-name">{item.name}</h4>
                      <p className="item-desc">{item.description}</p>
                      <div className="item-meta">
                        <div className="meta-row">
                          <span className="meta-label">所需藏品：</span>
                          <span className="meta-value">
                            10个 {item.opera_type}藏品
                          </span>
                        </div>
                        <div className="meta-row">
                          <span className="meta-label">当前拥有：</span>
                          <span
                            className={`meta-value ${userCount >= 10 ? 'enough' : 'insufficient'}`}
                          >
                            {userCount}个
                          </span>
                        </div>
                        <div className="meta-row">
                          <span className="meta-label">库存：</span>
                          <span className={`meta-value ${item.stock > 0 ? 'in-stock' : 'out-of-stock'}`}>
                            {item.stock > 0 ? `${item.stock}件` : '已售罄'}
                          </span>
                        </div>
                      </div>
                      <button
                        className={`btn exchange-btn ${canExchange ? 'btn-primary' : 'btn-disabled'}`}
                        onClick={() => canExchange && handleExchangeClick(item)}
                        disabled={!canExchange}
                      >
                        {canExchange ? '立即兑换' : item.stock <= 0 ? '已售罄' : '藏品不足'}
                      </button>
                    </div>
                  </div>
                )
              })
            ) : loading ? (
              <div className="loading-state">加载中...</div>
            ) : (
              <div className="empty-state">暂无可兑换商品</div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'orders' && (
        <div className="exchange-orders-section">
          <div className="orders-list">
            {orders.length > 0 ? (
              orders.map((order) => (
                <div key={order.id} className="order-card card">
                  <div className="order-header">
                    <span className="order-no">订单号：{order.order_no}</span>
                    <span className={`order-status ${getOrderStatusClass(order.status)}`}>
                      {getOrderStatusText(order.status)}
                    </span>
                  </div>
                  <div className="order-body">
                    <div className="order-item-info">
                      <img
                        src={order.item_image || `https://picsum.photos/80/80?random=${order.id}`}
                        alt={order.item_name}
                        className="order-item-image"
                      />
                      <div className="order-item-detail">
                        <h4 className="order-item-name">{order.item_name}</h4>
                        <p className="order-item-opera">
                          {order.opera_type} · 消耗10个藏品
                        </p>
                      </div>
                    </div>
                    <div className="order-address">
                      <div className="address-row">
                        <span className="address-label">收货人：</span>
                        <span className="address-value">{order.receiver_name}</span>
                      </div>
                      <div className="address-row">
                        <span className="address-label">联系电话：</span>
                        <span className="address-value">{order.receiver_phone}</span>
                      </div>
                      <div className="address-row">
                        <span className="address-label">收货地址：</span>
                        <span className="address-value">{order.address}</span>
                      </div>
                    </div>
                  </div>
                  <div className="order-footer">
                    <span className="order-time">
                      兑换时间：{dayjs(order.created_at).format('YYYY-MM-DD HH:mm')}
                    </span>
                  </div>
                </div>
              ))
            ) : loading ? (
              <div className="loading-state">加载中...</div>
            ) : (
              <div className="empty-state">暂无兑换记录</div>
            )}
          </div>
        </div>
      )}

      {(items.length > 0 || orders.length > 0) && (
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

      {showExchangeModal && selectedItem && (
        <div className="modal-overlay" onClick={() => setShowExchangeModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">确认兑换</h3>
              <span className="modal-close" onClick={() => setShowExchangeModal(false)}>
                ×
              </span>
            </div>
            <div className="modal-body">
              <div className="exchange-item-preview">
                <img
                  src={selectedItem.image || `https://picsum.photos/100/100?random=${selectedItem.id}`}
                  alt={selectedItem.name}
                  className="preview-image"
                />
                <div className="preview-info">
                  <h4 className="preview-name">{selectedItem.name}</h4>
                  <p className="preview-opera">
                    {selectedItem.opera_type} · 消耗10个藏品
                  </p>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">收货人</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="请输入收货人姓名"
                  value={exchangeForm.receiver_name}
                  onChange={(e) => handleFormChange('receiver_name', e.target.value)}
                />
              </div>
              <div className="form-group">
                <label className="form-label">联系电话</label>
                <input
                  type="tel"
                  className="form-input"
                  placeholder="请输入联系电话"
                  value={exchangeForm.receiver_phone}
                  onChange={(e) => handleFormChange('receiver_phone', e.target.value)}
                />
              </div>
              <div className="form-group">
                <label className="form-label">收货地址</label>
                <textarea
                  className="form-textarea"
                  placeholder="请输入详细收货地址"
                  rows={3}
                  value={exchangeForm.address}
                  onChange={(e) => handleFormChange('address', e.target.value)}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button
                className="btn btn-outline"
                onClick={() => setShowExchangeModal(false)}
              >
                取消
              </button>
              <button
                className="btn btn-primary"
                onClick={handleConfirmExchange}
                disabled={exchangeLoading}
              >
                {exchangeLoading ? '兑换中...' : '确认兑换'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showSuccessModal && selectedItem && (
        <div className="modal-overlay" onClick={handleCloseSuccessModal}>
          <div className="modal-content success-modal" onClick={(e) => e.stopPropagation()}>
            <div className="success-icon">✓</div>
            <h3 className="success-title">兑换成功！</h3>
            <p className="success-desc">
              您已成功兑换 {selectedItem.name}，我们将尽快为您发货
            </p>
            <button
              className="btn btn-primary success-btn"
              onClick={handleCloseSuccessModal}
            >
              确定
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default ExchangeCenter
