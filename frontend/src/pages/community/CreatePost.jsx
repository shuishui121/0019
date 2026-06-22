import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { postApi, userApi } from '../../api/index.js'
import useAuthStore from '../../store/useAuthStore.js'
import './CreatePost.css'

const operaTypes = ['京剧', '越剧', '黄梅戏', '评剧', '豫剧']

const postTypes = [
  { key: 'normal', label: '普通帖子', icon: '📝' },
  { key: 'singing', label: '唱段', icon: '🎤' },
  { key: 'review', label: '观后感', icon: '🎭' },
]

function CreatePost() {
  const navigate = useNavigate()
  const { isLoggedIn } = useAuthStore()
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [operaType, setOperaType] = useState('')
  const [postType, setPostType] = useState('normal')
  const [images, setImages] = useState([])
  const [audioFile, setAudioFile] = useState(null)
  const [audioUrl, setAudioUrl] = useState('')
  const [audioName, setAudioName] = useState('')
  const [audioDuration, setAudioDuration] = useState('')
  const [uploadingImage, setUploadingImage] = useState(false)
  const [uploadingAudio, setUploadingAudio] = useState(false)
  const [audioUploadProgress, setAudioUploadProgress] = useState(0)
  const [imageUploadProgress, setImageUploadProgress] = useState(0)
  const [submitting, setSubmitting] = useState(false)
  const [isRecording, setIsRecording] = useState(false)
  const [recordingTime, setRecordingTime] = useState(0)
  const mediaRecorderRef = useRef(null)
  const audioChunksRef = useRef([])
  const recordingTimerRef = useRef(null)
  const audioInputRef = useRef(null)
  const imageInputRef = useRef(null)
  const audioTempUrlRef = useRef('')

  useEffect(() => {
    if (!isLoggedIn) {
      navigate('/login')
    }
  }, [isLoggedIn, navigate])

  useEffect(() => {
    return () => {
      if (audioTempUrlRef.current) {
        URL.revokeObjectURL(audioTempUrlRef.current)
      }
      if (recordingTimerRef.current) {
        clearInterval(recordingTimerRef.current)
      }
    }
  }, [])

  const handleImageSelect = async (e) => {
    const files = Array.from(e.target.files || [])
    if (files.length === 0) return

    if (images.length + files.length > 9) {
      alert('最多只能上传9张图片')
      return
    }

    setUploadingImage(true)
    setImageUploadProgress(0)

    try {
      const uploadedUrls = []
      for (let i = 0; i < files.length; i++) {
        const file = files[i]
        const res = await userApi.uploadFile(file, 'image')
        uploadedUrls.push(res.url || res.data?.url)
        setImageUploadProgress(Math.round(((i + 1) / files.length) * 100))
      }
      setImages((prev) => [...prev, ...uploadedUrls])
    } catch (e) {
      console.error('图片上传失败', e)
      alert('图片上传失败，请重试')
    } finally {
      setUploadingImage(false)
      setImageUploadProgress(0)
    }
  }

  const handleRemoveImage = (index) => {
    setImages((prev) => prev.filter((_, i) => i !== index))
  }

  const handleAudioSelect = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (file.size > 50 * 1024 * 1024) {
      alert('音频文件不能超过50MB')
      return
    }

    setAudioFile(file)
    setAudioName(file.name)

    const tempUrl = URL.createObjectURL(file)
    if (audioTempUrlRef.current) {
      URL.revokeObjectURL(audioTempUrlRef.current)
    }
    audioTempUrlRef.current = tempUrl
    setAudioUrl(tempUrl)

    const audio = new Audio(tempUrl)
    audio.addEventListener('loadedmetadata', () => {
      const duration = formatDuration(audio.duration)
      setAudioDuration(duration)
    })
  }

  const formatDuration = (seconds) => {
    const mins = Math.floor(seconds / 60)
    const secs = Math.floor(seconds % 60)
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const mediaRecorder = new MediaRecorder(stream)
      mediaRecorderRef.current = mediaRecorder
      audioChunksRef.current = []

      mediaRecorder.ondataavailable = (e) => {
        audioChunksRef.current.push(e.data)
      }

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' })
        const file = new File([audioBlob], `录音_${Date.now()}.webm`, { type: 'audio/webm' })
        setAudioFile(file)
        setAudioName(`录音_${formatDuration(recordingTime)}`)

        const tempUrl = URL.createObjectURL(audioBlob)
        if (audioTempUrlRef.current) {
          URL.revokeObjectURL(audioTempUrlRef.current)
        }
        audioTempUrlRef.current = tempUrl
        setAudioUrl(tempUrl)
        setAudioDuration(formatDuration(recordingTime))

        stream.getTracks().forEach((track) => track.stop())
      }

      mediaRecorder.start()
      setIsRecording(true)
      setRecordingTime(0)

      recordingTimerRef.current = setInterval(() => {
        setRecordingTime((prev) => {
          if (prev >= 300) {
            stopRecording()
            return prev
          }
          return prev + 1
        })
      }, 1000)
    } catch (e) {
      console.error('录音失败', e)
      alert('无法访问麦克风，请检查权限设置')
    }
  }

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop()
      setIsRecording(false)

      if (recordingTimerRef.current) {
        clearInterval(recordingTimerRef.current)
        recordingTimerRef.current = null
      }
    }
  }

  const handleRemoveAudio = () => {
    if (audioTempUrlRef.current) {
      URL.revokeObjectURL(audioTempUrlRef.current)
      audioTempUrlRef.current = ''
    }
    setAudioFile(null)
    setAudioUrl('')
    setAudioName('')
    setAudioDuration('')
  }

  const uploadAudio = async () => {
    if (!audioFile) return null

    setUploadingAudio(true)
    setAudioUploadProgress(0)

    try {
      const res = await userApi.uploadFile(audioFile, 'audio')
      setAudioUploadProgress(100)
      return res.url || res.data?.url
    } catch (e) {
      console.error('音频上传失败', e)
      throw e
    } finally {
      setUploadingAudio(false)
    }
  }

  const handleSubmit = async () => {
    if (!title.trim()) {
      alert('请输入帖子标题')
      return
    }
    if (!content.trim()) {
      alert('请输入帖子内容')
      return
    }

    try {
      setSubmitting(true)

      let uploadedAudioUrl = ''
      if (audioFile) {
        try {
          uploadedAudioUrl = await uploadAudio()
        } catch (e) {
          alert('音频上传失败，请重试')
          return
        }
      }

      const postData = {
        title: title.trim(),
        content: content.trim(),
        post_type: postType,
        images: images,
        ...(operaType && { opera_type: operaType }),
        ...(uploadedAudioUrl && {
          audio_url: uploadedAudioUrl,
          audio_name: audioName,
          audio_duration: audioDuration,
        }),
      }

      const res = await postApi.createPost(postData)
      alert('发布成功')
      navigate(`/posts/${res.id || res.data?.id}`)
    } catch (e) {
      console.error('发布失败', e)
      alert(e.message || '发布失败，请重试')
    } finally {
      setSubmitting(false)
    }
  }

  if (!isLoggedIn) {
    return null
  }

  return (
    <div className="create-post-page">
      <div className="create-header">
        <button className="back-btn" onClick={() => navigate(-1)}>
          ← 取消
        </button>
        <h1 className="create-title">发布帖子</h1>
        <button
          className={`submit-btn ${title.trim() && content.trim() ? 'active' : ''}`}
          onClick={handleSubmit}
          disabled={submitting || !title.trim() || !content.trim()}
        >
          {submitting ? '发布中...' : '发布'}
        </button>
      </div>

      <div className="create-content">
        <div className="form-section">
          <input
            type="text"
            className="title-input"
            placeholder="请输入标题"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={50}
          />
          <div className="title-count">{title.length}/50</div>
        </div>

        <div className="form-section">
          <textarea
            className="content-input"
            placeholder="分享你的戏迷故事、唱段、观后感..."
            value={content}
            onChange={(e) => setContent(e.target.value)}
            maxLength={2000}
            rows={8}
          />
          <div className="content-count">{content.length}/2000</div>
        </div>

        <div className="form-section">
          <div className="section-label">帖子类型</div>
          <div className="type-selector">
            {postTypes.map((type) => (
              <button
                key={type.key}
                className={`type-item ${postType === type.key ? 'active' : ''}`}
                onClick={() => setPostType(type.key)}
              >
                <span className="type-icon">{type.icon}</span>
                <span className="type-label">{type.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="form-section">
          <div className="section-label">
            剧种标签
            <span className="optional">（选填）</span>
          </div>
          <div className="opera-tags">
            {operaTypes.map((opera) => (
              <button
                key={opera}
                className={`opera-tag ${operaType === opera ? 'active' : ''}`}
                onClick={() => setOperaType(operaType === opera ? '' : opera)}
              >
                {opera}
              </button>
            ))}
          </div>
        </div>

        <div className="form-section">
          <div className="section-label">
            图片上传
            <span className="optional">（最多9张）</span>
          </div>
          <div className="image-uploader">
            {images.map((img, idx) => (
              <div key={idx} className="image-item">
                <img src={img} alt="" />
                <button
                  className="remove-image-btn"
                  onClick={() => handleRemoveImage(idx)}
                >
                  ✕
                </button>
              </div>
            ))}
            {images.length < 9 && (
              <div className="upload-image-btn" onClick={() => imageInputRef.current?.click()}>
                {uploadingImage ? (
                  <div className="uploading-indicator">
                    <div className="spinner" />
                    <span>{imageUploadProgress}%</span>
                  </div>
                ) : (
                  <>
                    <span className="upload-plus">+</span>
                    <span className="upload-text">图片</span>
                  </>
                )}
              </div>
            )}
            <input
              ref={imageInputRef}
              type="file"
              accept="image/*"
              multiple
              style={{ display: 'none' }}
              onChange={handleImageSelect}
            />
          </div>
        </div>

        <div className="form-section">
          <div className="section-label">
            音频上传
            <span className="optional">（选填，支持录音或选择文件）</span>
          </div>

          {!audioFile ? (
            <div className="audio-uploader">
              <button
                className={`record-btn ${isRecording ? 'recording' : ''}`}
                onClick={isRecording ? stopRecording : startRecording}
              >
                <span className="record-icon">{isRecording ? '⏹' : '🎙️'}</span>
                <span className="record-text">
                  {isRecording ? `录音中 ${formatDuration(recordingTime)}` : '开始录音'}
                </span>
                {isRecording && <span className="recording-dot" />}
              </button>

              <button
                className="select-audio-btn"
                onClick={() => audioInputRef.current?.click()}
              >
                <span className="select-icon">📁</span>
                <span className="select-text">选择音频文件</span>
              </button>

              <input
                ref={audioInputRef}
                type="file"
                accept="audio/*"
                style={{ display: 'none' }}
                onChange={handleAudioSelect}
              />
            </div>
          ) : (
            <div className="audio-preview">
              <div className="audio-preview-info">
                <span className="audio-preview-icon">🎵</span>
                <div className="audio-preview-detail">
                  <span className="audio-preview-name">{audioName}</span>
                  <span className="audio-preview-duration">{audioDuration}</span>
                </div>
                <button className="remove-audio-btn" onClick={handleRemoveAudio}>
                  ✕
                </button>
              </div>
              {audioUrl && (
                <audio controls src={audioUrl} className="audio-preview-player" />
              )}
              {uploadingAudio && (
                <div className="audio-upload-progress">
                  <div
                    className="progress-fill"
                    style={{ width: `${audioUploadProgress}%` }}
                  />
                  <span className="progress-text">上传中 {audioUploadProgress}%</span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default CreatePost
