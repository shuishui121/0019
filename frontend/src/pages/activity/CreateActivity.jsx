import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import dayjs from 'dayjs'
import { activityApi, ticketApi } from '../../api/index.js'
import useAuthStore from '../../store/useAuthStore.js'
import './CreateActivity.css'

function CreateActivity() {
  const navigate = useNavigate()
  const { isLoggedIn } = useAuthStore()

  const [formData, setFormData] = useState({
    title: '',
    start_time: '',
    end_time: '',
    location: '',
    theater_id: '',
    max_participants: 10,
    description: '',
    show_id: '',
  })

  const [theaters, setTheaters] = useState([])
  const [shows, setShows] = useState([])
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [errors, setErrors] = useState({})

  useEffect(() => {
    if (!isLoggedIn) {
      navigate('/login')
      return
    }
    fetchTheaters()
  }, [isLoggedIn])

  const fetchTheaters = async () => {
    try {
      setLoading(true)
      const data = await ticketApi.getTheaters()
      setTheaters(data.list || data.data || [])
    } catch (e) {
      console.error('获取剧场列表失败', e)
    } finally {
      setLoading(false)
    }
  }

  const handleTheaterChange = async (theaterId) => {
    setFormData((prev) => ({ ...prev, theater_id: theaterId, show_id: '' }))
    if (theaterId) {
      try {
        const res = await ticketApi.getShows({ theater_id: theaterId, page: 1, page_size: 20 })
        setShows(res.list || res.data || [])
      } catch (e) {
        console.error('获取演出列表失败', e)
      }
    } else {
      setShows([])
    }
  }

  const validateForm = () => {
    const newErrors = {}

    if (!formData.title.trim()) {
      newErrors.title = '请输入活动标题'
    } else if (formData.title.length > 50) {
      newErrors.title = '标题不能超过50个字符'
    }

    if (!formData.start_time) {
      newErrors.start_time = '请选择活动开始时间'
    } else if (dayjs(formData.start_time).isBefore(dayjs())) {
      newErrors.start_time = '活动开始时间不能早于当前时间'
    }

    if (formData.end_time && formData.start_time && dayjs(formData.end_time).isBefore(dayjs(formData.start_time))) {
      newErrors.end_time = '结束时间不能早于开始时间'
    }

    if (!formData.location.trim()) {
      newErrors.location = '请输入集合地点'
    }

    if (formData.max_participants && formData.max_participants < 2) {
      newErrors.max_participants = '最少2人起'
    }

    if (!formData.description.trim()) {
      newErrors.description = '请输入活动介绍'
    } else if (formData.description.length > 500) {
      newErrors.description = '活动介绍不能超过500个字符'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleInputChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
    if (errors[field]) {
      setErrors((prev) => {
        const newErrors = { ...prev }
        delete newErrors[field]
        return newErrors
      })
    }
  }

  const handleSubmit = async () => {
    if (!validateForm()) {
      return
    }

    try {
      setSubmitting(true)
      const submitData = {
        ...formData,
        max_participants: formData.max_participants || null,
      }
      const res = await activityApi.createActivity(submitData)
      alert('活动发布成功！')
      navigate(`/activities/${res.id || res.data?.id}`)
    } catch (e) {
      console.error('发布活动失败', e)
      alert(e.message || '发布失败，请重试')
    } finally {
      setSubmitting(false)
    }
  }

  const getMinDateTime = () => {
    return dayjs().format('YYYY-MM-DDTHH:mm')
  }

  return (
    <div className="create-activity-page page">
      <div className="page-header">
        <div className="back-btn" onClick={() => navigate(-1)}>
          ← 返回
        </div>
        <h1 className="page-title">发起活动</h1>
      </div>

      <div className="form-container card">
        <div className="form-group">
          <label className="form-label">
            <span className="required">*</span>
            活动标题
          </label>
          <input
            type="text"
            className={`form-input ${errors.title ? 'input-error' : ''}`}
            placeholder="请输入活动标题"
            value={formData.title}
            onChange={(e) => handleInputChange('title', e.target.value)}
            maxLength={50}
          />
          {errors.title && <div className="error-text">{errors.title}</div>}
          <div className="char-count">{formData.title.length}/50</div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label className="form-label">
              <span className="required">*</span>
              开始时间
            </label>
            <input
              type="datetime-local"
              className={`form-input ${errors.start_time ? 'input-error' : ''}`}
              value={formData.start_time}
              min={getMinDateTime()}
              onChange={(e) => handleInputChange('start_time', e.target.value)}
            />
            {errors.start_time && <div className="error-text">{errors.start_time}</div>}
          </div>

          <div className="form-group">
            <label className="form-label">结束时间（可选）</label>
            <input
              type="datetime-local"
              className={`form-input ${errors.end_time ? 'input-error' : ''}`}
              value={formData.end_time}
              min={formData.start_time || getMinDateTime()}
              onChange={(e) => handleInputChange('end_time', e.target.value)}
            />
            {errors.end_time && <div className="error-text">{errors.end_time}</div>}
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">
            <span className="required">*</span>
            集合地点
          </label>
          <input
            type="text"
            className={`form-input ${errors.location ? 'input-error' : ''}`}
            placeholder="请输入集合地点，如：大剧院门口"
            value={formData.location}
            onChange={(e) => handleInputChange('location', e.target.value)}
          />
          {errors.location && <div className="error-text">{errors.location}</div>}
        </div>

        <div className="form-group">
          <label className="form-label">选择剧场（可选）</label>
          <select
            className="form-input"
            value={formData.theater_id}
            onChange={(e) => handleTheaterChange(e.target.value)}
          >
            <option value="">请选择剧场</option>
            {theaters.map((theater) => (
              <option key={theater.id} value={theater.id}>
                {theater.name}
              </option>
            ))}
          </select>
        </div>

        {shows.length > 0 && (
          <div className="form-group">
            <label className="form-label">关联演出（可选）</label>
            <select
              className="form-input"
              value={formData.show_id}
              onChange={(e) => handleInputChange('show_id', e.target.value)}
            >
              <option value="">请选择演出</option>
              {shows.map((show) => (
                <option key={show.id} value={show.id}>
                  {show.title} - {dayjs(show.start_time).format('MM.DD HH:mm')}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="form-group">
          <label className="form-label">最大人数</label>
          <input
            type="number"
            className="form-input"
            placeholder="不填则不限制人数"
            value={formData.max_participants || ''}
            min={2}
            max={100}
            onChange={(e) => handleInputChange('max_participants', parseInt(e.target.value) || '')}
          />
          {errors.max_participants && <div className="error-text">{errors.max_participants}</div>}
        </div>

        <div className="form-group">
          <label className="form-label">
            <span className="required">*</span>
            活动介绍
          </label>
          <textarea
            className={`form-textarea ${errors.description ? 'input-error' : ''}`}
            placeholder="请描述一下活动内容、注意事项等..."
            value={formData.description}
            onChange={(e) => handleInputChange('description', e.target.value)}
            rows={6}
            maxLength={500}
          />
          {errors.description && <div className="error-text">{errors.description}</div>}
          <div className="char-count">{formData.description.length}/500</div>
        </div>
      </div>

      <div className="submit-bar">
        <button
          className={`btn btn-primary btn-submit ${submitting ? 'btn-disabled' : ''}`}
          onClick={handleSubmit}
          disabled={submitting}
        >
          {submitting ? '发布中...' : '发布活动'}
        </button>
      </div>
    </div>
  )
}

export default CreateActivity
