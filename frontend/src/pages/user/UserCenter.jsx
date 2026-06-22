import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import useAuthStore from '../../store/useAuthStore.js'
import { walletApi, nftApi, authApi } from '../../api/index.js'
import './UserCenter.css'

function UserCenter() {
  const navigate = useNavigate()
  const { user, isLoggedIn, logout } = useAuthStore()
  const [wallet, setWallet] = useState(null)
  const [nftStats, setNftStats] = useState({})
  const [totalNFTs, setTotalNFTs] = useState(0)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!isLoggedIn) {
      navigate('/login')
      return
    }
    fetchData()
  }, [isLoggedIn])

  const fetchData = async () => {
    try {
      setLoading(true)
      const [walletData, nftStatsData, profileData] = await Promise.all([
        walletApi.getWallet().catch(() => null),
        nftApi.getNFTStats().catch(() => ({})),
        authApi.getProfile().catch(() => null),
      ])
      setWallet(walletData)
      setNftStats(nftStatsData || {})
      const total = Object.values(nftStatsData || {}).reduce((sum, count) => sum + (count || 0), 0)
      setTotalNFTs(total)
      if (profileData) {
        useAuthStore.getState().updateUser(profileData)
      }
    } catch (e) {
      console.error('获取个人中心数据失败', e)
    } finally {
      setLoading(false)
    }
  }

  const handleLogout = () => {
    if (window.confirm('确定要退出登录吗？')) {
      logout()
      navigate('/login')
    }
  }

  const menuItems = [
    { path: '/user/works', label: '我的作品', icon: '🎤', desc: '管理我上传的唱段和作品' },
    { path: '/user/nfts', label: '我的藏品', icon: '🎁', desc: `已获得 ${totalNFTs} 个数字藏品` },
    { path: '/wallet', label: '我的钱包', icon: '💰', desc: `余额 ${wallet?.balance?.toFixed(2) || '0.00'} 戏币` },
    { path: '/exchange', label: '周边兑换', icon: '🎁', desc: '用藏品兑换实体周边' },
    { path: '/my/tickets', label: '我的票夹', icon: '🎫', desc: '查看已购买的演出门票' },
    { path: '/user/watched', label: '看过的戏', icon: '🎬', desc: '记录我看过的演出' },
    { path: '/user/messages', label: '消息通知', icon: '🔔', desc: '查看系统和互动消息' },
    { path: '/users/' + (user?.id || ''), label: '我的主页', icon: '👤', desc: '查看我的个人主页' },
  ]

  const statsItems = [
    { label: '藏品数量', value: totalNFTs, icon: '🎁' },
    { label: '钱包余额', value: wallet?.balance?.toFixed(2) || '0.00', icon: '💰', suffix: '币' },
    { label: '累计收入', value: wallet?.total_income?.toFixed(2) || '0.00', icon: '📈', suffix: '币' },
    { label: '累计支出', value: wallet?.total_expense?.toFixed(2) || '0.00', icon: '📉', suffix: '币' },
  ]

  if (loading) {
    return (
      <div className="user-center-page">
        <div className="loading-container">
          <div className="loading-text">加载中...</div>
        </div>
      </div>
    )
  }

  return (
    <div className="user-center-page">
      <div className="profile-card card">
        <div className="profile-header">
          <img
            src={user?.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.id || 'user'}`}
            alt="avatar"
            className="profile-avatar"
          />
          <div className="profile-info">
            <h2 className="profile-name">{user?.nickname || user?.username || '戏迷'}</h2>
            <p className="profile-bio">{user?.bio || '这个人很懒，什么也没留下~'}</p>
            <button
              className="btn btn-outline btn-sm"
              onClick={() => navigate('/user/center')}
            >
              编辑资料
            </button>
          </div>
        </div>

        <div className="stats-grid">
          {statsItems.map((item, index) => (
            <div key={index} className="stat-item">
              <span className="stat-icon">{item.icon}</span>
              <div className="stat-content">
                <span className="stat-value">
                  {item.value}{item.suffix || ''}
                </span>
                <span className="stat-label">{item.label}</span>
              </div>
            </div>
          ))}
        </div>

        {wallet?.wallet_address && (
          <div className="wallet-address">
            <span className="wallet-label">钱包地址：</span>
            <span className="wallet-value">{wallet.wallet_address.slice(0, 10)}...{wallet.wallet_address.slice(-8)}</span>
          </div>
        )}
      </div>

      {Object.keys(nftStats).length > 0 && (
        <div className="card">
          <h3 className="section-title">藏品分布</h3>
          <div className="opera-stats">
            {Object.entries(nftStats).map(([operaType, count]) => (
              <div key={operaType} className="opera-stat-item">
                <span className="opera-name">{operaType}</span>
                <div className="opera-progress">
                  <div
                    className="opera-progress-fill"
                    style={{ width: `${Math.min((count / 10) * 100, 100)}%` }}
                  />
                </div>
                <span className="opera-count">{count}/10</span>
                {count >= 10 && <span className="opera-badge">可兑换</span>}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="card">
        <h3 className="section-title">功能菜单</h3>
        <div className="menu-grid">
          {menuItems.map((item, index) => (
            <div
              key={index}
              className="menu-item card"
              onClick={() => navigate(item.path)}
            >
              <span className="menu-icon">{item.icon}</span>
              <div className="menu-content">
                <span className="menu-label">{item.label}</span>
                <span className="menu-desc">{item.desc}</span>
              </div>
              <span className="menu-arrow">›</span>
            </div>
          ))}
        </div>
      </div>

      <div className="card">
        <div className="tip-box">
          <span className="tip-icon">💡</span>
          <div className="tip-content">
            <p className="tip-title">温馨提示</p>
            <p className="tip-text">虚拟币不能提现，仅可用于打赏其他作品或兑换周边。集齐某个剧种的10个徽章可以兑换实体周边哦~</p>
          </div>
        </div>
      </div>

      <div className="logout-section">
        <button className="btn btn-outline btn-block" onClick={handleLogout}>
          退出登录
        </button>
      </div>
    </div>
  )
}

export default UserCenter
