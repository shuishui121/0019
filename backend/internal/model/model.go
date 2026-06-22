package model

import (
	"time"
)

type User struct {
	ID           uint      `gorm:"primaryKey" json:"id"`
	Username     string    `gorm:"size:50;uniqueIndex;not null" json:"username"`
	Password     string    `gorm:"size:255;not null" json:"-"`
	Nickname     string    `gorm:"size:50" json:"nickname"`
	Avatar       string    `gorm:"size:255" json:"avatar"`
	Phone        string    `gorm:"size:20" json:"phone"`
	Email        string    `gorm:"size:100" json:"email"`
	Bio          string    `gorm:"size:500" json:"bio"`
	Status       int       `gorm:"default:1" json:"status"`
	CreatedAt    time.Time `json:"created_at"`
	UpdatedAt    time.Time `json:"updated_at"`
}

type Theater struct {
	ID          uint      `gorm:"primaryKey" json:"id"`
	Name        string    `gorm:"size:100;not null" json:"name"`
	Address     string    `gorm:"size:255" json:"address"`
	Description string    `gorm:"type:text" json:"description"`
	SeatRows    int       `gorm:"not null;default:10" json:"seat_rows"`
	SeatCols    int       `gorm:"not null;default:15" json:"seat_cols"`
	Image       string    `gorm:"size:255" json:"image"`
	CreatedAt   time.Time `json:"created_at"`
	UpdatedAt   time.Time `json:"updated_at"`
}

type Show struct {
	ID            uint      `gorm:"primaryKey" json:"id"`
	Title         string    `gorm:"size:200;not null" json:"title"`
	OperaType     string    `gorm:"size:50;index" json:"opera_type"`
	TheaterID     uint      `gorm:"not null;index" json:"theater_id"`
	Theater       Theater   `gorm:"foreignKey:TheaterID" json:"theater,omitempty"`
	StartTime     time.Time `gorm:"not null;index" json:"start_time"`
	Duration      int       `gorm:"not null;default:120" json:"duration"`
	Description   string    `gorm:"type:text" json:"description"`
	Poster        string    `gorm:"size:255" json:"poster"`
	Price         float64   `gorm:"not null;default:0" json:"price"`
	TotalSeats    int       `gorm:"not null;default:150" json:"total_seats"`
	AvailableSeats int     `gorm:"not null;default:150" json:"available_seats"`
	Status        int       `gorm:"default:1;index" json:"status"`
	CreatedAt     time.Time `json:"created_at"`
	UpdatedAt     time.Time `json:"updated_at"`
}

type Seat struct {
	ID         uint   `gorm:"primaryKey" json:"id"`
	ShowID     uint   `gorm:"not null;index:idx_show_seat" json:"show_id"`
	Row        int    `gorm:"not null;index:idx_show_seat" json:"row"`
	Col        int    `gorm:"not null;index:idx_show_seat" json:"col"`
	SeatNo     string `gorm:"size:20" json:"seat_no"`
	Status     int    `gorm:"default:0;index" json:"status"`
	Price      float64 `gorm:"not null;default:0" json:"price"`
}

type Order struct {
	ID            uint      `gorm:"primaryKey" json:"id"`
	OrderNo       string    `gorm:"size:32;uniqueIndex;not null" json:"order_no"`
	UserID        uint      `gorm:"not null;index" json:"user_id"`
	ShowID        uint      `gorm:"not null;index" json:"show_id"`
	Show          Show      `gorm:"foreignKey:ShowID" json:"show,omitempty"`
	SeatIDs       string    `gorm:"size:500" json:"seat_ids"`
	SeatInfo      string    `gorm:"size:500" json:"seat_info"`
	TotalPrice    float64   `gorm:"not null;default:0" json:"total_price"`
	Status        int       `gorm:"default:0;index" json:"status"`
	PaymentTime   *time.Time `json:"payment_time"`
	QrCode        string    `gorm:"size:255" json:"qr_code"`
	CreatedAt     time.Time `json:"created_at"`
	UpdatedAt     time.Time `json:"updated_at"`
}

type Post struct {
	ID            uint      `gorm:"primaryKey" json:"id"`
	UserID        uint      `gorm:"not null;index" json:"user_id"`
	User          User      `gorm:"foreignKey:UserID" json:"user,omitempty"`
	Title         string    `gorm:"size:200;not null" json:"title"`
	Content       string    `gorm:"type:text;not null" json:"content"`
	OperaType     string    `gorm:"size:50;index" json:"opera_type"`
	PostType      int       `gorm:"default:0;index" json:"post_type"`
	AudioURL      string    `gorm:"size:255" json:"audio_url"`
	AudioDuration int       `gorm:"default:0" json:"audio_duration"`
	Images        string    `gorm:"size:1000" json:"images"`
	ViewCount     int       `gorm:"default:0;index" json:"view_count"`
	LikeCount     int       `gorm:"default:0" json:"like_count"`
	CommentCount  int       `gorm:"default:0" json:"comment_count"`
	RewardCount   int       `gorm:"default:0" json:"reward_count"`
	RewardAmount  float64   `gorm:"default:0" json:"reward_amount"`
	NFTContract   string    `gorm:"size:100;index" json:"nft_contract"`
	Status        int       `gorm:"default:1;index" json:"status"`
	CreatedAt     time.Time `gorm:"index" json:"created_at"`
	UpdatedAt     time.Time `json:"updated_at"`
}

type Comment struct {
	ID        uint      `gorm:"primaryKey" json:"id"`
	PostID    uint      `gorm:"not null;index" json:"post_id"`
	UserID    uint      `gorm:"not null;index" json:"user_id"`
	User      User      `gorm:"foreignKey:UserID" json:"user,omitempty"`
	Content   string    `gorm:"type:text;not null" json:"content"`
	ParentID  uint      `gorm:"default:0;index" json:"parent_id"`
	Status    int       `gorm:"default:1" json:"status"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}

type Tag struct {
	ID        uint      `gorm:"primaryKey" json:"id"`
	Name      string    `gorm:"size:50;uniqueIndex;not null" json:"name"`
	Type      string    `gorm:"size:20;index" json:"type"`
	Count     int       `gorm:"default:0" json:"count"`
	CreatedAt time.Time `json:"created_at"`
}

type PostTag struct {
	PostID uint `gorm:"primaryKey" json:"post_id"`
	TagID  uint `gorm:"primaryKey" json:"tag_id"`
}

type Follow struct {
	ID          uint      `gorm:"primaryKey" json:"id"`
	FollowerID  uint      `gorm:"not null;index:idx_follow" json:"follower_id"`
	FollowingID uint      `gorm:"not null;index:idx_follow" json:"following_id"`
	CreatedAt   time.Time `json:"created_at"`
}

type Message struct {
	ID          uint      `gorm:"primaryKey" json:"id"`
	UserID      uint      `gorm:"not null;index" json:"user_id"`
	Type        int       `gorm:"default:0;index" json:"type"`
	Title       string    `gorm:"size:200" json:"title"`
	Content     string    `gorm:"type:text" json:"content"`
	RelatedID   uint      `gorm:"default:0" json:"related_id"`
	IsRead      bool      `gorm:"default:false;index" json:"is_read"`
	CreatedAt   time.Time `json:"created_at"`
}

type Activity struct {
	ID            uint      `gorm:"primaryKey" json:"id"`
	UserID        uint      `gorm:"not null;index" json:"user_id"`
	User          User      `gorm:"foreignKey:UserID" json:"user,omitempty"`
	Title         string    `gorm:"size:200;not null" json:"title"`
	Description   string    `gorm:"type:text" json:"description"`
	TheaterID     uint      `gorm:"index" json:"theater_id"`
	Theater       Theater   `gorm:"foreignKey:TheaterID" json:"theater,omitempty"`
	ShowID        uint      `json:"show_id"`
	ActivityTime  time.Time `gorm:"not null;index" json:"activity_time"`
	MeetPlace     string    `gorm:"size:255" json:"meet_place"`
	MaxPeople     int       `gorm:"default:20" json:"max_people"`
	CurrentPeople int       `gorm:"default:0" json:"current_people"`
	Status        int       `gorm:"default:1;index" json:"status"`
	CreatedAt     time.Time `json:"created_at"`
	UpdatedAt     time.Time `json:"updated_at"`
}

type ActivityParticipant struct {
	ID         uint      `gorm:"primaryKey" json:"id"`
	ActivityID uint      `gorm:"not null;index" json:"activity_id"`
	UserID     uint      `gorm:"not null;index" json:"user_id"`
	User       User      `gorm:"foreignKey:UserID" json:"user,omitempty"`
	Status     int       `gorm:"default:1" json:"status"`
	Remark     string    `gorm:"size:255" json:"remark"`
	CreatedAt  time.Time `json:"created_at"`
}

type UserWork struct {
	ID           uint      `gorm:"primaryKey" json:"id"`
	UserID       uint      `gorm:"not null;index" json:"user_id"`
	Title        string    `gorm:"size:200" json:"title"`
	Description  string    `gorm:"size:500" json:"description"`
	OperaType    string    `gorm:"size:50" json:"opera_type"`
	AudioURL     string    `gorm:"size:255" json:"audio_url"`
	Duration     int       `gorm:"default:0" json:"duration"`
	PlayCount    int       `gorm:"default:0" json:"play_count"`
	LikeCount    int       `gorm:"default:0" json:"like_count"`
	RewardCount  int       `gorm:"default:0" json:"reward_count"`
	RewardAmount float64   `gorm:"default:0" json:"reward_amount"`
	NFTContract  string    `gorm:"size:100;index" json:"nft_contract"`
	Status       int       `gorm:"default:1" json:"status"`
	CreatedAt    time.Time `json:"created_at"`
	UpdatedAt    time.Time `json:"updated_at"`
}

type UserWallet struct {
	ID            uint      `gorm:"primaryKey" json:"id"`
	UserID        uint      `gorm:"not null;uniqueIndex" json:"user_id"`
	User          User      `gorm:"foreignKey:UserID" json:"user,omitempty"`
	Balance       float64   `gorm:"default:0" json:"balance"`
	TotalIncome   float64   `gorm:"default:0" json:"total_income"`
	TotalExpense  float64   `gorm:"default:0" json:"total_expense"`
	WalletAddress string    `gorm:"size:100;uniqueIndex" json:"wallet_address"`
	Status        int       `gorm:"default:1" json:"status"`
	CreatedAt     time.Time `json:"created_at"`
	UpdatedAt     time.Time `json:"updated_at"`
}

type RewardOrder struct {
	ID             uint      `gorm:"primaryKey" json:"id"`
	OrderNo        string    `gorm:"size:32;uniqueIndex;not null" json:"order_no"`
	UserID         uint      `gorm:"not null;index" json:"user_id"`
	User           User      `gorm:"foreignKey:UserID" json:"user,omitempty"`
	AuthorID       uint      `gorm:"not null;index" json:"author_id"`
	Author         User      `gorm:"foreignKey:AuthorID" json:"author,omitempty"`
	TargetType     int       `gorm:"not null;index" json:"target_type"`
	TargetID       uint      `gorm:"not null;index" json:"target_id"`
	Amount         float64   `gorm:"not null;default:0" json:"amount"`
	AuthorShare    float64   `gorm:"default:0" json:"author_share"`
	CommunityShare float64   `gorm:"default:0" json:"community_share"`
	PayChannel     string    `gorm:"size:20;index" json:"pay_channel"`
	Status         int       `gorm:"default:0;index" json:"status"`
	PayTime        *time.Time `json:"pay_time"`
	TransactionID  string    `gorm:"size:100" json:"transaction_id"`
	NFTCreated     bool      `gorm:"default:false" json:"nft_created"`
	CreatedAt      time.Time `gorm:"index" json:"created_at"`
	UpdatedAt      time.Time `json:"updated_at"`
}

type NFTCollection struct {
	ID              uint      `gorm:"primaryKey" json:"id"`
	ContractAddress string    `gorm:"size:100;uniqueIndex;not null" json:"contract_address"`
	TargetType      int       `gorm:"not null;index" json:"target_type"`
	TargetID        uint      `gorm:"not null;index" json:"target_id"`
	OperaType       string    `gorm:"size:50;index" json:"opera_type"`
	Name            string    `gorm:"size:200;not null" json:"name"`
	Description     string    `gorm:"size:500" json:"description"`
	ImageURL        string    `gorm:"size:255" json:"image_url"`
	TokenID         string    `gorm:"size:100;uniqueIndex" json:"token_id"`
	TotalSupply     int       `gorm:"default:0" json:"total_supply"`
	MintedCount     int       `gorm:"default:0" json:"minted_count"`
	ChainID         string    `gorm:"size:50" json:"chain_id"`
	Status          int       `gorm:"default:1" json:"status"`
	CreatedAt       time.Time `json:"created_at"`
	UpdatedAt       time.Time `json:"updated_at"`
}

type NFTItem struct {
	ID              uint      `gorm:"primaryKey" json:"id"`
	CollectionID    uint      `gorm:"not null;index" json:"collection_id"`
	Collection      NFTCollection `gorm:"foreignKey:CollectionID" json:"collection,omitempty"`
	TokenID         string    `gorm:"size:100;index" json:"token_id"`
	UserID          uint      `gorm:"not null;index" json:"user_id"`
	User            User      `gorm:"foreignKey:UserID" json:"user,omitempty"`
	RewardOrderID   uint      `gorm:"index" json:"reward_order_id"`
	TokenURI        string    `gorm:"size:500" json:"token_uri"`
	TxHash          string    `gorm:"size:100;uniqueIndex" json:"tx_hash"`
	BlockNumber     uint64    `gorm:"default:0" json:"block_number"`
	MintTime        *time.Time `json:"mint_time"`
	SerialNumber    int       `gorm:"default:0" json:"serial_number"`
	IsTransferable  bool      `gorm:"default:true" json:"is_transferable"`
	Status          int       `gorm:"default:1;index" json:"status"`
	CreatedAt       time.Time `json:"created_at"`
	UpdatedAt       time.Time `json:"updated_at"`
}

type NFTTransfer struct {
	ID            uint      `gorm:"primaryKey" json:"id"`
	NFTItemID     uint      `gorm:"not null;index" json:"nft_item_id"`
	NFTItem       NFTItem   `gorm:"foreignKey:NFTItemID" json:"nft_item,omitempty"`
	FromUserID    uint      `gorm:"not null;index" json:"from_user_id"`
	FromUser      User      `gorm:"foreignKey:FromUserID" json:"from_user,omitempty"`
	ToUserID      uint      `gorm:"not null;index" json:"to_user_id"`
	ToUser        User      `gorm:"foreignKey:ToUserID" json:"to_user,omitempty"`
	TxHash        string    `gorm:"size:100;uniqueIndex" json:"tx_hash"`
	BlockNumber   uint64    `gorm:"default:0" json:"block_number"`
	TransferTime  *time.Time `json:"transfer_time"`
	Status        int       `gorm:"default:1" json:"status"`
	CreatedAt     time.Time `json:"created_at"`
	UpdatedAt     time.Time `json:"updated_at"`
}

type WalletTransaction struct {
	ID            uint      `gorm:"primaryKey" json:"id"`
	UserID        uint      `gorm:"not null;index" json:"user_id"`
	User          User      `gorm:"foreignKey:UserID" json:"user,omitempty"`
	Type          int       `gorm:"not null;index" json:"type"`
	Amount        float64   `gorm:"not null;default:0" json:"amount"`
	BalanceBefore float64   `gorm:"default:0" json:"balance_before"`
	BalanceAfter  float64   `gorm:"default:0" json:"balance_after"`
	RelatedID     uint      `gorm:"index" json:"related_id"`
	RelatedType   string    `gorm:"size:50" json:"related_type"`
	Description   string    `gorm:"size:200" json:"description"`
	Status        int       `gorm:"default:1" json:"status"`
	CreatedAt     time.Time `gorm:"index" json:"created_at"`
}

type CommunityFund struct {
	ID          uint      `gorm:"primaryKey" json:"id"`
	TotalAmount float64   `gorm:"default:0" json:"total_amount"`
	UsedAmount  float64   `gorm:"default:0" json:"used_amount"`
	Balance     float64   `gorm:"default:0" json:"balance"`
	UpdatedAt   time.Time `json:"updated_at"`
}

type FundRecord struct {
	ID          uint      `gorm:"primaryKey" json:"id"`
	Amount      float64   `gorm:"not null;default:0" json:"amount"`
	Type        int       `gorm:"not null;index" json:"type"`
	RelatedID   uint      `gorm:"index" json:"related_id"`
	Description string    `gorm:"size:500" json:"description"`
	CreatedAt   time.Time `gorm:"index" json:"created_at"`
}

type ExchangeItem struct {
	ID          uint      `gorm:"primaryKey" json:"id"`
	Name        string    `gorm:"size:200;not null" json:"name"`
	Description string    `gorm:"size:500" json:"description"`
	ImageURL    string    `gorm:"size:255" json:"image_url"`
	OperaType   string    `gorm:"size:50;index" json:"opera_type"`
	RequiredNFT int       `gorm:"default:10" json:"required_nft"`
	Stock       int       `gorm:"default:0" json:"stock"`
	Status      int       `gorm:"default:1" json:"status"`
	CreatedAt   time.Time `json:"created_at"`
	UpdatedAt   time.Time `json:"updated_at"`
}

type ExchangeOrder struct {
	ID            uint      `gorm:"primaryKey" json:"id"`
	OrderNo       string    `gorm:"size:32;uniqueIndex;not null" json:"order_no"`
	UserID        uint      `gorm:"not null;index" json:"user_id"`
	User          User      `gorm:"foreignKey:UserID" json:"user,omitempty"`
	ItemID        uint      `gorm:"not null;index" json:"item_id"`
	Item          ExchangeItem `gorm:"foreignKey:ItemID" json:"item,omitempty"`
	OperaType     string    `gorm:"size:50" json:"opera_type"`
	ConsumedNFTs  string    `gorm:"type:text" json:"consumed_nfts"`
	ReceiverName  string    `gorm:"size:50" json:"receiver_name"`
	ReceiverPhone string    `gorm:"size:20" json:"receiver_phone"`
	Address       string    `gorm:"size:500" json:"address"`
	Status        int       `gorm:"default:0;index" json:"status"`
	CreatedAt     time.Time `gorm:"index" json:"created_at"`
	UpdatedAt     time.Time `json:"updated_at"`
}

type WatchedShow struct {
	ID        uint      `gorm:"primaryKey" json:"id"`
	UserID    uint      `gorm:"not null;index" json:"user_id"`
	ShowID    uint      `gorm:"not null;index" json:"show_id"`
	Show      Show      `gorm:"foreignKey:ShowID" json:"show,omitempty"`
	Rating    int       `gorm:"default:0" json:"rating"`
	Comment   string    `gorm:"size:500" json:"comment"`
	CreatedAt time.Time `json:"created_at"`
}

type PostLike struct {
	PostID    uint      `gorm:"primaryKey" json:"post_id"`
	UserID    uint      `gorm:"primaryKey" json:"user_id"`
	CreatedAt time.Time `json:"created_at"`
}

type DailyStats struct {
	ID           uint      `gorm:"primaryKey" json:"id"`
	Date         string    `gorm:"size:10;uniqueIndex;not null" json:"date"`
	ActiveUsers  int       `gorm:"default:0" json:"active_users"`
	NewUsers     int       `gorm:"default:0" json:"new_users"`
	PostCount    int       `gorm:"default:0" json:"post_count"`
	CommentCount int       `gorm:"default:0" json:"comment_count"`
	OrderCount   int       `gorm:"default:0" json:"order_count"`
	CreatedAt    time.Time `json:"created_at"`
	UpdatedAt    time.Time `json:"updated_at"`
}
