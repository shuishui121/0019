import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { userApi } from '../../api/index.js'
import useAuthStore from '../../store/useAuthStore.js'
import './MyWorks.css'

function MyWorks() {
  const navigate = useNavigate()
  const { isLoggedIn } = useAuthStore()
  const [works, setWorks] = useState([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(true)
  const [playingId, setPlayingId] = useState(null)
  const [showUploadModal, setShowUploadModal] = useState(false)
  const [uploadForm, setUploadForm] = useState({
    title: '',
    opera_type: '',
    audio_file: null,
  })
  const [uploading, setUploading] = useState(false)
  const pageSize = 10

  useEffect(() => {
    if (!isLoggedIn) {
      navigate('/login')
      return
    }
    fetchWorks(1, true)
  }, [isLoggedIn])

  const fetchWorks = async (pageNum = 1, reset = false) => {
    try {
      setLoading(true)
      const res = await userApi.getMyWorks({ page: pageNum, page_size: pageSize })
      const list = res.list || res.data || []
      const total = res.total || res.count || 0

      if (reset) {
        setWorks(list)
      } else {
        setWorks((prev) => [...prev, ...list])
      }

      if (list.length < pageSize || list.length >= total) {
        setHasMore(false)
      }
    } catch (e) {
      console.error('获取作品列表失败', e)
    } finally {
      setLoading(false)
    }
  }

  const handlePlay = (workId) => {
    if (playingId === workId) {
      setPlayingId(null)
    } else {
      setPlayingId(workId)
    }
  }

  const handleDelete = async (workId) => {
    if (!window.confirm('确定要删除这个作品吗？')) {
      return
    }

    try {
      await userApi.deleteWork(workId)
      setWorks((prev) => prev.filter((w) => w.id !== workId))
      if (playingId === workId) {
        setPlayingId(null)
      }
    } catch (e) {
      console.error('删除作品失败', e)
      alert(e.message || '删除失败，请重试')
    }
  }

  const handleUpload = () => {
    setShowUploadModal(true)
  }

  const handleCloseModal = () => {
    setShowUploadModal(false)
    setUploadForm({ title: '', opera_type: '', audio_file: null })
  }

  const handleFormChange = (field, value) => {
    setUploadForm((prev) => ({ ...prev, [field]: value }))
  }

  const handleFileChange = (e) => {
    const file = e.target.files[0]
    if (file) {
      setUploadForm((prev) => ({ ...prev, audio_file: file }))
    }
  }

  const handleSubmitUpload = async () => {
    if (!uploadForm.title.trim()) {
      alert('请输入作品标题')
      return
    }
    if (!uploadForm.audio_file) {
      alert('请选择音频文件')
      return
    }

    try {
      setUploading(true)
      const formData = new FormData()
      formData.append('title', uploadForm.title)
      formData.append('opera_type', uploadForm.opera_type)
      formData.append('file', uploadForm.audio_file)

      await userApi.createWork(formData)
      alert('作品上传成功！')
      handleCloseModal()
      fetchWorks(1, true)
    } catch (e) {
      console.error('上传作品失败', e)
      alert(e.message || '上传失败，请重试')
    } finally {
      setUploading(false)
    }
  }

  const loadMore = () => {
    if (!hasMore || loading) return
    const nextPage = page + 1
    setPage(nextPage)
    fetchWorks(nextPage, false)
  }

  const formatDuration = (seconds) => {
    if (!seconds) return '00:00'
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  const handleScroll = (e) => {
    const { scrollTop, scrollHeight, clientHeight } = e.target
    if (scrollTop + clientHeight >= scrollHeight - 100) {
      loadMore()
    }
  }

  return (
    <div className="my-works-page page" onScroll={handleScroll}>
      <div className="page-header">
        <div className="back-btn" onClick={() => navigate(-1)}>
          ← 返回
        </div>
        <h1 className="page-title">我的作品</h1>
        <button className="btn btn-primary upload-btn" onClick={handleUpload}>
          + 上传作品
        </button>
      </div>

      <div className="works-list">
        {loading && works.length === 0 ? (
          <div className="loading-state">
            <div className="loading-spinner"></div>
            <p>加载中...</p>
          </div>
        ) : works.length === 0 ? (
          <div className="empty-state card">
            <div className="empty-icon">🎵</div>
            <p className="empty-text">暂无作品</p>
            <button className="btn btn-primary" onClick={handleUpload}>
              上传第一个作品
            </button>
          </div>
        ) : (
          <div className="work-cards">
            {works.map((work) => (
              <div key={work.id} className="work-item card">
                <div
                  className={`work-cover ${playingId === work.id ? 'playing' : ''}`}
                  onClick={() => handlePlay(work.id)}
                >
                  <span className="play-icon">
                    {playingId === work.id ? '⏸' : '▶'}
                  </span>
                  {playingId === work.id && (
                    <div className="audio-player">
                      <div className="progress-bar">
                        <div className="progress" />
                      </div>
                      <span className="time-display">00:00 / {formatDuration(work.duration)}</span>
                    </div>
                  )}
                </div>

                <div className="work-info">
                  <div className="work-header">
                    <h3 className="work-title">{work.title}</h3>
                    <button
                      className="delete-btn"
                      onClick={() => handleDelete(work.id)}
                    >
                      🗑️
                    </button>
                  </div>

                  <div className="work-meta">
                    <span className="meta-tag">{work.opera_type || '未知剧种'}</span>
                    <span className="meta-time">⏱ {formatDuration(work.duration)}</span>
                  </div>

                  <div className="work-stats">
                    <span className="stat-item">▶️ {work.play_count || 0} 播放</span>
                    <span className="stat-item">❤️ {work.like_count || 0} 点赞</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {loading && works.length > 0 && (
          <div className="loading-more">
            <div className="loading-spinner small"></div>
            <span>加载更多...</span>
          </div>
        )}

        {!hasMore && works.length > 0 && (
          <div className="end-message">— 没有更多作品了 —</div>
        )}
      </div>

      {showUploadModal && (
        <div className="modal-overlay" onClick={handleCloseModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">上传作品</h3>
              <button className="close-btn" onClick={handleCloseModal}>
                ×
              </button>
            </div>

            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">
                  <span className="required">*</span>
                  作品标题
                </label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="请输入作品标题"
                  value={uploadForm.title}
                  onChange={(e) => handleFormChange('title', e.target.value)}
                  maxLength={50}
                />
              </div>

              <div className="form-group">
                <label className="form-label">剧种</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="如：京剧、越剧、黄梅戏等"
                  value={uploadForm.opera_type}
                  onChange={(e) => handleFormChange('opera_type', e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">
                  <span className="required">*</span>
                  音频文件
                </label>
                <div className="file-upload">
                  <input
                    type="file"
                    id="audio-file"
                    accept="audio/*"
                    onChange={handleFileChange}
                    className="file-input"
                  />
                  <label htmlFor="audio-file" className="file-label">
                    {uploadForm.audio_file ? uploadForm.audio_file.name : '点击选择音频文件'}
                  </label>
                </div>
              </div>
            </div>

            <div className="modal-footer">
              <button className="btn btn-outline" onClick={handleCloseModal}>
                取消
              </button>
              <button
                className={`btn btn-primary ${uploading ? 'btn-disabled' : ''}`}
                onClick={handleSubmitUpload}
                disabled={uploading}
              >
                {uploading ? '上传中...' : '上传'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default MyWorks
