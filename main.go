package main

import (
	"compress/gzip"
	"context"
	"embed"
	"encoding/json"
	"flag"
	"fmt"
	"io"
	"io/fs"
	"log"
	"net"
	"net/http"
	"os"
	"os/signal"
	"path/filepath"
	"strconv"
	"strings"
	"syscall"
	"time"

	"toolocal/internal/cleaner"
	"toolocal/internal/config"
	"toolocal/internal/db"
	"toolocal/internal/handler"
	"toolocal/internal/logger"
	"toolocal/internal/middleware"
)

//go:embed all:frontend/dist
var frontendFS embed.FS

func listenAvailablePort(startPort int) (net.Listener, int, error) {
	for p := startPort; p < startPort+100; p++ {
		ln, err := net.Listen("tcp", fmt.Sprintf(":%d", p))
		if err == nil {
			return ln, p, nil
		}
	}
	return nil, 0, fmt.Errorf("no available port found in range %d-%d", startPort, startPort+99)
}

func main() {
	port := flag.Int("port", 0, "起始监听端口（若被占用将自动顺延，默认读取配置文件或 8080）")
	dataDir := flag.String("data", "./data", "数据存储目录（SQLite 与上传文件）")
	configPath := flag.String("config", "./config.yaml", "配置文件路径")
	basePathFlag := flag.String("base-path", "", "挂载子路径（如 /tools），用于 Nginx 子路径反代")
	flag.Parse()

	cfg := config.Load(*configPath)
	if cfg.Timezone != "" {
		if loc, err := time.LoadLocation(cfg.Timezone); err == nil {
			time.Local = loc
		} else {
			log.Printf("无效的时区配置 %q，保持系统默认时区: %v", cfg.Timezone, err)
		}
	}
	listenPort := cfg.Port
	if *port > 0 {
		listenPort = *port
	}
	mountPath := cfg.BasePath
	if *basePathFlag != "" {
		mountPath = config.NormalizeBasePath(*basePathFlag)
	}

	store, err := db.NewStore(*dataDir)
	if err != nil {
		log.Fatalf("初始化数据库失败: %v", err)
	}
	defer store.Close()

	if err := store.SeedAccessControl(cfg.AllowIPs, cfg.AccessPassword); err != nil {
		log.Fatalf("初始化访问控制数据失败: %v", err)
	}
	store.SeedListConfig(cfg.ListMode, cfg.PageSize)
	sysSettings := db.SystemSettings{
		Timezone:              cfg.Timezone,
		AuthEnabled:           cfg.AuthEnabled,
		AnnouncementMaxLength: cfg.AnnouncementMaxLength,
		ShareCodeLength:    cfg.ShareCodeLength,
		ShareKDFIterations: cfg.ShareKDFIterations,
		ListMode:           cfg.ListMode,
		PageSize:           cfg.PageSize,
		AllowIPs:           cfg.AllowIPs,
		UploadAllowIPs:     cfg.UploadAllowIPs,
		AdminAllowIPs:      cfg.AdminAllowIPs,
		TrustedProxies:     cfg.TrustedProxies,
	}
	_ = store.SaveSystemSettings(sysSettings)
	authHandler := handler.NewAuthHandler(store, cfg.AuthEnabled)

	_ = store.SaveWatermarkConfig(db.WatermarkConfig{
		Enabled:    cfg.Watermark.Enabled,
		TextPrefix: cfg.Watermark.TextPrefix,
		Opacity:    cfg.Watermark.Opacity,
		FontSize:   cfg.Watermark.FontSize,
		ShowTime:   cfg.Watermark.ShowTime,
	})

	var shareLogger *logger.RotatingLogger
	if cfg.ShareLog.Enabled {
		shareLogger = logger.NewRotatingLogger(cfg.ShareLog.File, cfg.ShareLog.MaxSizeMB, cfg.ShareLog.RetentionDays)
	}

	uploadDir := filepath.Join(*dataDir, "uploads")
	fileHandler := handler.NewFileHandler(store, uploadDir, sysSettings.UploadAllowIPs, shareLogger, sysSettings.ShareCodeLength, sysSettings.ShareKDFIterations)
	downloadsHandler := handler.NewDownloadsHandler(cfg.DownloadsDir)
	adminHandler := handler.NewAdminHandler(store, uploadDir, cfg.DownloadsDir)
	cleaner.Start(store, uploadDir, 10*time.Minute, cfg.ShareArchiveDays, cfg.ShareDeleteDays, cfg.ShareMaxDiskMB)

	mux := http.NewServeMux()
	mux.HandleFunc("GET /api/auth/status", authHandler.Status)
	mux.HandleFunc("POST /api/auth/login", authHandler.Login)
	mux.HandleFunc("POST /api/auth/logout", authHandler.Logout)
	mux.HandleFunc("GET /api/ui/list-config", func(w http.ResponseWriter, r *http.Request) {
		mode, pageSize := store.GetListConfig()
		w.Header().Set("Content-Type", "application/json; charset=utf-8")
		_ = json.NewEncoder(w).Encode(map[string]any{
			"list_mode": mode,
			"page_size": pageSize,
		})
	})
	mux.HandleFunc("GET /api/ui/site-info", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json; charset=utf-8")
		_ = json.NewEncoder(w).Encode(map[string]string{
			"site_name":        cfg.SiteName,
			"site_description": cfg.SiteDescription,
		})
	})
	mux.HandleFunc("GET /api/my-ip", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json; charset=utf-8")
		_ = json.NewEncoder(w).Encode(map[string]string{
			"ip":              middleware.ClientIP(r),
			"remote_addr":     r.RemoteAddr,
			"x_forwarded_for": r.Header.Get("X-Forwarded-For"),
			"x_real_ip":       r.Header.Get("X-Real-IP"),
			"user_agent":      r.UserAgent(),
		})
	})
	mux.HandleFunc("POST /api/files", fileHandler.Upload)
	mux.HandleFunc("GET /api/share/config", fileHandler.ShareConfig)
	mux.HandleFunc("GET /d/{code}", fileHandler.Download)
	mux.HandleFunc("GET /api/downloads", downloadsHandler.List)
	mux.HandleFunc("GET /downloads/{path...}", downloadsHandler.Download)
	mux.HandleFunc("GET /api/commands", adminHandler.ListCommands)

	adminMux := http.NewServeMux()
	mux.HandleFunc("GET /api/announcement", func(w http.ResponseWriter, r *http.Request) {
		a, err := store.GetActiveAnnouncement()
		w.Header().Set("Content-Type", "application/json; charset=utf-8")
		if err != nil || a == nil {
			_, _ = w.Write([]byte(`{"item":null}`))
			return
		}
		_ = json.NewEncoder(w).Encode(map[string]any{"item": a})
	})

	adminMux.HandleFunc("GET /api/admin/announcements", func(w http.ResponseWriter, r *http.Request) {
		items, err := store.ListAnnouncements(50)
		if err != nil {
			http.Error(w, "failed to list announcements", http.StatusInternalServerError)
			return
		}
		w.Header().Set("Content-Type", "application/json; charset=utf-8")
		_ = json.NewEncoder(w).Encode(map[string]any{"items": items})
	})

	adminMux.HandleFunc("POST /api/admin/announcements", func(w http.ResponseWriter, r *http.Request) {
		var body struct {
			Title     string `json:"title"`
			Content   string `json:"content"`
			ExpiresAt string `json:"expires_at"`
		}
		if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
			http.Error(w, "invalid json", http.StatusBadRequest)
			return
		}
		content := strings.TrimSpace(body.Content)
		if content == "" {
			http.Error(w, "公告内容不能为空", http.StatusBadRequest)
			return
		}
		maxLen := store.GetSystemSettings().AnnouncementMaxLength
		if maxLen <= 0 {
			maxLen = 500
		}
		if len([]rune(content)) > maxLen {
			http.Error(w, fmt.Sprintf("公告内容不能超过 %d 字符", maxLen), http.StatusBadRequest)
			return
		}
		var expPtr *time.Time
		if expStr := strings.TrimSpace(body.ExpiresAt); expStr != "" {
			for _, layout := range []string{time.RFC3339, "2006-01-02T15:04", "2006-01-02 15:04:05", "2006-01-02"} {
				if t, err := time.ParseInLocation(layout, expStr, time.Local); err == nil {
					expPtr = &t
					break
				}
			}
		}
		if err := store.CreateAnnouncement(strings.TrimSpace(body.Title), content, expPtr); err != nil {
			http.Error(w, "保存公告失败", http.StatusInternalServerError)
			return
		}
		w.Header().Set("Content-Type", "application/json; charset=utf-8")
		_, _ = w.Write([]byte(`{"ok":true}`))
	})

	adminMux.HandleFunc("PUT /api/admin/announcements/{id}", func(w http.ResponseWriter, r *http.Request) {
		id, err := strconv.ParseInt(r.PathValue("id"), 10, 64)
		if err != nil || id <= 0 {
			http.Error(w, "invalid id", http.StatusBadRequest)
			return
		}
		var body struct {
			Title     string `json:"title"`
			Content   string `json:"content"`
			ExpiresAt string `json:"expires_at"`
		}
		if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
			http.Error(w, "invalid json", http.StatusBadRequest)
			return
		}
		content := strings.TrimSpace(body.Content)
		if content == "" {
			http.Error(w, "公告内容不能为空", http.StatusBadRequest)
			return
		}
		maxLen := store.GetSystemSettings().AnnouncementMaxLength
		if maxLen <= 0 {
			maxLen = 500
		}
		if len([]rune(content)) > maxLen {
			http.Error(w, fmt.Sprintf("公告内容不能超过 %d 字符", maxLen), http.StatusBadRequest)
			return
		}
		var expPtr *time.Time
		if expStr := strings.TrimSpace(body.ExpiresAt); expStr != "" {
			for _, layout := range []string{time.RFC3339, "2006-01-02T15:04", "2006-01-02 15:04:05", "2006-01-02"} {
				if t, err := time.ParseInLocation(layout, expStr, time.Local); err == nil {
					expPtr = &t
					break
				}
			}
		}
		if err := store.UpdateAnnouncement(id, strings.TrimSpace(body.Title), content, expPtr); err != nil {
			http.Error(w, "更新公告失败", http.StatusInternalServerError)
			return
		}
		w.Header().Set("Content-Type", "application/json; charset=utf-8")
		_, _ = w.Write([]byte(`{"ok":true}`))
	})

	adminMux.HandleFunc("DELETE /api/admin/announcements/{id}", func(w http.ResponseWriter, r *http.Request) {
		id, err := strconv.ParseInt(r.PathValue("id"), 10, 64)
		if err != nil || id <= 0 {
			http.Error(w, "invalid id", http.StatusBadRequest)
			return
		}
		if err := store.DeleteAnnouncement(id); err != nil {
			http.Error(w, "删除公告失败", http.StatusInternalServerError)
			return
		}
		w.Header().Set("Content-Type", "application/json; charset=utf-8")
		_, _ = w.Write([]byte(`{"ok":true}`))
	})

	adminMux.HandleFunc("GET /api/admin/ping", adminHandler.Ping)
	adminMux.HandleFunc("GET /api/admin/settings", func(w http.ResponseWriter, r *http.Request) {
		s := store.GetSystemSettings()
		w.Header().Set("Content-Type", "application/json; charset=utf-8")
		_ = json.NewEncoder(w).Encode(map[string]any{
			"settings": s,
			"runtime": map[string]any{
				"port":          cfg.Port,
				"base_path":     cfg.BasePath,
				"downloads_dir": cfg.DownloadsDir,
			},
		})
	})
	adminMux.HandleFunc("PUT /api/admin/settings", func(w http.ResponseWriter, r *http.Request) {
		var body db.SystemSettings
		if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
			http.Error(w, `{"error":"请求格式错误"}`, http.StatusBadRequest)
			return
		}
		if err := store.SaveSystemSettings(body); err != nil {
			http.Error(w, `{"error":"保存系统设置失败"}`, http.StatusInternalServerError)
			return
		}
		saved := store.GetSystemSettings()
		authHandler.SetAuthEnabled(saved.AuthEnabled)
		middleware.SetTrustedProxies(saved.TrustedProxies)
		w.Header().Set("Content-Type", "application/json; charset=utf-8")
		_ = json.NewEncoder(w).Encode(map[string]any{"settings": saved})
	})
	mux.HandleFunc("GET /api/watermark", adminHandler.GetWatermark)
	adminMux.HandleFunc("PUT /api/admin/watermark", adminHandler.UpdateWatermark)
	adminMux.HandleFunc("GET /api/admin/shares", adminHandler.ListShares)
	adminMux.HandleFunc("PUT /api/admin/shares/{code}", adminHandler.UpdateShare)
	adminMux.HandleFunc("DELETE /api/admin/shares/{code}", adminHandler.DeleteShare)
	adminMux.HandleFunc("GET /api/admin/audit", adminHandler.ListAuditLogs)
	adminMux.HandleFunc("POST /api/admin/commands", adminHandler.CreateCommand)
	adminMux.HandleFunc("PUT /api/admin/commands/{id}", adminHandler.UpdateCommand)
	adminMux.HandleFunc("DELETE /api/admin/commands/{id}", adminHandler.DeleteCommand)
	adminMux.HandleFunc("POST /api/admin/downloads/upload", adminHandler.UploadDownloadFile)
	adminMux.HandleFunc("GET /api/admin/downloads/meta", adminHandler.GetDownloadFileMeta)
	adminMux.HandleFunc("PUT /api/admin/downloads/meta", adminHandler.UpdateDownloadMeta)
	adminMux.HandleFunc("PUT /api/admin/downloads/category", adminHandler.UpdateDownloadCategory)
	adminMux.HandleFunc("PUT /api/admin/downloads/file", adminHandler.UpdateDownloadFile)
	adminMux.HandleFunc("GET /api/admin/downloads/archives", adminHandler.ListDownloadArchives)
	adminMux.HandleFunc("POST /api/admin/downloads/archives/restore", adminHandler.RestoreDownloadArchive)
	adminMux.HandleFunc("PUT /api/admin/ui/list-config", func(w http.ResponseWriter, r *http.Request) {
		var body struct {
			ListMode string `json:"list_mode"`
			PageSize int    `json:"page_size"`
		}
		if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
			http.Error(w, `{"error":"请求格式错误"}`, http.StatusBadRequest)
			return
		}
		if err := store.SetListConfig(body.ListMode, body.PageSize); err != nil {
			http.Error(w, `{"error":"保存失败"}`, http.StatusInternalServerError)
			return
		}
		mode, ps := store.GetListConfig()
		w.Header().Set("Content-Type", "application/json; charset=utf-8")
		_ = json.NewEncoder(w).Encode(map[string]any{"list_mode": mode, "page_size": ps})
	})
	adminMux.HandleFunc("DELETE /api/admin/downloads", adminHandler.DeleteDownloadFile)
	mux.Handle("/api/admin/", middleware.AdminIPAllowlist(cfg.AdminAllowIPs, adminMux))
	mux.HandleFunc("GET /healthz", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		_, _ = w.Write([]byte(`{"status":"ok"}`))
	})

	distFS, err := fs.Sub(frontendFS, "frontend/dist")
	if err != nil {
		log.Fatalf("加载嵌入前端资源失败: %v", err)
	}
	fileServer := http.FileServer(http.FS(distFS))

	mux.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		path := strings.TrimPrefix(r.URL.Path, "/")
		if path == "" {
			path = "index.html"
		}
		if _, err := fs.Stat(distFS, path); err != nil {
			// SPA fallback
			r.URL.Path = "/"
			path = "index.html"
		}

		if strings.HasPrefix(path, "assets/") {
			w.Header().Set("Cache-Control", "public, max-age=31536000, immutable")
		} else if path == "index.html" {
			w.Header().Set("Cache-Control", "no-cache")
		}

		if shouldGzipStatic(path, r) {
			w.Header().Set("Content-Encoding", "gzip")
			w.Header().Add("Vary", "Accept-Encoding")
			gw := gzip.NewWriter(w)
			defer gw.Close()
			fileServer.ServeHTTP(&gzipResponseWriter{ResponseWriter: w, writer: gw}, r)
			return
		}
		fileServer.ServeHTTP(w, r)
	})

	var rootHandler http.Handler = mux
	if mountPath != "" {
		rootMux := http.NewServeMux()
		rootMux.HandleFunc("GET /healthz", func(w http.ResponseWriter, r *http.Request) {
			w.Header().Set("Content-Type", "application/json")
			_, _ = w.Write([]byte(`{"status":"ok"}`))
		})
		rootMux.HandleFunc(mountPath, func(w http.ResponseWriter, r *http.Request) {
			http.Redirect(w, r, mountPath+"/", http.StatusMovedPermanently)
		})
		rootMux.Handle(mountPath+"/", http.StripPrefix(mountPath, mux))
		rootHandler = rootMux
	}

	ln, actualPort, err := listenAvailablePort(listenPort)
	if err != nil {
		log.Fatalf("端口监听失败: %v", err)
	}

	middleware.SetTrustedProxies(cfg.TrustedProxies)

	secHandler := http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("X-Content-Type-Options", "nosniff")
		w.Header().Set("X-Frame-Options", "SAMEORIGIN")
		w.Header().Set("Referrer-Policy", "strict-origin-when-cross-origin")

		p := r.URL.Path
		isProtectedAPI := strings.HasPrefix(p, "/api/") &&
			!strings.HasPrefix(p, "/api/auth/") &&
			!strings.HasPrefix(p, "/api/admin/")
		if isProtectedAPI && !authHandler.IsAuthorized(r) {
			w.Header().Set("Content-Type", "application/json; charset=utf-8")
			w.WriteHeader(http.StatusUnauthorized)
			_, _ = w.Write([]byte(`{"error":"需要口令验证"}`))
			return
		}
		rootHandler.ServeHTTP(w, r)
	})

	srv := &http.Server{
		Handler:           middleware.AccessLogger(cfg.AccessLog, middleware.IPAllowlist(cfg.AllowIPs, secHandler)),
		ReadHeaderTimeout: 10 * time.Second,
		IdleTimeout:       60 * time.Second,
	}

	go func() {
		log.Printf("Toolocal 已启动，访问地址: http://0.0.0.0:%d%s/", actualPort, mountPath)
		if err := srv.Serve(ln); err != nil && err != http.ErrServerClosed {
			log.Fatalf("服务异常退出: %v", err)
		}
	}()

	quit := make(chan os.Signal, 1)
	signal.Notify(quit, syscall.SIGINT, syscall.SIGTERM)
	<-quit
	log.Println("正在优雅关闭服务...")
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	if err := srv.Shutdown(ctx); err != nil {
		log.Printf("服务关闭超时: %v", err)
	}
}

type gzipResponseWriter struct {
	http.ResponseWriter
	writer io.Writer
}

func (g *gzipResponseWriter) WriteHeader(statusCode int) {
	g.Header().Del("Content-Length")
	g.ResponseWriter.WriteHeader(statusCode)
}

func (g *gzipResponseWriter) Write(b []byte) (int, error) {
	g.Header().Del("Content-Length")
	return g.writer.Write(b)
}

func shouldGzipStatic(path string, r *http.Request) bool {
	if r.Method != http.MethodGet && r.Method != http.MethodHead {
		return false
	}
	if !strings.Contains(r.Header.Get("Accept-Encoding"), "gzip") {
		return false
	}
	ext := strings.ToLower(filepath.Ext(path))
	switch ext {
	case ".html", ".js", ".css", ".svg", ".json", ".txt", ".xml":
		return true
	default:
		return false
	}
}
