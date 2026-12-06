package db

import (
	"database/sql"
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"
	"strings"
	"time"

	_ "modernc.org/sqlite"
)

type FileShare struct {
	ID            int64      `json:"id"`
	Code          string     `json:"code"`
	OriginalName  string     `json:"original_name"`
	StorageName   string     `json:"storage_name"`
	Size          int64      `json:"size"`
	MaxDownloads  int        `json:"max_downloads"`
	DownloadCount int        `json:"download_count"`
	ExtractCode   string     `json:"extract_code"`
	Status        string     `json:"status"`
	ExpiresAt     *time.Time `json:"expires_at"`
	CreatedAt     time.Time  `json:"created_at"`
}

type ShareAccessLog struct {
	ID        int64     `json:"id"`
	Code      string    `json:"code"`
	IP        string    `json:"ip"`
	UA        string    `json:"ua"`
	Status    string    `json:"status"`
	CreatedAt time.Time `json:"created_at"`
}

type CommandItem struct {
	ID      int64  `json:"id"`
	Cat     string `json:"cat"`
	Title   string `json:"title"`
	Cmd     string `json:"cmd"`
	Desc    string `json:"desc"`
	Params  string `json:"params"`
	Metrics string `json:"metrics"`
}

type Store struct {
	db *sql.DB
}

func NewStore(dataDir string) (*Store, error) {
	if err := os.MkdirAll(dataDir, 0755); err != nil {
		return nil, fmt.Errorf("create data dir: %w", err)
	}
	dbPath := filepath.Join(dataDir, "toolocal.db")
	sqlDB, err := sql.Open("sqlite", dbPath+"?_pragma=journal_mode(WAL)&_pragma=busy_timeout(5000)")
	if err != nil {
		return nil, fmt.Errorf("open sqlite: %w", err)
	}

	schema := `
	CREATE TABLE IF NOT EXISTS file_shares (
		id INTEGER PRIMARY KEY AUTOINCREMENT,
		code TEXT NOT NULL UNIQUE,
		original_name TEXT NOT NULL,
		storage_name TEXT NOT NULL,
		size INTEGER NOT NULL,
		max_downloads INTEGER DEFAULT 0,
		download_count INTEGER DEFAULT 0,
		extract_code TEXT DEFAULT '',
		expires_at DATETIME,
		created_at DATETIME DEFAULT CURRENT_TIMESTAMP
	);
	CREATE INDEX IF NOT EXISTS idx_file_shares_code ON file_shares(code);
	CREATE INDEX IF NOT EXISTS idx_file_shares_expires_at ON file_shares(expires_at);
	CREATE TABLE IF NOT EXISTS share_access_logs (
		id INTEGER PRIMARY KEY AUTOINCREMENT,
		code TEXT NOT NULL,
		ip TEXT NOT NULL,
		ua TEXT DEFAULT '',
		status TEXT NOT NULL,
		created_at DATETIME DEFAULT CURRENT_TIMESTAMP
	);
	CREATE INDEX IF NOT EXISTS idx_share_access_logs_code ON share_access_logs(code);
	CREATE TABLE IF NOT EXISTS commands (
		id INTEGER PRIMARY KEY AUTOINCREMENT,
		cat TEXT NOT NULL,
		title TEXT NOT NULL,
		cmd TEXT NOT NULL,
		desc TEXT DEFAULT '',
		params TEXT DEFAULT '',
		metrics TEXT DEFAULT ''
	);
	CREATE TABLE IF NOT EXISTS announcements (
		id INTEGER PRIMARY KEY AUTOINCREMENT,
		title TEXT NOT NULL DEFAULT '',
		content TEXT NOT NULL,
		expires_at DATETIME,
		created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
	);
	CREATE TABLE IF NOT EXISTS site_settings (
		key TEXT PRIMARY KEY,
		value TEXT NOT NULL
	);
	CREATE TABLE IF NOT EXISTS ip_whitelist (
		id INTEGER PRIMARY KEY AUTOINCREMENT,
		ip TEXT UNIQUE NOT NULL,
		remark TEXT DEFAULT '',
		created_at DATETIME DEFAULT CURRENT_TIMESTAMP
	);
	`
	if _, err := sqlDB.Exec(schema); err != nil {
		return nil, fmt.Errorf("init schema: %w", err)
	}
	// 兼容旧库迁移
	_, _ = sqlDB.Exec(`ALTER TABLE file_shares ADD COLUMN extract_code TEXT DEFAULT ''`)
	_, _ = sqlDB.Exec(`ALTER TABLE file_shares ADD COLUMN status TEXT DEFAULT 'active'`)

	return &Store{db: sqlDB}, nil
}

func (s *Store) Close() error {
	return s.db.Close()
}

// SeedAccessControl syncs whitelist IPs from config.yaml into SQLite on startup
// and seeds initial access password if not yet present.
func (s *Store) SeedAccessControl(allowIPs []string, defaultPassword string) error {
	if allowIPs != nil {
		tx, err := s.db.Begin()
		if err == nil {
			desired := make(map[string]bool, len(allowIPs))
			for _, ip := range allowIPs {
				ip = strings.TrimSpace(ip)
				if ip != "" {
					desired[ip] = true
				}
			}
			rows, qErr := tx.Query(`SELECT ip FROM ip_whitelist`)
			if qErr == nil {
				var toDelete []string
				for rows.Next() {
					var existingIP string
					if err := rows.Scan(&existingIP); err == nil && !desired[existingIP] {
						toDelete = append(toDelete, existingIP)
					}
				}
				rows.Close()
				for _, ip := range toDelete {
					_, _ = tx.Exec(`DELETE FROM ip_whitelist WHERE ip = ?`, ip)
				}
			}
			for ip := range desired {
				_, _ = tx.Exec(`INSERT OR IGNORE INTO ip_whitelist (ip, remark) VALUES (?, ?)`, ip, "synced from config.yaml")
			}
			_ = tx.Commit()
		}
	}
	var existing string
	err := s.db.QueryRow(`SELECT value FROM site_settings WHERE key = 'access_password'`).Scan(&existing)
	if err != nil && defaultPassword != "" {
		_, _ = s.db.Exec(`INSERT OR IGNORE INTO site_settings (key, value) VALUES ('access_password', ?)`, defaultPassword)
	}
	return nil
}

// GetWhitelistIPs returns all IPs/CIDRs from ip_whitelist.
func (s *Store) GetWhitelistIPs() ([]string, error) {
	rows, err := s.db.Query(`SELECT ip FROM ip_whitelist ORDER BY id ASC`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var ips []string
	for rows.Next() {
		var ip string
		if err := rows.Scan(&ip); err == nil && ip != "" {
			ips = append(ips, ip)
		}
	}
	return ips, rows.Err()
}

// GetAccessPassword returns the access_password stored in site_settings.
func (s *Store) GetAccessPassword() (string, error) {
	var val string
	err := s.db.QueryRow(`SELECT value FROM site_settings WHERE key = 'access_password'`).Scan(&val)
	if err != nil {
		return "", err
	}
	return val, nil
}

func (s *Store) CreateFileShare(fs *FileShare) error {
	query := `
		INSERT INTO file_shares (code, original_name, storage_name, size, max_downloads, extract_code, expires_at)
		VALUES (?, ?, ?, ?, ?, ?, ?)
	`
	res, err := s.db.Exec(query, fs.Code, fs.OriginalName, fs.StorageName, fs.Size, fs.MaxDownloads, fs.ExtractCode, fs.ExpiresAt)
	if err != nil {
		return err
	}
	id, _ := res.LastInsertId()
	fs.ID = id
	return nil
}

func (s *Store) GetFileShareByCode(code string) (*FileShare, error) {
	query := `
		SELECT id, code, original_name, storage_name, size, max_downloads, download_count, extract_code, COALESCE(status, 'active'), expires_at, created_at
		FROM file_shares WHERE code = ?
	`
	row := s.db.QueryRow(query, code)
	var fs FileShare
	err := row.Scan(&fs.ID, &fs.Code, &fs.OriginalName, &fs.StorageName, &fs.Size, &fs.MaxDownloads, &fs.DownloadCount, &fs.ExtractCode, &fs.Status, &fs.ExpiresAt, &fs.CreatedAt)
	if err != nil {
		return nil, err
	}
	if fs.Status == "revoked" {
		return nil, sql.ErrNoRows
	}
	return &fs, nil
}

// ConsumeDownload atomically checks validity and increments download_count.
func (s *Store) ConsumeDownload(code string) (*FileShare, error) {
	tx, err := s.db.Begin()
	if err != nil {
		return nil, err
	}
	defer tx.Rollback()

	query := `
		SELECT id, code, original_name, storage_name, size, max_downloads, download_count, extract_code, expires_at, created_at
		FROM file_shares WHERE code = ?
	`
	var fs FileShare
	err = tx.QueryRow(query, code).Scan(&fs.ID, &fs.Code, &fs.OriginalName, &fs.StorageName, &fs.Size, &fs.MaxDownloads, &fs.DownloadCount, &fs.ExtractCode, &fs.ExpiresAt, &fs.CreatedAt)
	if err != nil {
		return nil, err
	}

	if fs.ExpiresAt != nil && time.Now().After(*fs.ExpiresAt) {
		return nil, fmt.Errorf("expired")
	}
	if fs.MaxDownloads > 0 && fs.DownloadCount >= fs.MaxDownloads {
		return nil, fmt.Errorf("limit_reached")
	}

	if _, err := tx.Exec(`UPDATE file_shares SET download_count = download_count + 1 WHERE id = ?`, fs.ID); err != nil {
		return nil, err
	}
	if err := tx.Commit(); err != nil {
		return nil, err
	}
	fs.DownloadCount++
	return &fs, nil
}

func (s *Store) ListExpiredOrExhausted() ([]FileShare, error) {
	query := `
		SELECT id, code, original_name, storage_name, size, max_downloads, download_count, expires_at, created_at
		FROM file_shares
		WHERE (expires_at IS NOT NULL AND expires_at < ?)
		   OR (max_downloads > 0 AND download_count >= max_downloads)
	`
	rows, err := s.db.Query(query, time.Now())
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var list []FileShare
	for rows.Next() {
		var fs FileShare
		if err := rows.Scan(&fs.ID, &fs.Code, &fs.OriginalName, &fs.StorageName, &fs.Size, &fs.MaxDownloads, &fs.DownloadCount, &fs.ExpiresAt, &fs.CreatedAt); err != nil {
			return nil, err
		}
		list = append(list, fs)
	}
	return list, nil
}

func (s *Store) DeleteByID(id int64) error {
	_, err := s.db.Exec(`UPDATE file_shares SET status = 'expired' WHERE id = ? AND COALESCE(status, 'active') = 'active'`, id)
	return err
}

func (s *Store) ListFileShares() ([]FileShare, error) {
	rows, err := s.db.Query(`
		SELECT id, code, original_name, storage_name, size, max_downloads, download_count, extract_code, COALESCE(status, 'active'), expires_at, created_at
		FROM file_shares ORDER BY created_at DESC LIMIT 500
	`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	list := make([]FileShare, 0)
	for rows.Next() {
		var fs FileShare
		if err := rows.Scan(&fs.ID, &fs.Code, &fs.OriginalName, &fs.StorageName, &fs.Size, &fs.MaxDownloads, &fs.DownloadCount, &fs.ExtractCode, &fs.Status, &fs.ExpiresAt, &fs.CreatedAt); err != nil {
			return nil, err
		}
		list = append(list, fs)
	}
	return list, nil
}

func (s *Store) UpdateFileShare(code, extractCode string, maxDownloads int, expiresAt *time.Time) error {
	if maxDownloads < 0 {
		maxDownloads = 0
	}
	var expVal any
	if expiresAt != nil {
		expVal = expiresAt.UTC()
	}
	_, err := s.db.Exec(
		`UPDATE file_shares SET extract_code = ?, max_downloads = ?, expires_at = ?, status = 'active' WHERE code = ?`,
		extractCode, maxDownloads, expVal, code,
	)
	return err
}

func (s *Store) DeleteFileShareByCode(code string) (*FileShare, error) {
	fs, err := s.GetFileShareByCode(code)
	if err != nil {
		return nil, err
	}
	if _, err := s.db.Exec(`UPDATE file_shares SET status = 'revoked' WHERE code = ?`, code); err != nil {
		return nil, err
	}
	return fs, nil
}

func (s *Store) RecordShareAccess(code, ip, ua, status string) {
	_, _ = s.db.Exec(`INSERT INTO share_access_logs (code, ip, ua, status) VALUES (?, ?, ?, ?)`, code, ip, ua, status)
}

func (s *Store) ListShareAccessLogs(code string, limit int) ([]ShareAccessLog, error) {
	if limit <= 0 {
		limit = 200
	}
	var rows *sql.Rows
	var err error
	if code != "" {
		rows, err = s.db.Query(`SELECT id, code, ip, ua, status, created_at FROM share_access_logs WHERE code = ? ORDER BY created_at DESC LIMIT ?`, code, limit)
	} else {
		rows, err = s.db.Query(`SELECT id, code, ip, ua, status, created_at FROM share_access_logs ORDER BY created_at DESC LIMIT ?`, limit)
	}
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	list := make([]ShareAccessLog, 0)
	for rows.Next() {
		var l ShareAccessLog
		if err := rows.Scan(&l.ID, &l.Code, &l.IP, &l.UA, &l.Status, &l.CreatedAt); err != nil {
			return nil, err
		}
		list = append(list, l)
	}
	return list, nil
}

func (s *Store) ListCommands() ([]CommandItem, error) {
	rows, err := s.db.Query(`SELECT id, cat, title, cmd, desc, params, metrics FROM commands ORDER BY id ASC`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	list := make([]CommandItem, 0)
	for rows.Next() {
		var c CommandItem
		if err := rows.Scan(&c.ID, &c.Cat, &c.Title, &c.Cmd, &c.Desc, &c.Params, &c.Metrics); err != nil {
			return nil, err
		}
		list = append(list, c)
	}
	return list, nil
}

func (s *Store) CreateCommand(c *CommandItem) error {
	res, err := s.db.Exec(`INSERT INTO commands (cat, title, cmd, desc, params, metrics) VALUES (?, ?, ?, ?, ?, ?)`,
		c.Cat, c.Title, c.Cmd, c.Desc, c.Params, c.Metrics)
	if err != nil {
		return err
	}
	c.ID, _ = res.LastInsertId()
	return nil
}

func (s *Store) UpdateCommand(c *CommandItem) error {
	_, err := s.db.Exec(`UPDATE commands SET cat = ?, title = ?, cmd = ?, desc = ?, params = ?, metrics = ? WHERE id = ?`,
		c.Cat, c.Title, c.Cmd, c.Desc, c.Params, c.Metrics, c.ID)
	return err
}

func (s *Store) DeleteCommand(id int64) error {
	_, err := s.db.Exec(`DELETE FROM commands WHERE id = ?`, id)
	return err
}

type WatermarkConfig struct {
	Enabled    bool    `json:"enabled"`
	TextPrefix string  `json:"text_prefix"`
	Opacity    float64 `json:"opacity"`
	FontSize   int     `json:"font_size"`
	ShowTime   bool    `json:"show_time"`
}

func DefaultWatermarkConfig() WatermarkConfig {
	return WatermarkConfig{
		Enabled:    false,
		TextPrefix: "TooLocal",
		Opacity:    0.08,
		FontSize:   14,
		ShowTime:   false,
	}
}

func (s *Store) GetWatermarkConfig() WatermarkConfig {
	cfg := DefaultWatermarkConfig()
	var raw string
	err := s.db.QueryRow(`SELECT value FROM site_settings WHERE key = 'watermark_config'`).Scan(&raw)
	if err != nil || raw == "" {
		return cfg
	}
	_ = json.Unmarshal([]byte(raw), &cfg)
	if cfg.Opacity <= 0 || cfg.Opacity > 1 {
		cfg.Opacity = 0.08
	}
	if cfg.FontSize < 10 || cfg.FontSize > 48 {
		cfg.FontSize = 14
	}
	return cfg
}

func (s *Store) InitWatermarkConfigIfEmpty(cfg WatermarkConfig) {
	var raw string
	err := s.db.QueryRow(`SELECT value FROM site_settings WHERE key = 'watermark_config'`).Scan(&raw)
	if err == nil && raw != "" {
		return
	}
	_ = s.SaveWatermarkConfig(cfg)
}

func (s *Store) SaveWatermarkConfig(cfg WatermarkConfig) error {
	if cfg.Opacity <= 0 || cfg.Opacity > 1 {
		cfg.Opacity = 0.08
	}
	if cfg.FontSize < 10 || cfg.FontSize > 48 {
		cfg.FontSize = 14
	}
	data, err := json.Marshal(cfg)
	if err != nil {
		return err
	}
	_, err = s.db.Exec(
		`INSERT INTO site_settings (key, value) VALUES ('watermark_config', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
		string(data),
	)
	return err
}

// SeedListConfig seeds list_mode and page_size into site_settings if not yet present.
func (s *Store) SeedListConfig(mode string, pageSize int) {
	if mode != "lazy" {
		mode = "pagination"
	}
	if pageSize < 5 {
		pageSize = 20
	}
	_, _ = s.db.Exec(`INSERT OR IGNORE INTO site_settings (key, value) VALUES ('list_mode', ?)`, mode)
	_, _ = s.db.Exec(`INSERT OR IGNORE INTO site_settings (key, value) VALUES ('page_size', ?)`, fmt.Sprintf("%d", pageSize))
}

func (s *Store) GetListConfig() (string, int) {
	mode := "pagination"
	pageSize := 20
	var m, ps string
	if err := s.db.QueryRow(`SELECT value FROM site_settings WHERE key = 'list_mode'`).Scan(&m); err == nil && (m == "lazy" || m == "pagination") {
		mode = m
	}
	if err := s.db.QueryRow(`SELECT value FROM site_settings WHERE key = 'page_size'`).Scan(&ps); err == nil {
		var n int
		if _, err := fmt.Sscanf(ps, "%d", &n); err == nil && n >= 5 && n <= 200 {
			pageSize = n
		}
	}
	return mode, pageSize
}

func (s *Store) SetListConfig(mode string, pageSize int) error {
	if mode != "lazy" {
		mode = "pagination"
	}
	if pageSize < 5 {
		pageSize = 20
	}
	if _, err := s.db.Exec(`INSERT OR REPLACE INTO site_settings (key, value) VALUES ('list_mode', ?)`, mode); err != nil {
		return err
	}
	_, err := s.db.Exec(`INSERT OR REPLACE INTO site_settings (key, value) VALUES ('page_size', ?)`, fmt.Sprintf("%d", pageSize))
	return err
}

// SystemSettings holds configurable system settings persisted in SQLite.
type SystemSettings struct {
	Timezone           string   `json:"timezone"`
	AuthEnabled           bool     `json:"auth_enabled"`
	AnnouncementMaxLength int      `json:"announcement_max_length"`
	AccessPassword     string   `json:"access_password,omitempty"`
	ShareCodeLength    int      `json:"share_code_length"`
	ShareKDFIterations int      `json:"share_kdf_iterations"`
	ListMode           string   `json:"list_mode"`
	PageSize           int      `json:"page_size"`
	AllowIPs           []string `json:"allow_ips"`
	UploadAllowIPs     []string `json:"upload_allow_ips"`
	AdminAllowIPs      []string `json:"admin_allow_ips"`
	TrustedProxies     []string `json:"trusted_proxies"`
}

// SeedSystemSettings seeds system_settings into site_settings if not yet present.
func (s *Store) SeedSystemSettings(cfg SystemSettings) {
	var raw string
	err := s.db.QueryRow(`SELECT value FROM site_settings WHERE key = 'system_settings'`).Scan(&raw)
	if err == nil && raw != "" {
		return
	}
	cfg.AccessPassword = ""
	_ = s.SaveSystemSettings(cfg)
}

// GetSystemSettings returns the persisted system settings (without access_password).
func (s *Store) GetSystemSettings() SystemSettings {
	var raw string
	err := s.db.QueryRow(`SELECT value FROM site_settings WHERE key = 'system_settings'`).Scan(&raw)
	var cfg SystemSettings
	if err == nil && raw != "" {
		_ = json.Unmarshal([]byte(raw), &cfg)
	}
	if cfg.ShareCodeLength < 3 || cfg.ShareCodeLength > 12 {
		cfg.ShareCodeLength = 4
	}
	if cfg.ShareKDFIterations < 1000 || cfg.ShareKDFIterations > 100000 {
		cfg.ShareKDFIterations = 10000
	}
	mode, ps := s.GetListConfig()
	cfg.ListMode = mode
	cfg.PageSize = ps
	if cfg.AllowIPs == nil {
		cfg.AllowIPs = []string{}
	}
	if cfg.UploadAllowIPs == nil {
		cfg.UploadAllowIPs = []string{}
	}
	if cfg.AdminAllowIPs == nil {
		cfg.AdminAllowIPs = []string{}
	}
	if cfg.TrustedProxies == nil {
		cfg.TrustedProxies = []string{}
	}
	cfg.AccessPassword = ""
	return cfg
}

// SaveSystemSettings persists system settings into site_settings and updates access_password if non-empty.
func (s *Store) SaveSystemSettings(cfg SystemSettings) error {
	if cfg.ShareCodeLength < 3 || cfg.ShareCodeLength > 12 {
		cfg.ShareCodeLength = 4
	}
	if cfg.ShareKDFIterations < 1000 || cfg.ShareKDFIterations > 100000 {
		cfg.ShareKDFIterations = 10000
	}
	if cfg.AllowIPs == nil {
		cfg.AllowIPs = []string{}
	}
	if cfg.UploadAllowIPs == nil {
		cfg.UploadAllowIPs = []string{}
	}
	if cfg.AdminAllowIPs == nil {
		cfg.AdminAllowIPs = []string{}
	}
	if cfg.TrustedProxies == nil {
		cfg.TrustedProxies = []string{}
	}
	if err := s.SetListConfig(cfg.ListMode, cfg.PageSize); err != nil {
		return err
	}
	if strings.TrimSpace(cfg.AccessPassword) != "" {
		if _, err := s.db.Exec(
			`INSERT INTO site_settings (key, value) VALUES ('access_password', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
			strings.TrimSpace(cfg.AccessPassword),
		); err != nil {
			return err
		}
	}
	cfg.AccessPassword = ""
	data, err := json.Marshal(cfg)
	if err != nil {
		return err
	}
	_, err = s.db.Exec(
		`INSERT INTO site_settings (key, value) VALUES ('system_settings', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
		string(data),
	)
	return err
}

type Announcement struct {
	ID        int64      `json:"id"`
	Title     string     `json:"title"`
	Content   string     `json:"content"`
	ExpiresAt *time.Time `json:"expires_at"`
	CreatedAt time.Time  `json:"created_at"`
}

func (s *Store) CreateAnnouncement(title, content string, expiresAt *time.Time) error {
	_, err := s.db.Exec(
		`INSERT INTO announcements (title, content, expires_at) VALUES (?, ?, ?)`,
		title, content, expiresAt,
	)
	return err
}

func (s *Store) GetActiveAnnouncement() (*Announcement, error) {
	row := s.db.QueryRow(
		`SELECT id, title, content, expires_at, created_at FROM announcements
		 WHERE expires_at IS NULL OR expires_at > ?
		 ORDER BY id DESC LIMIT 1`,
		time.Now(),
	)
	var a Announcement
	if err := row.Scan(&a.ID, &a.Title, &a.Content, &a.ExpiresAt, &a.CreatedAt); err != nil {
		return nil, err
	}
	return &a, nil
}

func (s *Store) ListAnnouncements(limit int) ([]Announcement, error) {
	if limit <= 0 {
		limit = 50
	}
	rows, err := s.db.Query(
		`SELECT id, title, content, expires_at, created_at FROM announcements ORDER BY id DESC LIMIT ?`,
		limit,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var list []Announcement
	for rows.Next() {
		var a Announcement
		if err := rows.Scan(&a.ID, &a.Title, &a.Content, &a.ExpiresAt, &a.CreatedAt); err == nil {
			list = append(list, a)
		}
	}
	return list, nil
}

func (s *Store) UpdateAnnouncement(id int64, title, content string, expiresAt *time.Time) error {
	_, err := s.db.Exec(
		`UPDATE announcements SET title = ?, content = ?, expires_at = ? WHERE id = ?`,
		title, content, expiresAt, id,
	)
	return err
}

func (s *Store) DeleteAnnouncement(id int64) error {
	_, err := s.db.Exec(`DELETE FROM announcements WHERE id = ?`, id)
	return err
}
