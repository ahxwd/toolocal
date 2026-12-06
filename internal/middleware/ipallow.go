package middleware

import (
	"crypto/hmac"
	"crypto/rand"
	"crypto/sha256"
	"encoding/hex"
	"net"
	"net/http"
	"strings"
)

const ipAllowCookieName = "toolocal_ip_ok"

var ipCookieSecret = func() []byte {
	b := make([]byte, 32)
	if _, err := rand.Read(b); err != nil {
		return []byte("toolocal-default-ip-secret")
	}
	return b
}()

func signIPToken(ip string) string {
	mac := hmac.New(sha256.New, ipCookieSecret)
	mac.Write([]byte(ip))
	return hex.EncodeToString(mac.Sum(nil))
}

func isForceRefresh(r *http.Request) bool {
	cc := strings.ToLower(r.Header.Get("Cache-Control"))
	pragma := strings.ToLower(r.Header.Get("Pragma"))
	return strings.Contains(cc, "no-cache") || strings.Contains(cc, "max-age=0") || strings.Contains(pragma, "no-cache")
}

// IPAllowlist restricts access to clients whose IP matches allowIPs (exact IP or CIDR).
// An empty allowIPs list allows all IPs.
func IPAllowlist(allowIPs []string, next http.Handler) http.Handler {
	if len(allowIPs) == 0 {
		return next
	}

	var exactIPs []string
	var cidrs []*net.IPNet
	for _, rule := range allowIPs {
		rule = strings.TrimSpace(rule)
		if rule == "" {
			continue
		}
		if strings.Contains(rule, "/") {
			if _, cidr, err := net.ParseCIDR(rule); err == nil {
				cidrs = append(cidrs, cidr)
			}
		} else {
			exactIPs = append(exactIPs, rule)
		}
	}

	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		ipStr := clientIP(r)

		// 静态资源直接放行，避免每次加载 chunk 都校验
		if strings.HasPrefix(r.URL.Path, "/assets/") {
			next.ServeHTTP(w, r)
			return
		}

		// 若已携带有效的 IP 校验 Cookie 且非强制刷新，则直接放行
		if !isForceRefresh(r) {
			if c, err := r.Cookie(ipAllowCookieName); err == nil {
				if hmac.Equal([]byte(c.Value), []byte(signIPToken(ipStr))) {
					next.ServeHTTP(w, r)
					return
				}
			}
		}

		if !isAllowed(ipStr, exactIPs, cidrs) {
			http.SetCookie(w, &http.Cookie{
				Name:     ipAllowCookieName,
				Value:    "",
				Path:     "/",
				MaxAge:   -1,
				HttpOnly: true,
				SameSite: http.SameSiteLaxMode,
			})
			http.Error(w, "403 Forbidden: IP not allowed", http.StatusForbidden)
			return
		}

		http.SetCookie(w, &http.Cookie{
			Name:     ipAllowCookieName,
			Value:    signIPToken(ipStr),
			Path:     "/",
			HttpOnly: true,
			SameSite: http.SameSiteLaxMode,
		})
		next.ServeHTTP(w, r)
	})
}

// AdminIPAllowlist restricts access to admin endpoints.
// If allowIPs is empty, it defaults to loopback addresses (127.0.0.1 and ::1).
func AdminIPAllowlist(allowIPs []string, next http.Handler) http.Handler {
	rules := allowIPs
	if len(rules) == 0 {
		rules = []string{"127.0.0.1", "::1"}
	}
	return IPAllowlist(rules, next)
}

func isAllowed(ipStr string, exactIPs []string, cidrs []*net.IPNet) bool {
	for _, exact := range exactIPs {
		if exact == ipStr {
			return true
		}
	}
	if len(cidrs) > 0 {
		if ip := net.ParseIP(ipStr); ip != nil {
			for _, cidr := range cidrs {
				if cidr.Contains(ip) {
					return true
				}
			}
		}
	}
	return false
}
