import request from './request'

export const authApi = {
  login: (data) => request.post('/auth/login', data),
  register: (data) => request.post('/auth/register', data),
  getProfile: () => request.get('/auth/profile'),
  updateProfile: (data) => request.put('/auth/profile', data),
  logout: () => request.post('/auth/logout'),
}

export const ticketApi = {
  getTheaters: () => request.get('/theaters'),
  getTheaterDetail: (id) => request.get(`/theaters/${id}`),
  getShows: (params) => request.get('/shows', { params }),
  getShowDetail: (id) => request.get(`/shows/${id}`),
  getSeats: (showId) => request.get(`/shows/${showId}/seats`),
  createOrder: (data) => request.post('/orders', data),
  getOrders: (params) => request.get('/orders', { params }),
  getOrderDetail: (id) => request.get(`/orders/${id}`),
  payOrder: (id) => request.post(`/orders/${id}/pay`),
}

export const postApi = {
  getPostList: (params) => request.get('/posts', { params }),
  getPostDetail: (id) => request.get(`/posts/${id}`),
  createPost: (data) => request.post('/posts', data),
  updatePost: (id, data) => request.put(`/posts/${id}`, data),
  deletePost: (id) => request.delete(`/posts/${id}`),
  getComments: (postId, params) => request.get(`/posts/${postId}/comments`, { params }),
  createComment: (postId, data) => request.post(`/posts/${postId}/comments`, data),
  deleteComment: (id) => request.delete(`/comments/${id}`),
  likePost: (id) => request.post(`/posts/${id}/like`),
  getTags: () => request.get('/tags'),
}

export const userApi = {
  followUser: (id) => request.post(`/users/${id}/follow`),
  unfollowUser: (id) => request.post(`/users/${id}/unfollow`),
  getFollowers: (id, params) => request.get(`/users/${id}/followers`, { params }),
  getFollowing: (id, params) => request.get(`/users/${id}/following`, { params }),
  getUserProfile: (id) => request.get(`/users/${id}`),
  getUserPosts: (id, params) => request.get(`/users/${id}/posts`, { params }),
  getMessages: (params) => request.get('/messages', { params }),
  getUnreadCount: () => request.get('/messages/unread-count'),
  markAsRead: (id) => request.post(`/messages/${id}/read`),
  getMyWorks: (params) => request.get('/user/works', { params }),
  createWork: (data) => request.post('/user/works', data),
  deleteWork: (id) => request.delete(`/user/works/${id}`),
  getWatchedShows: (params) => request.get('/user/watched', { params }),
  addWatchedShow: (data) => request.post('/user/watched', data),
  removeWatchedShow: (id) => request.delete(`/user/watched/${id}`),
  getMyFollowing: (params) => request.get('/user/following', { params }),
  getMyFollowers: (params) => request.get('/user/followers', { params }),
  getMyOrders: (params) => request.get('/user/orders', { params }),
  uploadFile: (file, type = 'image') => {
    const formData = new FormData()
    formData.append('file', file)
    return request.post('/upload', formData, {
      params: { type },
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },
}

export const activityApi = {
  getActivityList: (params) => request.get('/activities', { params }),
  getActivityDetail: (id) => request.get(`/activities/${id}`),
  createActivity: (data) => request.post('/activities', data),
  updateActivity: (id, data) => request.put(`/activities/${id}`, data),
  deleteActivity: (id) => request.delete(`/activities/${id}`),
  joinActivity: (id, data) => request.post(`/activities/${id}/join`, data),
  quitActivity: (id) => request.post(`/activities/${id}/quit`),
  getParticipants: (id) => request.get(`/activities/${id}/participants`),
}

export const statsApi = {
  getDailyStats: (params) => request.get('/stats/daily', { params }),
  getSummaryStats: () => request.get('/stats/summary'),
}
