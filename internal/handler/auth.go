package handler

import (
	"crypto/hmac"
	"crypto/sha256"
	"crypto/subtle"
	"encoding/hex"
	"encoding/json"
	"net"
	"net/http"
	"strings"
	"sync"
	"time"
	"unicode"

	"toolocal/internal/db"
	"toolocal/internal/middleware"
)

const sessionCookieName = "toolocal_session"

type loginAttempt struct {
	failures    int
	lockedUntil time.Time
}

type AuthHandler struct {
	store       *db.Store
	authEnabled bool
	mu          sync.Mutex
	attempts    map[string]*loginAttempt
	cacheMu     sync.RWMutex
	cachedIPs   []string
	cachedPW    string
	cacheExpiry time.Time
}

func NewAuthHandler(store *db.Store, authEnabled bool) *AuthHandler {
	return &AuthHandler{
		store:       store,
		authEnabled: authEnabled,
		attempts:    make(map[string]*loginAttempt),
	}
}

func (h *AuthHandler) SetAuthEnabled(enabled bool) {
	h.cacheMu.Lock()
	h.authEnabled = enabled
	h.cacheMu.Unlock()
}

func (h *AuthHandler) isAuthEnabled() bool {
	h.cacheMu.RLock()
	v := h.authEnabled
	h.cacheMu.RUnlock()
	return v
}

// ValidatePasswordComplexity checks that password is at least 8 chars and contains upper, lower, and digit.
func ValidatePasswordComplexity(pw string) bool {
	if len(pw) < 8 {
		return false
	}
	var hasUpper, hasLower, hasDigit bool
	for _, r := range pw {
		switch {
		case unicode.IsUpper(r):
			hasUpper = true
		case unicode.IsLower(r):
			hasLower = true
		case unicode.IsDigit(r):
			hasDigit = true
		}
	}
	return hasUpper && hasLower && hasDigit
}

func (h *AuthHandler) getAuthConfigCached() ([]string, string) {
	now := time.Now()
	h.cacheMu.RLock()
	if now.Before(h.cacheExpiry) {
		ips, pw := h.cachedIPs, h.cachedPW
		h.cacheMu.RUnlock()
		return ips, pw
	}
	h.cacheMu.RUnlock()

	ips, _ := h.store.GetWhitelistIPs()
	pw, _ := h.store.GetAccessPassword()

	h.cacheMu.Lock()
	h.cachedIPs = ips
	h.cachedPW = pw
	h.cacheExpiry = now.Add(5 * time.Second)
	h.cacheMu.Unlock()
	return ips, pw
}

func (h *AuthHandler) isIPWhitelisted(r *http.Request) bool {
	ips, _ := h.getAuthConfigCached()
	if len(ips) == 0 {
		return false
	}
	clientIP := middleware.ClientIP(r)
	parsedClient := net.ParseIP(clientIP)
	for _, rule := range ips {
		rule = strings.TrimSpace(rule)
		if rule == "" {
			continue
		}
		if strings.Contains(rule, "/") {
			if _, cidr, err := net.ParseCIDR(rule); err == nil && parsedClient != nil && cidr.Contains(parsedClient) {
				return true
			}
		} else if rule == clientIP {
			return true
		}
	}
	return false
}

func (h *AuthHandler) signToken(password, dateStr string) string {
	mac := hmac.New(sha256.New, []byte("toolocal-auth:"+password))
	mac.Write([]byte("authenticated:" + dateStr))
	return hex.EncodeToString(mac.Sum(nil))
}

func (h *AuthHandler) hasValidSession(r *http.Request) bool {
	c, err := r.Cookie(sessionCookieName)
	if err != nil || c.Value == "" {
		return false
	}
	_, pw := h.getAuthConfigCached()
	if pw == "" {
		return false
	}
	today := time.Now().Format("2006-01-02")
	expected := h.signToken(pw, today)
	return subtle.ConstantTimeCompare([]byte(c.Value), []byte(expected)) == 1
}

// IsAuthorized returns true if auth is disabled, client IP is in SQLite whitelist, or session cookie is valid.
func (h *AuthHandler) IsAuthorized(r *http.Request) bool {
	if !h.isAuthEnabled() {
		return true
	}
	if h.isIPWhitelisted(r) {
		return true
	}
	return h.hasValidSession(r)
}

func (h *AuthHandler) Status(w http.ResponseWriter, r *http.Request) {
	ipAllowed := h.isIPWhitelisted(r)
	authEnabled := h.isAuthEnabled()
	authed := !authEnabled || ipAllowed || h.hasValidSession(r)
	writeJSON(w, http.StatusOK, map[string]bool{
		"auth_enabled":  authEnabled,
		"authenticated": authed,
		"ip_allowed":    ipAllowed,
	})
}

func (h *AuthHandler) Login(w http.ResponseWriter, r *http.Request) {
	ip := middleware.ClientIP(r)
	h.mu.Lock()
	att := h.attempts[ip]
	if att != nil && time.Now().Before(att.lockedUntil) {
		h.mu.Unlock()
		writeJSON(w, http.StatusTooManyRequests, map[string]string{"error": "口令错误次数过多，请 5 分钟后再试"})
		return
	}
	h.mu.Unlock()

	var body struct {
		Password string `json:"password"`
	}
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "请求格式错误"})
		return
	}
	if !ValidatePasswordComplexity(body.Password) {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "口令需至少 8 位且包含大小写字母和数字"})
		return
	}
	expectedPW, err := h.store.GetAccessPassword()
	if err != nil || expectedPW == "" {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "未配置访问口令"})
		return
	}
	if subtle.ConstantTimeCompare([]byte(body.Password), []byte(expectedPW)) != 1 {
		h.mu.Lock()
		att = h.attempts[ip]
		if att == nil {
			att = &loginAttempt{}
			h.attempts[ip] = att
		}
		att.failures++
		if att.failures >= 5 {
			att.lockedUntil = time.Now().Add(5 * time.Minute)
			att.failures = 0
		}
		h.mu.Unlock()
		writeJSON(w, http.StatusUnauthorized, map[string]string{"error": "访问口令错误"})
		return
	}
	h.mu.Lock()
	delete(h.attempts, ip)
	h.mu.Unlock()
	now := time.Now()
	today := now.Format("2006-01-02")
	endOfDay := time.Date(now.Year(), now.Month(), now.Day(), 23, 59, 59, 0, now.Location())
	http.SetCookie(w, &http.Cookie{
		Name:     sessionCookieName,
		Value:    h.signToken(expectedPW, today),
		Path:     "/",
		HttpOnly: true,
		SameSite: http.SameSiteLaxMode,
		Expires:  endOfDay,
	})
	writeJSON(w, http.StatusOK, map[string]bool{"authenticated": true})
}

func (h *AuthHandler) Logout(w http.ResponseWriter, r *http.Request) {
	http.SetCookie(w, &http.Cookie{
		Name:     sessionCookieName,
		Value:    "",
		Path:     "/",
		HttpOnly: true,
		MaxAge:   -1,
	})
	writeJSON(w, http.StatusOK, map[string]bool{"authenticated": false})
}
