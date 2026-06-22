import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import dayjs from 'dayjs'
import { walletApi } from '../../api/index.js'
import useAuthStore from '../../store/useAuthStore.js'
import './Wallet.css'

const TYPE_TABS = [
  { label: '全部', value: 0 },
  { label: '收入', value: 'income' },
  { label: '支出', value: 'expense' },
]

const TRANSACTION_TYPES = {
  1: { name: '打赏收入', icon: '💰', color: 'var(--success-color)', isIncome: true },
  2: { name: '打赏支出', icon: '🎁', color: 'var(--error-color)', isIncome: false },
  3: { name: '兑换支出', icon: '🎯', color: 'var(--error-color)', isIncome: false },
  4: { name: '转账转出', icon: '↗️', color: 'var(--error-color)', isIncome: false },
  5: { name: '转账转入', icon: '↙️', color: 'var(--success-color)', isIncome: true },
}

const INCOME_TYPES = [1, 5]
const EXPENSE_TYPES = [2, 3, 4]

function Wallet() {
  const navigate = useNavigate()
  const { isLoggedIn } = useAuthStore()
  const [wallet, setWallet] = useState(null)
  const [transactions, setTransactions] = useState([])
  const [loading, setLoading] = useState(false)
  const [walletLoading, setWalletLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(true)
  const [activeTab, setActiveTab] = useState(0)
  const [copySuccess, setCopySuccess] = useState(false)

  useEffect(() => {
    if (!isLoggedIn) {
      navigate('/login')
      return
    }
    fetchWallet()
  }, [isLoggedIn, navigate])

  useEffect(() => {
    if (isLoggedIn) {
      fetchTransactions(1, true)
    }
  }, [activeTab, isLoggedIn])

  const fetchWallet = async () => {
    try {
      setWalletLoading(true)
      const res = await walletApi.getWallet()
      setWallet(res.data || res)
    } catch (e) {
      console.error('获取钱包信息失败', e)
    } finally {
      setWalletLoading(false)
    }
  }

  const fetchTransactions = useCallback(async (pageNum, reset = false) => {
    if (loading && !reset) return
    try {
      setLoading(true)
      const params = {
        page: pageNum,
        page_size: 10,
      }

      if (activeTab !== 0) {
        if (activeTab === 'income') {
          params.type = INCOME_TYPES
        } else if (activeTab === 'expense') {
          params.type = EXPENSE_TYPES
        } else {
          params.type = activeTab
        }
      }

      const res = await walletApi.getTransactions(params)
      const list = res.list || res.data || res.transactions || []

      if (reset) {
        setTransactions(list)
        setPage(1)
      } else {
        setTransactions((prev) => [...prev, ...list])
        setPage(pageNum)
      }

      setHasMore(list.length >= 10)
    } catch (e) {
      console.error('获取交易记录失败', e)
    } finally {
      setLoading(false)
    }
  }, [activeTab, loading])

  const loadMore = () => {
    if (!loading && hasMore) {
      fetchTransactions(page + 1)
    }
  }

  const handleTabClick = (tab) => {
    setActiveTab(tab)
  }

  const copyAddress = async () => {
    if (wallet?.address) {
      try {
        await navigator.clipboard.writeText(wallet.address)
        setCopySuccess(true)
        setTimeout(() => setCopySuccess(false), 2000)
      } catch (e) {
        const textArea = document.createElement('textarea')
        textArea.value = wallet.address
        document.body.appendChild(textArea)
        textArea.select()
        document.execCommand('copy')
        document.body.removeChild(textArea)
        setCopySuccess(true)
        setTimeout(() => setCopySuccess(false), 2000)
      }
    }
  }

  const formatAmount = (type, amount) => {
    const typeInfo = TRANSACTION_TYPES[type]
    if (!typeInfo) return `+${amount}`
    return typeInfo.isIncome ? `+${amount}` : `-${amount}`
  }

  const getAmountColor = (type) => {
    const typeInfo = TRANSACTION_TYPES[type]
    return typeInfo?.color || 'var(--text-primary)'
  }

  const getTotalIncome = () => {
    return wallet?.total_income || 0
  }

  const getTotalExpense = () => {
    return wallet?.total_expense || 0
  }

  return (
    <div className="wallet-page page">
      <div className="page-header">
        <h1 className="page-title">我的钱包</h1>
      </div>

      <div className="wallet-card card">
        {walletLoading ? (
          <div className="loading-state">加载中...</div>
        ) : (
          <>
            <div className="balance-section">
              <div className="balance-label">当前余额</div>
              <div className="balance-amount">
                <span className="balance-value">{wallet?.balance || 0}</span>
                <span className="balance-unit"> 币</span>
              </div>
            </div>

            <div className="stats-section">
              <div className="stat-item">
                <div className="stat-label">总收入</div>
                <div className="stat-value income">+{getTotalIncome()}</div>
              </div>
              <div className="stat-divider"></div>
              <div className="stat-item">
                <div className="stat-label">总支出</div>
                <div className="stat-value expense">-{getTotalExpense()}</div>
              </div>
            </div>

            <div className="address-section">
              <span className="address-label">钱包地址：</span>
              <span className="address-value" onClick={copyAddress}>
                {wallet?.address || '-'}
                <span className="copy-icon">{copySuccess ? '✓' : '📋'}</span>
              </span>
              {copySuccess && <span className="copy-success">已复制</span>}
            </div>

            <div className="notice-section">
              <p className="notice-text">
                <span className="notice-icon">💡</span>
                虚拟币不能提现，仅可用于打赏其他作品或兑换周边
              </p>
              <p className="notice-text">
                <span className="notice-icon">💡</span>
                打赏收入会自动转入您的钱包
              </p>
            </div>
          </>
        )}
      </div>

      <div className="tabs-section">
        <div className="tabs">
          {TYPE_TABS.map((tab) => (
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

      <div className="transaction-list">
        {loading && transactions.length === 0 ? (
          <div className="loading-state">加载中...</div>
        ) : transactions.length > 0 ? (
          transactions.map((tx) => {
            const typeInfo = TRANSACTION_TYPES[tx.type] || { name: '未知', icon: '📝', color: 'var(--text-secondary)', isIncome: true }
            return (
              <div key={tx.id} className="transaction-card card">
                <div className="transaction-left">
                  <div className="transaction-icon" style={{ background: `${typeInfo.color}20` }}>
                    {typeInfo.icon}
                  </div>
                  <div className="transaction-info">
                    <div className="transaction-name">{typeInfo.name}</div>
                    <div className="transaction-time">
                      {dayjs(tx.created_at || tx.create_time).format('YYYY-MM-DD HH:mm')}
                    </div>
                    {tx.description && (
                      <div className="transaction-desc">{tx.description}</div>
                    )}
                  </div>
                </div>
                <div className="transaction-right">
                  <div
                    className="transaction-amount"
                    style={{ color: getAmountColor(tx.type) }}
                  >
                    {formatAmount(tx.type, tx.amount)}
                  </div>
                </div>
              </div>
            )
          })
        ) : (
          <div className="empty-state">
            <div className="empty-icon">📭</div>
            <p className="empty-text">暂无交易记录</p>
          </div>
        )}
      </div>

      {transactions.length > 0 && (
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

export default Wallet
