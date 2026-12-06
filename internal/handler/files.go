package handler

import (
	"crypto/rand"
	"database/sql"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net"
	"net/http"
	"net/url"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"sync"
	"time"

	"toolocal/internal/db"
	"toolocal/internal/middleware"
	"toolocal/internal/logger"
)

const maxUploadSize = 512 << 20 // 512 MB

type codeAttempt struct {
	failures    int
	lockedUntil time.Time
}

type FileHandler struct {
	store         *db.Store
	uploadDir     string
	allowIPs      []string
	shareLogger   *logger.RotatingLogger
	codeLen       int
	kdfIterations int
	attemptMu     sync.Mutex
	attempts      map[string]*codeAttempt
}

func NewFileHandler(store *db.Store, uploadDir string, allowIPs []string, shareLogger *logger.RotatingLogger, codeLen, kdfIterations int) *FileHandler {
	_ = os.MkdirAll(uploadDir, 0755)
	if codeLen < 2 {
		codeLen = 4
	}
	if kdfIterations < 1000 {
		kdfIterations = 10000
	}
	return &FileHandler{
		store:         store,
		uploadDir:     uploadDir,
		allowIPs:      allowIPs,
		shareLogger:   shareLogger,
		codeLen:       codeLen,
		kdfIterations: kdfIterations,
		attempts:      make(map[string]*codeAttempt),
	}
}

func (h *FileHandler) ShareConfig(w http.ResponseWriter, r *http.Request) {
	writeJSON(w, http.StatusOK, map[string]any{
		"kdf_iterations": h.kdfIterations,
		"code_length":    h.codeLen,
	})
}

func randomShortCode(length int) string {
	const chars = "23456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz"
	b := make([]byte, length)
	_, _ = rand.Read(b)
	for i := range b {
		b[i] = chars[int(b[i])%len(chars)]
	}
	return string(b)
}

func extractIP(r *http.Request) string {
	return middleware.ClientIP(r)
}

func isIPAllowed(ipStr string, allowList []string) bool {
	if len(allowList) == 0 {
		return true
	}
	ip := net.ParseIP(ipStr)
	for _, rule := range allowList {
		rule = strings.TrimSpace(rule)
		if rule == "" {
			continue
		}
		if strings.Contains(rule, "/") {
			if _, cidr, err := net.ParseCIDR(rule); err == nil && ip != nil && cidr.Contains(ip) {
				return true
			}
		} else if rule == ipStr {
			return true
		}
	}
	return false
}

func randomHex(nBytes int) string {
	b := make([]byte, nBytes)
	_, _ = rand.Read(b)
	return hex.EncodeToString(b)
}

func writeJSON(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(v)
}

func (h *FileHandler) Upload(w http.ResponseWriter, r *http.Request) {
	if !isIPAllowed(extractIP(r), h.allowIPs) {
		writeJSON(w, http.StatusForbidden, map[string]string{"error": "当前 IP 无上传权限"})
		return
	}
	r.Body = http.MaxBytesReader(w, r.Body, maxUploadSize)
	if err := r.ParseMultipartForm(32 << 20); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "文件过大或请求格式错误"})
		return
	}

	file, header, err := r.FormFile("file")
	if err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "请选择要上传的文件"})
		return
	}
	defer file.Close()

	ttlMinutes, _ := strconv.Atoi(r.FormValue("ttl_minutes"))
	maxDownloads, _ := strconv.Atoi(r.FormValue("max_downloads"))
	extractCode := r.FormValue("extract_code")

	var expiresAt *time.Time
	if ttlMinutes > 0 {
		t := time.Now().Add(time.Duration(ttlMinutes) * time.Minute)
		expiresAt = &t
	}

	code := randomShortCode(h.codeLen)
	storageName := randomHex(16) // 32 chars
	dstPath := filepath.Join(h.uploadDir, storageName)

	dst, err := os.Create(dstPath)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "保存文件失败"})
		return
	}
	defer dst.Close()

	written, err := io.Copy(dst, file)
	if err != nil {
		_ = os.Remove(dstPath)
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "写入文件失败"})
		return
	}

	fs := &db.FileShare{
		Code:         code,
		OriginalName: filepath.Base(header.Filename),
		StorageName:  storageName,
		Size:         written,
		MaxDownloads: maxDownloads,
		ExtractCode:  extractCode,
		ExpiresAt:    expiresAt,
	}

	if err := h.store.CreateFileShare(fs); err != nil {
		_ = os.Remove(dstPath)
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "记录元数据失败"})
		return
	}

	if h.shareLogger != nil {
		auditEntry := map[string]any{
			"time":          time.Now().Format(time.RFC3339),
			"ip":            extractIP(r),
			"code":          fs.Code,
			"original_name": fs.OriginalName,
			"size":          fs.Size,
			"extract_code":  fs.ExtractCode,
			"max_downloads": fs.MaxDownloads,
			"expires_at":    fs.ExpiresAt,
		}
		if line, err := json.Marshal(auditEntry); err == nil {
			h.shareLogger.WriteLine(line)
		}
	}

	writeJSON(w, http.StatusOK, map[string]any{
		"code":          fs.Code,
		"url":           fmt.Sprintf("d/%s", fs.Code),
		"original_name": fs.OriginalName,
		"size":          fs.Size,
		"max_downloads": fs.MaxDownloads,
		"extract_code":  fs.ExtractCode,
		"expires_at":    fs.ExpiresAt,
	})
}

func (h *FileHandler) Download(w http.ResponseWriter, r *http.Request) {
	code := r.PathValue("code")
	if code == "" {
		http.NotFound(w, r)
		return
	}

	meta, err := h.store.GetFileShareByCode(code)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			http.Error(w, "文件不存在或已被清理", http.StatusNotFound)
			return
		}
		http.Error(w, "服务器内部错误", http.StatusInternalServerError)
		return
	}

	if meta.ExpiresAt != nil && time.Now().After(*meta.ExpiresAt) {
		h.store.RecordShareAccess(code, extractIP(r), r.UserAgent(), "expired")
		http.Error(w, "该分享链接已过期失效", http.StatusGone)
		return
	}
	if meta.MaxDownloads > 0 && meta.DownloadCount >= meta.MaxDownloads {
		h.store.RecordShareAccess(code, extractIP(r), r.UserAgent(), "limit_reached")
		http.Error(w, "该分享链接已达到最大下载次数", http.StatusGone)
		return
	}

	if meta.ExtractCode != "" {
		clientIP := extractIP(r)
		attemptKey := code + ":" + clientIP
		h.attemptMu.Lock()
		att := h.attempts[attemptKey]
		if att != nil && time.Now().Before(att.lockedUntil) {
			h.attemptMu.Unlock()
			http.Error(w, "提取码错误次数过多，请 5 分钟后再试", http.StatusTooManyRequests)
			return
		}
		h.attemptMu.Unlock()

		provided := r.URL.Query().Get("code")
		if provided != meta.ExtractCode {
			errMsg := ""
			if provided != "" {
				h.attemptMu.Lock()
				att = h.attempts[attemptKey]
				if att == nil {
					att = &codeAttempt{}
					h.attempts[attemptKey] = att
				}
				att.failures++
				if att.failures >= 5 {
					att.lockedUntil = time.Now().Add(5 * time.Minute)
					att.failures = 0
				}
				h.attemptMu.Unlock()

				h.store.RecordShareAccess(code, clientIP, r.UserAgent(), "wrong_code")
				errMsg = `<p style="color:#e11d48;font-size:13px;margin-top:8px;">提取码错误，请重试</p>`
			} else {
				h.store.RecordShareAccess(code, clientIP, r.UserAgent(), "prompt")
			}
			w.Header().Set("Content-Type", "text/html; charset=utf-8")
			w.WriteHeader(http.StatusOK)
			fmt.Fprintf(w, `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>输入提取码 - Toolocal</title></head>
<body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#fafafa;font-family:system-ui,sans-serif;color:#171717;">
  <form method="GET" style="background:#fff;border:1px solid #e5e5e5;border-radius:12px;padding:28px;width:320px;box-shadow:0 1px 3px rgba(0,0,0,.05);">
    <h2 style="margin:0 0 6px;font-size:18px;">需要提取码</h2>
    <p style="margin:0 0 16px;font-size:13px;color:#737373;">请输入提取码以下载文件</p>
    <input name="code" maxlength="128" required autofocus placeholder="输入提取码" style="width:100%%;box-sizing:border-box;padding:10px 12px;border:1px solid #d4d4d4;border-radius:8px;font-size:16px;letter-spacing:2px;text-align:center;outline:none;">
    %s
    <button type="submit" style="margin-top:14px;width:100%%;padding:10px;border:0;border-radius:8px;background:#171717;color:#fff;font-size:14px;font-weight:500;cursor:pointer;">验证并下载</button>
  </form>
</body></html>`, errMsg)
			return
		}
		h.attemptMu.Lock()
		delete(h.attempts, attemptKey)
		h.attemptMu.Unlock()
	}

	fs, err := h.store.ConsumeDownload(code)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			http.Error(w, "文件不存在或已被清理", http.StatusNotFound)
			return
		}
		if err.Error() == "expired" {
			http.Error(w, "该分享链接已过期失效", http.StatusGone)
			return
		}
		if err.Error() == "limit_reached" {
			http.Error(w, "该分享链接已达到最大下载次数", http.StatusGone)
			return
		}
		http.Error(w, "服务器内部错误", http.StatusInternalServerError)
		return
	}

	filePath := filepath.Join(h.uploadDir, fs.StorageName)
	f, err := os.Open(filePath)
	if err != nil {
		http.Error(w, "物理文件已丢失", http.StatusNotFound)
		return
	}
	defer f.Close()

	h.store.RecordShareAccess(code, extractIP(r), r.UserAgent(), "ok")
	encodedName := url.PathEscape(fs.OriginalName)
	w.Header().Set("Content-Disposition", fmt.Sprintf("attachment; filename*=UTF-8''%s", encodedName))
	w.Header().Set("Content-Type", "application/octet-stream")
	w.Header().Set("Content-Length", strconv.FormatInt(fs.Size, 10))
	_, _ = io.Copy(w, f)
}
