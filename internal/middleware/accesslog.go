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

var (
	trustedExactIPs []string
	trustedCIDRs    []*net.IPNet
)

// SetTrustedProxies configures the trusted reverse proxy IPs or CIDRs.
func SetTrustedProxies(proxies []string) {
	trustedExactIPs = nil
	trustedCIDRs = nil
	for _, rule := range proxies {
		rule = strings.TrimSpace(rule)
		if rule == "" {
			continue
		}
		if strings.Contains(rule, "/") {
			if _, cidr, err := net.ParseCIDR(rule); err == nil {
				trustedCIDRs = append(trustedCIDRs, cidr)
			}
		} else {
			trustedExactIPs = append(trustedExactIPs, rule)
		}
	}
}

func isTrustedProxy(ipStr string) bool {
	if len(trustedExactIPs) == 0 && len(trustedCIDRs) == 0 {
		return false
	}
	return isAllowed(ipStr, trustedExactIPs, trustedCIDRs)
}

// ClientIP extracts the real client IP, trusting proxy headers only when RemoteAddr is a trusted proxy.
func ClientIP(r *http.Request) string {
	remoteHost, _, err := net.SplitHostPort(r.RemoteAddr)
	if err != nil {
		remoteHost = r.RemoteAddr
	}
	remoteHost = strings.TrimSpace(remoteHost)

	if !isTrustedProxy(remoteHost) {
		return remoteHost
	}

	if xff := r.Header.Get("X-Forwarded-For"); xff != "" {
		parts := strings.Split(xff, ",")
		for i := len(parts) - 1; i >= 0; i-- {
			candidate := strings.TrimSpace(parts[i])
			if candidate == "" || net.ParseIP(candidate) == nil {
				continue
			}
			if !isTrustedProxy(candidate) {
				return candidate
			}
		}
	}
	if xrip := r.Header.Get("X-Real-IP"); xrip != "" {
		candidate := strings.TrimSpace(xrip)
		if net.ParseIP(candidate) != nil {
			return candidate
		}
	}
	return remoteHost
}

func clientIP(r *http.Request) string {
	return ClientIP(r)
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
