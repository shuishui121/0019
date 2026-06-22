import { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import useAuthStore from '../../store/useAuthStore.js'
import { authApi } from '../../api/index.js'
import './Auth.css'

function Login() {
  const navigate = useNavigate()
  const location = useLocation()
  const { login } = useAuthStore()

  const [formData, setFormData] = useState({
    username: '',
    password: '',
  })
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)

  const from = location.state?.from?.pathname || '/'

  const validate = () => {
    const newErrors = {}

    if (!formData.username.trim()) {
      newErrors.username = '请输入用户名'
    } else if (formData.username.length < 3) {
      newErrors.username = '用户名至少3个字符'
    }

    if (!formData.password) {
      newErrors.password = '请输入密码'
    } else if (formData.password.length < 6) {
      newErrors.password = '密码至少6个字符'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!validate()) return

    try {
      setLoading(true)
      const data = await authApi.login(formData)
      login(data.token, data.user)
      navigate(from, { replace: true })
    } catch (e) {
      setErrors({ password: e.message || '登录失败，请重试' })
    } finally {
      setLoading(false)
    }
  }

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }))
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-bg">
        <div className="bg-pattern" />
      </div>
      <div className="auth-container">
        <div className="auth-card">
          <Link to="/" className="auth-logo">
            <span className="logo-icon">戏</span>
            <span className="logo-text">戏迷社区</span>
          </Link>

          <h2 className="auth-title">欢迎回来</h2>
          <p className="auth-subtitle">登录您的戏迷账号</p>

          <form className="auth-form" onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">用户名</label>
              <input
                type="text"
                name="username"
                className={`form-input ${errors.username ? 'error' : ''}`}
                placeholder="请输入用户名"
                value={formData.username}
                onChange={handleChange}
                autoComplete="username"
              />
              {errors.username && <span className="form-error">{errors.username}</span>}
            </div>

            <div className="form-group">
              <label className="form-label">密码</label>
              <input
                type="password"
                name="password"
                className={`form-input ${errors.password ? 'error' : ''}`}
                placeholder="请输入密码"
                value={formData.password}
                onChange={handleChange}
                autoComplete="current-password"
              />
              {errors.password && <span className="form-error">{errors.password}</span>}
            </div>

            <button
              type="submit"
              className={`btn btn-primary btn-block ${loading ? 'btn-disabled' : ''}`}
              disabled={loading}
            >
              {loading ? '登录中...' : '登录'}
            </button>
          </form>

          <div className="auth-footer">
            <span>还没有账号？</span>
            <Link to="/register" className="auth-link">
              立即注册
            </Link>
          </div>
        </div>

        <p className="auth-copyright">© 2024 戏迷社区 - 江南戏迷的精神家园</p>
      </div>
    </div>
  )
}

export default Login
