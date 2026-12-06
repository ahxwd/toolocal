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
	"time"

	"toolocal/internal/db"
	"toolocal/internal/middleware"
)

const sessionCookieName = "toolocal_session"

type AuthHandler struct {
	store       *db.Store
	authEnabled bool
}

func NewAuthHandler(store *db.Store, authEnabled bool) *AuthHandler {
	return &AuthHandler{
		store:       store,
		authEnabled: authEnabled,
	}
}

func (h *AuthHandler) isIPWhitelisted(r *http.Request) bool {
	ips, err := h.store.GetWhitelistIPs()
	if err != nil || len(ips) == 0 {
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

func (h *AuthHandler) signToken(password string) string {
	mac := hmac.New(sha256.New, []byte("toolocal-auth:"+password))
	mac.Write([]byte("authenticated"))
	return hex.EncodeToString(mac.Sum(nil))
}

func (h *AuthHandler) hasValidSession(r *http.Request) bool {
	c, err := r.Cookie(sessionCookieName)
	if err != nil || c.Value == "" {
		return false
	}
	pw, err := h.store.GetAccessPassword()
	if err != nil || pw == "" {
		return false
	}
	expected := h.signToken(pw)
	return subtle.ConstantTimeCompare([]byte(c.Value), []byte(expected)) == 1
}

// IsAuthorized returns true if auth is disabled, client IP is in SQLite whitelist, or session cookie is valid.
func (h *AuthHandler) IsAuthorized(r *http.Request) bool {
	if !h.authEnabled {
		return true
	}
	if h.isIPWhitelisted(r) {
		return true
	}
	return h.hasValidSession(r)
}

func (h *AuthHandler) Status(w http.ResponseWriter, r *http.Request) {
	ipAllowed := h.isIPWhitelisted(r)
	authed := !h.authEnabled || ipAllowed || h.hasValidSession(r)
	writeJSON(w, http.StatusOK, map[string]bool{
		"auth_enabled":  h.authEnabled,
		"authenticated": authed,
		"ip_allowed":    ipAllowed,
	})
}

func (h *AuthHandler) Login(w http.ResponseWriter, r *http.Request) {
	var body struct {
		Password string `json:"password"`
	}
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "请求格式错误"})
		return
	}
	expectedPW, err := h.store.GetAccessPassword()
	if err != nil || expectedPW == "" {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "未配置访问口令"})
		return
	}
	if subtle.ConstantTimeCompare([]byte(body.Password), []byte(expectedPW)) != 1 {
		writeJSON(w, http.StatusUnauthorized, map[string]string{"error": "访问口令错误"})
		return
	}
	http.SetCookie(w, &http.Cookie{
		Name:     sessionCookieName,
		Value:    h.signToken(expectedPW),
		Path:     "/",
		HttpOnly: true,
		SameSite: http.SameSiteLaxMode,
		Expires:  time.Now().Add(7 * 24 * time.Hour),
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
