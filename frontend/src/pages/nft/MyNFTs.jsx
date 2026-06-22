import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import dayjs from 'dayjs'
import 'dayjs/locale/zh-cn'
import { nftApi } from '../../api/index.js'
import useAuthStore from '../../store/useAuthStore.js'
import './MyNFTs.css'

dayjs.locale('zh-cn')

const operaTypes = [
  { key: 'all', label: '全部' },
  { key: '京剧', label: '京剧' },
  { key: '昆曲', label: '昆曲' },
  { key: '越剧', label: '越剧' },
  { key: '黄梅戏', label: '黄梅戏' },
  { key: '豫剧', label: '豫剧' },
]

function MyNFTs() {
  const navigate = useNavigate()
  const { isLoggedIn } = useAuthStore()
  const [activeType, setActiveType] = useState('all')
  const [nfts, setNfts] = useState([])
  const [stats, setStats] = useState({})
  const [loading, setLoading] = useState(false)
  const [hasMore, setHasMore] = useState(true)
  const [page, setPage] = useState(1)
  const pageSize = 10
  const observerRef = useRef()
  const loadingRef = useRef(false)

  useEffect(() => {
    if (!isLoggedIn) {
      navigate('/login')
      return
    }
    fetchStats()
  }, [isLoggedIn])

  useEffect(() => {
    setNfts([])
    setPage(1)
    setHasMore(true)
    fetchNFTs(1)
  }, [activeType])

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !loadingRef.current) {
          loadMore()
        }
      },
      { threshold: 0.1 }
    )

    if (observerRef.current) {
      observer.observe(observerRef.current)
    }

    return () => observer.disconnect()
  }, [hasMore])

  const fetchStats = async () => {
    try {
      const res = await nftApi.getNFTStats()
      setStats(res || {})
    } catch (e) {
      console.error('获取藏品统计失败', e)
    }
  }

  const fetchNFTs = async (pageNum) => {
    if (loadingRef.current) return
    loadingRef.current = true
    setLoading(true)

    try {
      const params = {
        page: pageNum,
        page_size: pageSize,
      }
      if (activeType !== 'all') {
        params.opera_type = activeType
      }

      const res = await nftApi.getMyNFTs(params)
      const list = res.list || res.data || []

      if (pageNum === 1) {
        setNfts(list)
      } else {
        setNfts((prev) => [...prev, ...list])
      }

      if (list.length < pageSize) {
        setHasMore(false)
      }
    } catch (e) {
      console.error('获取藏品列表失败', e)
    } finally {
      setLoading(false)
      loadingRef.current = false
    }
  }

  const loadMore = () => {
    if (!hasMore || loadingRef.current) return
    const nextPage = page + 1
    setPage(nextPage)
    fetchNFTs(nextPage)
  }

  const handleNFTClick = (id) => {
    navigate(`/nfts/${id}`)
  }

  const formatTime = (time) => {
    return dayjs(time).format('YYYY-MM-DD HH:mm')
  }

  const handleImageError = (e) => {
    e.target.src = 'https://api.dicebear.com/7.x/shapes/svg?seed=nft-placeholder'
  }

  const getStatCount = (key) => {
    if (key === 'all') {
      return stats.total || 0
    }
    return stats.by_type?.[key] || 0
  }

  const getWaterfallColumns = () => {
    const leftColumn = []
    const rightColumn = []

    nfts.forEach((nft, index) => {
      if (index % 2 === 0) {
        leftColumn.push(nft)
      } else {
        rightColumn.push(nft)
      }
    })

    return { leftColumn, rightColumn }
  }

  const { leftColumn, rightColumn } = getWaterfallColumns()

  const renderNFTCard = (nft) => (
    <div
      key={nft.id}
      className="nft-card card"
      onClick={() => handleNFTClick(nft.id)}
    >
      <div className="nft-image-wrapper">
        <img
          src={nft.image_url || nft.image}
          alt={nft.name || nft.title}
          className="nft-image"
          onError={handleImageError}
        />
      </div>
      <div className="nft-info">
        <h3 className="nft-name">
          {nft.work_title || nft.title || '数字藏品'}
          <span className="nft-number">#{nft.token_id || nft.id}</span>
        </h3>
        <div className="nft-tags">
          {nft.opera_type && (
            <span className="tag tag-opera">{nft.opera_type}</span>
          )}
        </div>
        <div className="nft-mint-time">
          铸造时间：{formatTime(nft.mint_at || nft.created_at)}
        </div>
      </div>
    </div>
  )

  return (
    <div className="my-nfts-page">
      <div className="page-header">
        <h1 className="page-title">我的藏品</h1>
      </div>

      <div className="filter-container">
        <div className="filter-scroll">
          {operaTypes.map((type) => (
            <button
              key={type.key}
              className={`filter-item ${activeType === type.key ? 'active' : ''}`}
              onClick={() => setActiveType(type.key)}
            >
              <span className="filter-label">{type.label}</span>
              <span className="filter-count">{getStatCount(type.key)}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="nft-list">
        {nfts.length === 0 && !loading ? (
          <div className="empty">
            <p>还没有藏品，快去打赏喜欢的作品获得藏品吧~</p>
          </div>
        ) : (
          <div className="waterfall-container">
            <div className="waterfall-column">
              {leftColumn.map(renderNFTCard)}
            </div>
            <div className="waterfall-column">
              {rightColumn.map(renderNFTCard)}
            </div>
          </div>
        )}

        <div ref={observerRef} className="load-more-trigger">
          {loading && <div className="loading-text">加载中...</div>}
          {!hasMore && nfts.length > 0 && <div className="no-more-text">没有更多了</div>}
        </div>
      </div>
    </div>
  )
}

export default MyNFTs
