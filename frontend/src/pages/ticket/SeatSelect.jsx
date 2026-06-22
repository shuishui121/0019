import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import dayjs from 'dayjs'
import { ticketApi } from '../../api/index.js'
import './SeatSelect.css'

const MAX_SELECTED_SEATS = 6

const SEAT_STATUS = {
  AVAILABLE: 'available',
  SOLD: 'sold',
  SELECTED: 'selected',
}

function SeatSelect() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [show, setShow] = useState(null)
  const [seats, setSeats] = useState([])
  const [selectedSeats, setSelectedSeats] = useState([])
  const [loading, setLoading] = useState(true)
  const [rows, setRows] = useState(0)
  const [cols, setCols] = useState(0)

  useEffect(() => {
    fetchSeatData()
  }, [id])

  const fetchSeatData = async () => {
    try {
      setLoading(true)
      const [showRes, seatsRes] = await Promise.all([
        ticketApi.getShowDetail(id),
        ticketApi.getSeats(id),
      ])

      setShow(showRes.show || showRes)

      const seatData = seatsRes.seats || seatsRes.data || seatsRes || []
      setSeats(seatData)

      if (seatData.length > 0) {
        const maxRow = Math.max(...seatData.map((s) => s.row))
        const maxCol = Math.max(...seatData.map((s) => s.column))
        setRows(maxRow)
        setCols(maxCol)
      }
    } catch (e) {
      console.error('获取座位信息失败', e)
    } finally {
      setLoading(false)
    }
  }

  const getSeatStatus = (row, col) => {
    const seat = seats.find((s) => s.row === row && s.column === col)
    if (!seat) return null
    if (selectedSeats.find((s) => s.row === row && s.column === col)) {
      return SEAT_STATUS.SELECTED
    }
    if (seat.status === 'sold' || seat.is_sold) {
      return SEAT_STATUS.SOLD
    }
    return SEAT_STATUS.AVAILABLE
  }

  const getSeatPrice = (row, col) => {
    const seat = seats.find((s) => s.row === row && s.column === col)
    return seat?.price || show?.min_price || 80
  }

  const handleSeatClick = (row, col) => {
    const status = getSeatStatus(row, col)
    if (status === SEAT_STATUS.SOLD || status === null) return

    const seatInfo = seats.find((s) => s.row === row && s.column === col)

    if (status === SEAT_STATUS.SELECTED) {
      setSelectedSeats((prev) =>
        prev.filter((s) => !(s.row === row && s.column === col))
      )
    } else {
      if (selectedSeats.length >= MAX_SELECTED_SEATS) {
        alert(`最多只能选择 ${MAX_SELECTED_SEATS} 个座位`)
        return
      }
      setSelectedSeats((prev) => [
        ...prev,
        {
          row,
          column: col,
          seat_number: seatInfo?.seat_number || `${row}排${col}号`,
          price: seatInfo?.price || show?.min_price || 80,
          id: seatInfo?.id,
        },
      ])
    }
  }

  const getTotalPrice = () => {
    return selectedSeats.reduce((sum, seat) => sum + seat.price, 0)
  }

  const handleConfirm = () => {
    if (selectedSeats.length === 0) {
      alert('请先选择座位')
      return
    }

    const orderData = {
      show_id: id,
      show_title: show.title,
      show_time: show.start_time,
      theater_name: show.theater_name,
      cover_image: show.cover_image,
      seats: selectedSeats,
      total_price: getTotalPrice(),
    }

    sessionStorage.setItem('pendingOrder', JSON.stringify(orderData))
    navigate('/order/confirm')
  }

  const renderSeatGrid = () => {
    const grid = []
    for (let r = 1; r <= rows; r++) {
      const rowSeats = []
      for (let c = 1; c <= cols; c++) {
        const status = getSeatStatus(r, c)
        const isEmpty = status === null

        rowSeats.push(
          <div
            key={`${r}-${c}`}
            className={`seat ${isEmpty ? 'empty' : status}`}
            onClick={() => !isEmpty && handleSeatClick(r, c)}
            title={isEmpty ? '' : `${r}排${c}号`}
          >
            {!isEmpty && c}
          </div>
        )
      }
      grid.push(
        <div key={r} className="seat-row">
          <div className="row-label">{r}排</div>
          <div className="seats-container">{rowSeats}</div>
        </div>
      )
    }
    return grid
  }

  if (loading) {
    return (
      <div className="seat-select-page page">
        <div className="loading-state">加载中...</div>
      </div>
    )
  }

  return (
    <div className="seat-select-page page">
      <div className="show-brief card">
        <div className="brief-info">
          <h3 className="show-title">{show?.title}</h3>
          <p className="show-time">
            {dayjs(show?.start_time).format('YYYY-MM-DD HH:mm')}
          </p>
          <p className="show-theater">{show?.theater_name}</p>
        </div>
      </div>

      <div className="seat-map-section card">
        <div className="stage">
          <div className="stage-text">舞 台</div>
        </div>

        <div className="seat-legend">
          <div className="legend-item">
            <span className="legend-seat available" />
            <span className="legend-text">可选</span>
          </div>
          <div className="legend-item">
            <span className="legend-seat selected" />
            <span className="legend-text">已选</span>
          </div>
          <div className="legend-item">
            <span className="legend-seat sold" />
            <span className="legend-text">已售</span>
          </div>
        </div>

        <div className="seat-grid-wrapper">
          <div className="seat-grid">{renderSeatGrid()}</div>
        </div>
      </div>

      <div className="selected-info card">
        <div className="selected-header">
          <span className="selected-label">已选座位</span>
          <span className="selected-count">{selectedSeats.length} 张</span>
        </div>
        <div className="selected-seats">
          {selectedSeats.length > 0 ? (
            <div className="selected-seats-list">
              {selectedSeats.map((seat, index) => (
                <span key={index} className="selected-seat-tag">
                  {seat.seat_number || `${seat.row}排${seat.column}号`}
                  <span className="seat-price">¥{seat.price}</span>
                </span>
              ))}
            </div>
          ) : (
            <p className="no-selection">请在座位图中选择座位</p>
          )}
        </div>
        <div className="total-row">
          <span className="total-label">总价</span>
          <div className="total-price">
            <span className="price-symbol">¥</span>
            <span className="price-value">{getTotalPrice()}</span>
          </div>
        </div>
      </div>

      <div className="bottom-action-bar">
        <div className="bar-content">
          <div className="bar-price">
            <span className="price-label">合计：</span>
            <span className="price-symbol">¥</span>
            <span className="price-value">{getTotalPrice()}</span>
          </div>
          <button
            className={`btn btn-primary confirm-btn ${selectedSeats.length === 0 ? 'btn-disabled' : ''}`}
            onClick={handleConfirm}
            disabled={selectedSeats.length === 0}
          >
            确认选座
          </button>
        </div>
      </div>
    </div>
  )
}

export default SeatSelect
