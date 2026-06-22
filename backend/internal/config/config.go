package config

import (
	"log"
	"os"

	"github.com/spf13/viper"
)

type Config struct {
	Server     ServerConfig
	Database   DatabaseConfig
	Redis      RedisConfig
	JWT        JWTConfig
	App        AppConfig
	Blockchain BlockchainConfig
	Payment    PaymentConfig
}

type ServerConfig struct {
	Port string
}

type DatabaseConfig struct {
	Host     string
	Port     string
	User     string
	Password string
	DBName   string
}

type RedisConfig struct {
	Host     string
	Port     string
	Password string
	DB       int
}

type JWTConfig struct {
	Secret     string
	ExpireHour int
}

type AppConfig struct {
	UploadDir        string
	MaxUploadSize    int64
	TicketCacheTTL   int
	SensitiveWords   []string
}

type BlockchainConfig struct {
	RPCURL      string
	ChainID     string
	PrivateKey  string
	ContractURL string
}

type PaymentConfig struct {
	WechatAppID     string
	WechatMchID     string
	WechatAPIKey    string
	WechatCertPath  string
	AlipayAppID     string
	AlipayPrivateKey string
	AlipayPublicKey string
	NotifyURL       string
}

var AppConfigInstance *Config

func LoadConfig() {
	viper.SetConfigName("config")
	viper.SetConfigType("yaml")
	viper.AddConfigPath(".")
	viper.AddConfigPath("./config")
	viper.AutomaticEnv()

	viper.SetDefault("server.port", "8080")
	viper.SetDefault("database.host", "localhost")
	viper.SetDefault("database.port", "3306")
	viper.SetDefault("database.user", "root")
	viper.SetDefault("database.password", "password")
	viper.SetDefault("database.dbname", "ximi_community")
	viper.SetDefault("redis.host", "localhost")
	viper.SetDefault("redis.port", "6379")
	viper.SetDefault("redis.password", "")
	viper.SetDefault("redis.db", 0)
	viper.SetDefault("jwt.secret", "ximi-community-secret-key-2024")
	viper.SetDefault("jwt.expireHour", 24)
	viper.SetDefault("app.uploadDir", "./uploads")
	viper.SetDefault("app.maxUploadSize", 50<<20)
	viper.SetDefault("app.ticketCacheTTL", 30)

	viper.SetDefault("blockchain.rpcURL", "http://localhost:8545")
	viper.SetDefault("blockchain.chainID", "1")
	viper.SetDefault("blockchain.privateKey", "")
	viper.SetDefault("blockchain.contractURL", "https://ipfs.io/ipfs/")

	viper.SetDefault("payment.wechatAppID", "")
	viper.SetDefault("payment.wechatMchID", "")
	viper.SetDefault("payment.wechatAPIKey", "")
	viper.SetDefault("payment.wechatCertPath", "")
	viper.SetDefault("payment.alipayAppID", "")
	viper.SetDefault("payment.alipayPrivateKey", "")
	viper.SetDefault("payment.alipayPublicKey", "")
	viper.SetDefault("payment.notifyURL", "http://localhost:8080/api/rewards/notify")

	if err := viper.ReadInConfig(); err != nil {
		log.Printf("Warning: Config file not found, using defaults: %v", err)
	}

	AppConfigInstance = &Config{
		Server: ServerConfig{
			Port: getEnv("SERVER_PORT", viper.GetString("server.port")),
		},
		Database: DatabaseConfig{
			Host:     getEnv("DB_HOST", viper.GetString("database.host")),
			Port:     getEnv("DB_PORT", viper.GetString("database.port")),
			User:     getEnv("DB_USER", viper.GetString("database.user")),
			Password: getEnv("DB_PASSWORD", viper.GetString("database.password")),
			DBName:   getEnv("DB_NAME", viper.GetString("database.dbname")),
		},
		Redis: RedisConfig{
			Host:     getEnv("REDIS_HOST", viper.GetString("redis.host")),
			Port:     getEnv("REDIS_PORT", viper.GetString("redis.port")),
			Password: getEnv("REDIS_PASSWORD", viper.GetString("redis.password")),
			DB:       viper.GetInt("redis.db"),
		},
		JWT: JWTConfig{
			Secret:     getEnv("JWT_SECRET", viper.GetString("jwt.secret")),
			ExpireHour: viper.GetInt("jwt.expireHour"),
		},
		App: AppConfig{
			UploadDir:      getEnv("UPLOAD_DIR", viper.GetString("app.uploadDir")),
			MaxUploadSize:  viper.GetInt64("app.maxUploadSize"),
			TicketCacheTTL: viper.GetInt("app.ticketCacheTTL"),
			SensitiveWords: []string{
				"违禁词1", "违禁词2", "色情", "赌博", "毒品",
				"暴力", "恐怖", "反动", "邪教", "诈骗",
			},
		},
		Blockchain: BlockchainConfig{
			RPCURL:      getEnv("BLOCKCHAIN_RPC_URL", viper.GetString("blockchain.rpcURL")),
			ChainID:     getEnv("BLOCKCHAIN_CHAIN_ID", viper.GetString("blockchain.chainID")),
			PrivateKey:  getEnv("BLOCKCHAIN_PRIVATE_KEY", viper.GetString("blockchain.privateKey")),
			ContractURL: getEnv("BLOCKCHAIN_CONTRACT_URL", viper.GetString("blockchain.contractURL")),
		},
		Payment: PaymentConfig{
			WechatAppID:      getEnv("PAYMENT_WECHAT_APPID", viper.GetString("payment.wechatAppID")),
			WechatMchID:      getEnv("PAYMENT_WECHAT_MCHID", viper.GetString("payment.wechatMchID")),
			WechatAPIKey:     getEnv("PAYMENT_WECHAT_APIKEY", viper.GetString("payment.wechatAPIKey")),
			WechatCertPath:   getEnv("PAYMENT_WECHAT_CERT_PATH", viper.GetString("payment.wechatCertPath")),
			AlipayAppID:      getEnv("PAYMENT_ALIPAY_APPID", viper.GetString("payment.alipayAppID")),
			AlipayPrivateKey: getEnv("PAYMENT_ALIPAY_PRIVATE_KEY", viper.GetString("payment.alipayPrivateKey")),
			AlipayPublicKey:  getEnv("PAYMENT_ALIPAY_PUBLIC_KEY", viper.GetString("payment.alipayPublicKey")),
			NotifyURL:        getEnv("PAYMENT_NOTIFY_URL", viper.GetString("payment.notifyURL")),
		},
	}

	log.Println("Config loaded successfully")
}

func getEnv(key, defaultValue string) string {
	value := os.Getenv(key)
	if value == "" {
		return defaultValue
	}
	return value
}
