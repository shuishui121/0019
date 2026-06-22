import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import dayjs from 'dayjs'
import 'dayjs/locale/zh-cn'
import { nftApi } from '../../api/index.js'
import useAuthStore from '../../store/useAuthStore.js'
import './NFTDetail.css'

dayjs.locale('zh-cn')

function NFTDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { isLoggedIn, user } = useAuthStore()
  const [nft, setNft] = useState(null)
  const [loading, setLoading] = useState(true)
  const [showTransferModal, setShowTransferModal] = useState(false)
  const [toUserId, setToUserId] = useState('')
  const [transferring, setTransferring] = useState(false)
  const [showHistory, setShowHistory] = useState(false)
  const [history, setHistory] = useState([])
  const [historyLoading, setHistoryLoading] = useState(false)
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(true)
  const [copiedField, setCopiedField] = useState(null)

  useEffect(() => {
    fetchNFTDetail()
  }, [id])

  useEffect(() => {
    if (showHistory) {
      fetchTransferHistory(1)
    }
  }, [showHistory])

  const fetchNFTDetail = async () => {
    try {
      setLoading(true)
      const data = await nftApi.getNFTDetail(id)
      setNft(data)
    } catch (e) {
      console.error('获取藏品详情失败', e)
    } finally {
      setLoading(false)
    }
  }

  const fetchTransferHistory = async (pageNum) => {
    try {
      setHistoryLoading(true)
      const res = await nftApi.getTransferHistory(id, { page: pageNum, page_size: 10 })
      const list = res.list || res.data || []
      if (pageNum === 1) {
        setHistory(list)
      } else {
        setHistory((prev) => [...prev, ...list])
      }
      setPage(pageNum)
      setHasMore(list.length >= 10)
    } catch (e) {
      console.error('获取流转历史失败', e)
    } finally {
      setHistoryLoading(false)
    }
  }

  const loadMoreHistory = () => {
    if (!historyLoading && hasMore) {
      fetchTransferHistory(page + 1)
    }
  }

  const copyToClipboard = (text, field) => {
    navigator.clipboard.writeText(text)
    setCopiedField(field)
    setTimeout(() => setCopiedField(null), 2000)
  }

  const handleTransfer = () => {
    if (!isLoggedIn) {
      navigate('/login')
      return
    }
    if (nft?.holder_id !== user?.id) {
      alert('您不是该藏品的持有者，无法转赠')
      return
    }
    setShowTransferModal(true)
  }

  const confirmTransfer = async () => {
    if (!toUserId.trim()) {
      alert('请输入对方用户ID')
      return
    }
    if (!window.confirm('确定要将此藏品转赠给该用户吗？转赠后无法撤销。')) {
      return
    }
    try {
      setTransferring(true)
      await nftApi.transferNFT(id, { to_user_id: toUserId.trim() })
      alert('转赠成功！')
      setShowTransferModal(false)
      setToUserId('')
      fetchNFTDetail()
    } catch (e) {
      console.error('转赠失败', e)
      alert('转赠失败：' + (e.response?.data?.message || e.message))
    } finally {
      setTransferring(false)
    }
  }

  const toggleHistory = () => {
    setShowHistory(!showHistory)
    if (!showHistory) {
      setHistory([])
      setPage(1)
      setHasMore(true)
    }
  }

  const formatTime = (time) => {
    return dayjs(time).format('YYYY-MM-DD HH:mm:ss')
  }

  const isOwner = nft && user && nft.holder_id === user.id

  if (loading) {
    return (
      <div className="nft-detail-page">
        <div className="loading-container">
          <div className="loading-text">加载中...</div>
        </div>
      </div>
    )
  }

  if (!nft) {
    return (
      <div className="nft-detail-page">
        <div className="empty">藏品不存在或已被销毁</div>
      </div>
    )
  }

  return (
    <div className="nft-detail-page">
      <div className="nft-detail-card card">
        <div className="nft-image-wrapper">
          <img
            src={nft.image_url || `https://api.dicebear.com/7.x/shapes/svg?seed=${nft.id}`}
            alt={nft.name}
            className="nft-image"
          />
        </div>

        <div className="nft-info-section">
          <div className="nft-title-row">
            <h1 className="nft-name">{nft.name}</h1>
            <span className="nft-id">#{nft.serial_number || nft.id}</span>
          </div>

          {nft.opera_type && (
            <div className="nft-tags">
              <span className="tag tag-opera">{nft.opera_type}</span>
            </div>
          )}

          {nft.description && (
            <div className="nft-description">
              <p>{nft.description}</p>
            </div>
          )}
        </div>

        <div className="nft-section">
          <h3 className="section-title">铸造信息</h3>
          <div className="info-list">
            <div className="info-item">
              <span className="info-label">铸造时间</span>
              <span className="info-value">{formatTime(nft.mint_time || nft.created_at)}</span>
            </div>
            <div className="info-item">
              <span className="info-label">交易哈希</span>
              <span
                className={`info-value copyable ${copiedField === 'tx_hash' ? 'copied' : ''}`}
                onClick={() => copyToClipboard(nft.tx_hash, 'tx_hash')}
              >
                {nft.tx_hash || '-'}
                <span className="copy-icon">{copiedField === 'tx_hash' ? '✓' : '📋'}</span>
              </span>
            </div>
            <div className="info-item">
              <span className="info-label">区块高度</span>
              <span className="info-value">{nft.block_height || '-'}</span>
            </div>
            <div className="info-item">
              <span className="info-label">合约地址</span>
              <span
                className={`info-value copyable ${copiedField === 'contract' ? 'copied' : ''}`}
                onClick={() => copyToClipboard(nft.contract_address, 'contract')}
              >
                {nft.contract_address || '-'}
                <span className="copy-icon">{copiedField === 'contract' ? '✓' : '📋'}</span>
              </span>
            </div>
          </div>
        </div>

        <div className="nft-section">
          <h3 className="section-title">持有者</h3>
          <div
            className="holder-info"
            onClick={() => navigate(`/users/${nft.holder_id}`)}
          >
            <img
              src={nft.holder_avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${nft.holder_id}`}
              alt="avatar"
              className="avatar avatar-md"
            />
            <span className="holder-name">{nft.holder_nickname || nft.holder_username || '戏迷'}</span>
          </div>
        </div>

        <div className="nft-section">
          <h3 className="section-title">属性信息</h3>
          <div className="info-list">
            <div className="info-item">
              <span className="info-label">剧种</span>
              <span className="info-value">{nft.opera_type || '-'}</span>
            </div>
            <div className="info-item">
              <span className="info-label">目标类型</span>
              <span className="info-value">{nft.target_type || '-'}</span>
            </div>
            <div className="info-item">
              <span className="info-label">目标ID</span>
              <span className="info-value">{nft.target_id || '-'}</span>
            </div>
            <div className="info-item">
              <span className="info-label">序列号</span>
              <span className="info-value">{nft.serial_number || '-'}</span>
            </div>
          </div>
        </div>

        <div className="nft-actions">
          {isOwner && (
            <button className="action-btn primary" onClick={handleTransfer}>
              <span className="action-icon">🎁</span>
              <span className="action-text">转赠</span>
            </button>
          )}
          <button
            className={`action-btn ${showHistory ? 'active' : ''}`}
            onClick={toggleHistory}
          >
            <span className="action-icon">📜</span>
            <span className="action-text">流转历史</span>
          </button>
        </div>
      </div>

      {showHistory && (
        <div className="history-section">
          <div className="history-header">
            <h3 className="section-title">流转历史</h3>
          </div>
          {historyLoading && history.length === 0 ? (
            <div className="loading-text">加载中...</div>
          ) : history.length === 0 ? (
            <div className="empty">暂无流转记录</div>
          ) : (
            <>
              <div className="history-list">
                {history.map((item, index) => (
                  <div key={item.id || index} className="history-item">
                    <div className="history-time">{formatTime(item.created_at || item.transfer_time)}</div>
                    <div className="history-flow">
                      <span
                        className="user-link"
                        onClick={() => navigate(`/users/${item.from_user_id}`)}
                      >
                        {item.from_nickname || item.from_username || '系统'}
                      </span>
                      <span className="flow-arrow">→</span>
                      <span
                        className="user-link"
                        onClick={() => navigate(`/users/${item.to_user_id}`)}
                      >
                        {item.to_nickname || item.to_username || '用户'}
                      </span>
                    </div>
                    {item.tx_hash && (
                      <div
                        className={`history-tx ${copiedField === `tx_${index}` ? 'copied' : ''}`}
                        onClick={() => copyToClipboard(item.tx_hash, `tx_${index}`)}
                      >
                        Tx: {item.tx_hash.slice(0, 10)}...{item.tx_hash.slice(-8)}
                        <span className="copy-icon">{copiedField === `tx_${index}` ? '✓' : '📋'}</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
              {hasMore && (
                <button
                  className="load-more-btn"
                  onClick={loadMoreHistory}
                  disabled={historyLoading}
                >
                  {historyLoading ? '加载中...' : '加载更多'}
                </button>
              )}
            </>
          )}
        </div>
      )}

      {showTransferModal && (
        <div className="modal-overlay" onClick={() => setShowTransferModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>转赠藏品</h3>
              <button className="modal-close" onClick={() => setShowTransferModal(false)}>
                ✕
              </button>
            </div>
            <div className="modal-body">
              <div className="transfer-nft-info">
                <img
                  src={nft.image_url || `https://api.dicebear.com/7.x/shapes/svg?seed=${nft.id}`}
                  alt=""
                  className="transfer-nft-img"
                />
                <div>
                  <div className="transfer-nft-name">{nft.name}</div>
                  <div className="transfer-nft-id">#{nft.serial_number || nft.id}</div>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">对方用户ID</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="请输入对方用户ID"
                  value={toUserId}
                  onChange={(e) => setToUserId(e.target.value)}
                />
              </div>
              <div className="transfer-warning">
                ⚠️ 转赠操作无法撤销，请确认对方用户ID正确
              </div>
            </div>
            <div className="modal-footer">
              <button
                className="btn btn-secondary"
                onClick={() => setShowTransferModal(false)}
              >
                取消
              </button>
              <button
                className="btn btn-primary"
                onClick={confirmTransfer}
                disabled={transferring || !toUserId.trim()}
              >
                {transferring ? '转赠中...' : '确认转赠'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default NFTDetail
