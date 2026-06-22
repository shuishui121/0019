import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import useAuthStore from '../store/useAuthStore.js'
import RewardModal from './RewardModal.jsx'
import './RewardButton.css'

function RewardButton({ postId, targetType, onSuccess }) {
  const navigate = useNavigate()
  const { isLoggedIn } = useAuthStore()
  const [modalVisible, setModalVisible] = useState(false)

  const handleClick = () => {
    if (!isLoggedIn) {
      navigate('/login')
      return
    }
    setModalVisible(true)
  }

  const handleClose = () => {
    setModalVisible(false)
  }

  const handleSuccess = () => {
    setModalVisible(false)
    if (onSuccess) {
      onSuccess()
    }
  }

  return (
    <>
      <button className="reward-btn btn btn-outline" onClick={handleClick}>
        <span className="reward-icon">🎁</span>
        <span className="reward-text">打赏</span>
      </button>
      <RewardModal
        visible={modalVisible}
        onClose={handleClose}
        postId={postId}
        targetType={targetType}
        onSuccess={handleSuccess}
      />
    </>
  )
}

export default RewardButton
