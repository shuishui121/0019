import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { nftApi } from '../../api/index.js'
import './NFTLeaderboard.css'

const OPERA_TYPES = ['全部', '京剧', '昆曲', '越剧', '黄梅戏', '豫剧']

function NFTLeaderboard() {
  const navigate = useNavigate()
  const [leaderboard, setLeaderboard] = useState([])
  const [loading, setLoading] = useState(false)
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(true)
  const [selectedType, setSelectedType] = useState('全部')

  useEffect(() => {
    fetchLeaderboard(1, true)
  }, [selectedType])

  const fetchLeaderboard = async (pageNum, reset = false) => {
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

      const res = await nftApi.getNFTLeaderboard(params)
      const list = res.list || res.data || []

      if (reset) {
        setLeaderboard(list)
        setPage(1)
      } else {
        setLeaderboard((prev) => [...prev, ...list])
        setPage(pageNum)
      }

      setHasMore(list.length >= 10)
    } catch (e) {
      console.error('获取排行榜数据失败', e)
    } finally {
      setLoading(false)
    }
  }

  const handleTypeClick = (type) => {
    setSelectedType(type)
  }

  const handleUserClick = (userId) => {
    navigate(`/users/${userId}`)
  }

  const loadMore = () => {
    if (!loading && hasMore) {
      fetchLeaderboard(page + 1)
    }
  }

  const getRankIcon = (rank) => {
    switch (rank) {
      case 1:
        return '🥇'
      case 2:
        return '🥈'
      case 3:
        return '🥉'
      default:
        return rank
    }
  }

  return (
    <div className="nft-leaderboard-page page container">
      <div className="page-header">
        <h1 className="page-title">藏品排行榜</h1>
      </div>

      <div className="filter-section card">
        <div className="filter-row">
          <span className="filter-label">剧种：</span>
          <div className="filter-tags">
            {OPERA_TYPES.map((type) => (
              <span
                key={type}
                className={`filter-tag ${selectedType === type ? 'active' : ''}`}
                onClick={() => handleTypeClick(type)}
              >
                {type}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="leaderboard-list">
        {leaderboard.length > 0 ? (
          leaderboard.map((item, index) => {
            const actualRank = (page - 1) * 10 + index + 1
            const isTopThree = actualRank <= 3
            return (
              <div
                key={item.user_id || index}
                className={`leaderboard-item card ${isTopThree ? `rank-${actualRank}` : ''}`}
              >
                <div className="rank-number">{getRankIcon(actualRank)}</div>
                <div
                  className="user-avatar-wrapper"
                  onClick={() => handleUserClick(item.user_id)}
                >
                  <img
                    src={item.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${item.user_id}`}
                    alt={item.nickname}
                    className="avatar avatar-lg"
                  />
                </div>
                <div className="user-info">
                  <span
                    className="user-nickname"
                    onClick={() => handleUserClick(item.user_id)}
                  >
                    {item.nickname || '戏迷用户'}
                  </span>
                  <span className="user-opera-type">{item.opera_type || selectedType}</span>
                </div>
                <div className="nft-count">
                  <span className="count-value">{item.count || item.nft_count || 0}</span>
                  <span className="count-label">个藏品</span>
                </div>
              </div>
            )
          })
        ) : loading ? (
          <div className="loading-state">加载中...</div>
        ) : (
          <div className="empty-state">暂无排行榜数据</div>
        )}
      </div>

      {leaderboard.length > 0 && (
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

export default NFTLeaderboard
