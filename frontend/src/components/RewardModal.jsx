import { useState, useEffect } from 'react'
import { rewardApi } from '../api/index.js'
import './RewardModal.css'

const presetAmounts = [1, 5, 10]
const payChannels = [
  { key: 'wechat', label: '微信支付', icon: '💚' },
  { key: 'alipay', label: '支付宝', icon: '💙' },
]

function RewardModal({ visible, onClose, postId, targetType, onSuccess }) {
  const [selectedAmount, setSelectedAmount] = useState(1)
  const [customAmount, setCustomAmount] = useState('')
  const [selectedChannel, setSelectedChannel] = useState('wechat')
  const [loading, setLoading] = useState(false)
  const [showSuccess, setShowSuccess] = useState(false)
  const [nftData, setNftData] = useState(null)

  useEffect(() => {
    if (visible) {
      setSelectedAmount(1)
      setCustomAmount('')
      setSelectedChannel('wechat')
      setShowSuccess(false)
      setNftData(null)
    }
  }, [visible])

  const handleAmountSelect = (amount) => {
    setSelectedAmount(amount)
    setCustomAmount('')
  }

  const handleCustomAmountChange = (e) => {
    const value = e.target.value
    if (/^\d*\.?\d{0,2}$/.test(value)) {
      setCustomAmount(value)
      setSelectedAmount(null)
    }
  }

  const getFinalAmount = () => {
    if (customAmount) {
      return parseFloat(customAmount) || 0
    }
    return selectedAmount || 0
  }

  const validateAmount = () => {
    const amount = getFinalAmount()
    return amount >= 1
  }

  const handleConfirm = async () => {
    const amount = getFinalAmount()
    if (!validateAmount()) {
      alert('打赏金额不能小于1元')
      return
    }

    try {
      setLoading(true)
      const order = await rewardApi.createReward({
        target_type: targetType,
        target_id: postId,
        amount: amount,
        pay_channel: selectedChannel,
      })

      const orderId = order.id || order.order_id
      if (orderId) {
        const payResult = await rewardApi.simulatePay(orderId)
        if (payResult && payResult.nft) {
          setNftData(payResult.nft)
          setShowSuccess(true)
        }
      }
    } catch (e) {
      console.error('打赏失败', e)
      alert(e.message || '打赏失败，请重试')
    } finally {
      setLoading(false)
    }
  }

  const handleSuccessClose = () => {
    setShowSuccess(false)
    if (onSuccess) {
      onSuccess()
    }
    onClose()
  }

  const handleMaskClick = (e) => {
    if (e.target === e.currentTarget && !showSuccess) {
      onClose()
    }
  }

  if (!visible) return null

  const nftImage = nftData?.collection?.image_url || nftData?.image_url
  const nftSerial = nftData?.serial_number
  const nftTokenId = nftData?.token_id

  return (
    <div className="reward-modal-overlay" onClick={handleMaskClick}>
      <div className="reward-modal card">
        {!showSuccess ? (
          <>
            <div className="modal-header">
              <h3 className="modal-title">打赏支持</h3>
              <button className="modal-close" onClick={onClose}>
                ✕
              </button>
            </div>

            <div className="modal-body">
              <div className="amount-section">
                <div className="section-label">选择金额</div>
                <div className="preset-amounts">
                  {presetAmounts.map((amount) => (
                    <button
                      key={amount}
                      className={`amount-btn ${selectedAmount === amount ? 'active' : ''}`}
                      onClick={() => handleAmountSelect(amount)}
                    >
                      ¥{amount}
                    </button>
                  ))}
                </div>
                <div className="custom-amount">
                  <span className="amount-prefix">¥</span>
                  <input
                    type="text"
                    className="custom-amount-input"
                    placeholder="自定义金额"
                    value={customAmount}
                    onChange={handleCustomAmountChange}
                  />
                </div>
              </div>

              <div className="channel-section">
                <div className="section-label">选择支付方式</div>
                <div className="channel-list">
                  {payChannels.map((channel) => (
                    <div
                      key={channel.key}
                      className={`channel-item ${selectedChannel === channel.key ? 'active' : ''}`}
                      onClick={() => setSelectedChannel(channel.key)}
                    >
                      <span className="channel-icon">{channel.icon}</span>
                      <span className="channel-name">{channel.label}</span>
                      <span className={`radio ${selectedChannel === channel.key ? 'checked' : ''}>●</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="reward-notice">
                <span className="notice-icon">💡</span>
                <span className="notice-text">打赏后将获得该作品的数字藏品纪念徽章</span>
              </div>
            </div>

            <div className="modal-footer">
              <div className="total-amount">
                <span className="total-label">应付金额：</span>
                <span className="total-value">¥{getFinalAmount().toFixed(2)}</span>
              </div>
              <button
                className={`btn btn-primary confirm-btn ${loading || !validateAmount() ? 'btn-disabled' : ''}`}
                onClick={handleConfirm}
                disabled={loading || !validateAmount()}
              >
                {loading ? '处理中...' : '确认打赏'}
              </button>
            </div>
          </>
        ) : (
          <div className="success-content">
            <div className="success-icon">🎉</div>
            <h3 className="success-title">打赏成功</h3>
            <p className="success-desc">感谢您的支持，您已获得该作品的数字藏品纪念徽章</p>
            {nftData && (
              <div className="nft-card">
                <div className="nft-image-wrapper">
                  <img
                    src={nftImage || `https://picsum.photos/200/200?random=${postId}`}
                    alt="NFT 藏品"
                    className="nft-image"
                  />
                </div>
                <div className="nft-info">
                  <div className="nft-name">{nftData.collection?.name || '数字藏品纪念徽章'}</div>
                  {nftSerial && (
                    <div className="nft-serial">编号：#{String(nftSerial).padStart(4, '0')}</div>
                  )}
                  {nftTokenId && (
                    <div className="nft-token-id">Token ID: {nftTokenId}</div>
                  )}
                </div>
              </div>
            )}
            <button className="btn btn-primary success-btn" onClick={handleSuccessClose}>
              确定
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

export default RewardModal
