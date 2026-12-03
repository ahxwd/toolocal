package logger

import (
	"compress/gzip"
	"io"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"time"
)

type RotatingLogger struct {
	mu            sync.Mutex
	filePath      string
	maxBytes      int64
	retentionDays int
}

func NewRotatingLogger(filePath string, maxSizeMB, retentionDays int) *RotatingLogger {
	if maxSizeMB <= 0 {
		maxSizeMB = 100
	}
	if retentionDays <= 0 {
		retentionDays = 30
	}
	_ = os.MkdirAll(filepath.Dir(filePath), 0755)
	l := &RotatingLogger{
		filePath:      filePath,
		maxBytes:      int64(maxSizeMB) * 1024 * 1024,
		retentionDays: retentionDays,
	}
	go l.cleanupLoop()
	return l
}

func (l *RotatingLogger) WriteLine(line []byte) {
	l.mu.Lock()
	defer l.mu.Unlock()

	if info, err := os.Stat(l.filePath); err == nil && info.Size() >= l.maxBytes {
		l.rotateAndCompress()
	}

	f, err := os.OpenFile(l.filePath, os.O_CREATE|os.O_WRONLY|os.O_APPEND, 0644)
	if err != nil {
		return
	}
	_, _ = f.Write(append(line, '\n'))
	_ = f.Close()
}

func (l *RotatingLogger) rotateAndCompress() {
	ts := time.Now().Format("20060102-150405")
	rotated := l.filePath + "." + ts
	if err := os.Rename(l.filePath, rotated); err != nil {
		return
	}
	go func(src string) {
		defer os.Remove(src)
		in, err := os.Open(src)
		if err != nil {
			return
		}
		defer in.Close()

		out, err := os.Create(src + ".gz")
		if err != nil {
			return
		}
		defer out.Close()

		gw := gzip.NewWriter(out)
		_, _ = io.Copy(gw, in)
		_ = gw.Close()
	}(rotated)
}

func (l *RotatingLogger) cleanupLoop() {
	l.cleanupOld()
	ticker := time.NewTicker(6 * time.Hour)
	defer ticker.Stop()
	for range ticker.C {
		l.cleanupOld()
	}
}

func (l *RotatingLogger) cleanupOld() {
	dir := filepath.Dir(l.filePath)
	base := filepath.Base(l.filePath)
	entries, err := os.ReadDir(dir)
	if err != nil {
		return
	}
	cutoff := time.Now().AddDate(0, 0, -l.retentionDays)
	for _, e := range entries {
		if e.IsDir() {
			continue
		}
		name := e.Name()
		if strings.HasPrefix(name, base+".") && strings.HasSuffix(name, ".gz") {
			if info, err := e.Info(); err == nil && info.ModTime().Before(cutoff) {
				_ = os.Remove(filepath.Join(dir, name))
			}
		}
	}
}
