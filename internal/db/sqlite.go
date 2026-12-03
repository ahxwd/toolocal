package db

import (
	"database/sql"
	"fmt"
	"os"
	"path/filepath"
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
	ExpiresAt     *time.Time `json:"expires_at"`
	CreatedAt     time.Time  `json:"created_at"`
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
	`
	if _, err := sqlDB.Exec(schema); err != nil {
		return nil, fmt.Errorf("init schema: %w", err)
	}
	// 兼容旧库迁移
	_, _ = sqlDB.Exec(`ALTER TABLE file_shares ADD COLUMN extract_code TEXT DEFAULT ''`)

	return &Store{db: sqlDB}, nil
}

func (s *Store) Close() error {
	return s.db.Close()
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
		SELECT id, code, original_name, storage_name, size, max_downloads, download_count, extract_code, expires_at, created_at
		FROM file_shares WHERE code = ?
	`
	row := s.db.QueryRow(query, code)
	var fs FileShare
	err := row.Scan(&fs.ID, &fs.Code, &fs.OriginalName, &fs.StorageName, &fs.Size, &fs.MaxDownloads, &fs.DownloadCount, &fs.ExtractCode, &fs.ExpiresAt, &fs.CreatedAt)
	if err != nil {
		return nil, err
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
	_, err := s.db.Exec(`DELETE FROM file_shares WHERE id = ?`, id)
	return err
}
