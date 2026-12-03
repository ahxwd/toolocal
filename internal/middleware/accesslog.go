package middleware

import (
	"encoding/json"
	"net"
	"net/http"
	"strings"
	"time"

	"toolocal/internal/config"
	"toolocal/internal/logger"
)

type statusRecorder struct {
	http.ResponseWriter
	status int
}

func (r *statusRecorder) WriteHeader(code int) {
	r.status = code
	r.ResponseWriter.WriteHeader(code)
}

func clientIP(r *http.Request) string {
	if xff := r.Header.Get("X-Forwarded-For"); xff != "" {
		parts := strings.Split(xff, ",")
		if len(parts) > 0 {
			return strings.TrimSpace(parts[0])
		}
	}
	if xrip := r.Header.Get("X-Real-IP"); xrip != "" {
		return strings.TrimSpace(xrip)
	}
	host, _, err := net.SplitHostPort(r.RemoteAddr)
	if err != nil {
		return r.RemoteAddr
	}
	return host
}

func AccessLogger(cfg config.LogConfig, next http.Handler) http.Handler {
	if !cfg.Enabled {
		return next
	}
	rl := logger.NewRotatingLogger(cfg.File, cfg.MaxSizeMB, cfg.RetentionDays)

	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		start := time.Now()
		rec := &statusRecorder{ResponseWriter: w, status: http.StatusOK}
		next.ServeHTTP(rec, r)

		entry := map[string]any{
			"time":       start.Format(time.RFC3339),
			"ip":         clientIP(r),
			"method":     r.Method,
			"path":       r.URL.Path,
			"status":     rec.status,
			"durationMs": time.Since(start).Milliseconds(),
			"ua":         r.UserAgent(),
		}
		if line, err := json.Marshal(entry); err == nil {
			rl.WriteLine(line)
		}
	})
}
