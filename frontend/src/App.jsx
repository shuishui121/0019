import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import Home from './pages/Home.jsx'
import ShowList from './pages/ticket/ShowList.jsx'
import ShowDetail from './pages/ticket/ShowDetail.jsx'
import SeatSelect from './pages/ticket/SeatSelect.jsx'
import OrderConfirm from './pages/ticket/OrderConfirm.jsx'
import OrderDetail from './pages/ticket/OrderDetail.jsx'
import MyTickets from './pages/ticket/MyTickets.jsx'
import PostList from './pages/community/PostList.jsx'
import PostDetail from './pages/community/PostDetail.jsx'
import CreatePost from './pages/community/CreatePost.jsx'
import ActivityList from './pages/activity/ActivityList.jsx'
import ActivityDetail from './pages/activity/ActivityDetail.jsx'
import CreateActivity from './pages/activity/CreateActivity.jsx'
import Profile from './pages/user/Profile.jsx'
import UserCenter from './pages/user/UserCenter.jsx'
import Login from './pages/auth/Login.jsx'
import Register from './pages/auth/Register.jsx'
import Messages from './pages/user/Messages.jsx'
import MyWorks from './pages/user/MyWorks.jsx'
import WatchedShows from './pages/user/WatchedShows.jsx'
import MyNFTs from './pages/nft/MyNFTs.jsx'
import NFTDetail from './pages/nft/NFTDetail.jsx'
import NFTLeaderboard from './pages/nft/NFTLeaderboard.jsx'
import Wallet from './pages/wallet/Wallet.jsx'
import ExchangeCenter from './pages/nft/ExchangeCenter.jsx'

function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="shows" element={<ShowList />} />
        <Route path="shows/:id" element={<ShowDetail />} />
        <Route path="shows/:id/seats" element={<SeatSelect />} />
        <Route path="order/confirm" element={<OrderConfirm />} />
        <Route path="orders/:id" element={<OrderDetail />} />
        <Route path="my/tickets" element={<MyTickets />} />
        <Route path="posts" element={<PostList />} />
        <Route path="posts/:id" element={<PostDetail />} />
        <Route path="post/create" element={<CreatePost />} />
        <Route path="activities" element={<ActivityList />} />
        <Route path="activities/:id" element={<ActivityDetail />} />
        <Route path="activity/create" element={<CreateActivity />} />
        <Route path="user/center" element={<UserCenter />} />
        <Route path="users/:id" element={<Profile />} />
        <Route path="user/messages" element={<Messages />} />
        <Route path="user/works" element={<MyWorks />} />
        <Route path="user/watched" element={<WatchedShows />} />
        <Route path="user/nfts" element={<MyNFTs />} />
        <Route path="nfts/:id" element={<NFTDetail />} />
        <Route path="nfts/leaderboard" element={<NFTLeaderboard />} />
        <Route path="wallet" element={<Wallet />} />
        <Route path="exchange" element={<ExchangeCenter />} />
      </Route>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
    </Routes>
  )
}

export default App
