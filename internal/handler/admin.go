package handler

import (
	"encoding/json"
	"fmt"
	"io"
	"io/fs"
	"net/http"
	"os"
	"path/filepath"
	"sort"
	"strconv"
	"strings"
	"time"

	"toolocal/internal/db"
)

type AdminHandler struct {
	store        *db.Store
	uploadDir    string
	downloadsDir string
}

func NewAdminHandler(store *db.Store, uploadDir, downloadsDir string) *AdminHandler {
	return &AdminHandler{
		store:        store,
		uploadDir:    uploadDir,
		downloadsDir: downloadsDir,
	}
}

func (h *AdminHandler) Ping(w http.ResponseWriter, r *http.Request) {
	writeJSON(w, http.StatusOK, map[string]any{"ok": true, "ip": extractIP(r)})
}

func (h *AdminHandler) ListShares(w http.ResponseWriter, r *http.Request) {
	items, err := h.store.ListFileShares()
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "查询分享列表失败"})
		return
	}
	type shareWithDisk struct {
		db.FileShare
		DiskStatus string `json:"disk_status"`
	}
	out := make([]shareWithDisk, 0, len(items))
	for _, it := range items {
		diskStatus := "missing"
		if _, err := os.Stat(filepath.Join(h.uploadDir, it.StorageName)); err == nil {
			diskStatus = "exists"
		} else if _, err := os.Stat(filepath.Join(h.uploadDir, it.StorageName+".gz")); err == nil {
			diskStatus = "archived"
		}
		out = append(out, shareWithDisk{
			FileShare:  it,
			DiskStatus: diskStatus,
		})
	}
	writeJSON(w, http.StatusOK, map[string]any{"items": out})
}

func (h *AdminHandler) DeleteShare(w http.ResponseWriter, r *http.Request) {
	code := r.PathValue("code")
	if code == "" {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "缺少分享码"})
		return
	}
	fs, err := h.store.DeleteFileShareByCode(code)
	if err != nil {
		writeJSON(w, http.StatusNotFound, map[string]string{"error": "分享记录不存在"})
		return
	}
	_ = os.Remove(filepath.Join(h.uploadDir, fs.StorageName))
	writeJSON(w, http.StatusOK, map[string]any{"deleted": code})
}

func (h *AdminHandler) ListAuditLogs(w http.ResponseWriter, r *http.Request) {
	code := strings.TrimSpace(r.URL.Query().Get("code"))
	logs, err := h.store.ListShareAccessLogs(code, 200)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "查询审计日志失败"})
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"items": logs})
}

func (h *AdminHandler) ListCommands(w http.ResponseWriter, r *http.Request) {
	items, err := h.store.ListCommands()
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "查询命令失败"})
		return
	}

	q := strings.ToLower(strings.TrimSpace(r.URL.Query().Get("q")))
	cat := strings.TrimSpace(r.URL.Query().Get("cat"))
	if (cat != "" && cat != "all") || q != "" {
		filtered := make([]db.CommandItem, 0, len(items))
		for _, it := range items {
			if cat != "" && cat != "all" && it.Cat != cat {
				continue
			}
			if q != "" {
				hay := strings.ToLower(it.Title + " " + it.Cmd + " " + it.Desc + " " + it.Params + " " + it.Metrics)
				if !strings.Contains(hay, q) {
					continue
				}
			}
			filtered = append(filtered, it)
		}
		items = filtered
	}

	page, _ := strconv.Atoi(r.URL.Query().Get("page"))
	pageSize, _ := strconv.Atoi(r.URL.Query().Get("page_size"))
	if page > 0 && pageSize > 0 {
		total := len(items)
		start := (page - 1) * pageSize
		if start > total {
			start = total
		}
		end := start + pageSize
		if end > total {
			end = total
		}
		writeJSON(w, http.StatusOK, map[string]any{
			"items":     items[start:end],
			"total":     total,
			"page":      page,
			"page_size": pageSize,
		})
		return
	}

	writeJSON(w, http.StatusOK, map[string]any{"items": items, "total": len(items)})
}

func (h *AdminHandler) CreateCommand(w http.ResponseWriter, r *http.Request) {
	var c db.CommandItem
	if err := json.NewDecoder(r.Body).Decode(&c); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "参数格式错误"})
		return
	}
	if strings.TrimSpace(c.Title) == "" || strings.TrimSpace(c.Cmd) == "" {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "标题与命令内容不能为空"})
		return
	}
	if c.Cat == "" {
		c.Cat = "linux"
	}
	if err := h.store.CreateCommand(&c); err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "保存命令失败"})
		return
	}
	writeJSON(w, http.StatusOK, c)
}

func (h *AdminHandler) UpdateCommand(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(r.PathValue("id"), 10, 64)
	if err != nil || id <= 0 {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "无效的命令 ID"})
		return
	}
	var c db.CommandItem
	if err := json.NewDecoder(r.Body).Decode(&c); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "参数格式错误"})
		return
	}
	c.ID = id
	if err := h.store.UpdateCommand(&c); err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "更新命令失败"})
		return
	}
	writeJSON(w, http.StatusOK, c)
}

func (h *AdminHandler) DeleteCommand(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(r.PathValue("id"), 10, 64)
	if err != nil || id <= 0 {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "无效的命令 ID"})
		return
	}
	if err := h.store.DeleteCommand(id); err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "删除命令失败"})
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"deleted": id})
}

func (h *AdminHandler) UploadDownloadFile(w http.ResponseWriter, r *http.Request) {
	r.Body = http.MaxBytesReader(w, r.Body, maxUploadSize)
	if err := r.ParseMultipartForm(32 << 20); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "文件过大或请求格式错误"})
		return
	}
	file, header, err := r.FormFile("file")
	if err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "请选择要上传的软件包"})
		return
	}
	defer file.Close()

	category := strings.TrimSpace(r.FormValue("category"))
	category = strings.Trim(category, "/\\")
	targetDir := h.downloadsDir
	if category != "" && category != "默认" {
		if strings.Contains(category, "..") {
			writeJSON(w, http.StatusBadRequest, map[string]string{"error": "非法分类名称"})
			return
		}
		targetDir = filepath.Join(h.downloadsDir, category)
	}
	if err := os.MkdirAll(targetDir, 0755); err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "创建目录失败"})
		return
	}

	baseName := filepath.Base(header.Filename)
	lowerName := strings.ToLower(baseName)
	if lowerName == "meta.json" || strings.HasSuffix(lowerName, ".desc.txt") {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "禁止上传元数据文件 (meta.json 或 *.desc.txt)"})
		return
	}
	dstPath := filepath.Join(targetDir, baseName)
	if _, err := os.Stat(dstPath); err == nil {
		// 归档旧版本到 .archive 目录，并限制归档总空间不超过 2GB
		relPath, _ := filepath.Rel(h.downloadsDir, dstPath)
		h.archiveExistingFile(dstPath, filepath.ToSlash(relPath))
	}
	dst, err := os.Create(dstPath)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "写入文件失败"})
		return
	}
	defer dst.Close()
	if _, err := io.Copy(dst, file); err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "保存文件失败"})
		return
	}

	relPath := baseName
	if category != "" && category != "默认" {
		relPath = filepath.ToSlash(filepath.Join(category, baseName))
	}
	description := strings.TrimSpace(r.FormValue("description"))
	if description != "" {
		meta := h.loadDownloadsMeta()
		meta.Files[relPath] = description
		_ = h.saveDownloadsMeta(meta)
	}

	writeJSON(w, http.StatusOK, map[string]any{"ok": true, "name": baseName, "category": category, "relPath": relPath, "description": description})
}

func (h *AdminHandler) loadDownloadsMeta() DownloadsMeta {
	meta := DownloadsMeta{
		Categories: map[string]string{},
		Files:      map[string]string{},
	}
	b, err := os.ReadFile(filepath.Join(h.downloadsDir, "meta.json"))
	if err != nil {
		return meta
	}
	_ = json.Unmarshal(b, &meta)
	if meta.Categories == nil {
		meta.Categories = map[string]string{}
	}
	if meta.Files == nil {
		meta.Files = map[string]string{}
	}
	return meta
}

func (h *AdminHandler) saveDownloadsMeta(meta DownloadsMeta) error {
	b, err := json.MarshalIndent(meta, "", "  ")
	if err != nil {
		return err
	}
	return os.WriteFile(filepath.Join(h.downloadsDir, "meta.json"), b, 0644)
}

func (h *AdminHandler) UpdateDownloadMeta(w http.ResponseWriter, r *http.Request) {
	var meta DownloadsMeta
	if err := json.NewDecoder(r.Body).Decode(&meta); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "JSON 格式错误"})
		return
	}
	if meta.Categories == nil {
		meta.Categories = map[string]string{}
	}
	if meta.Files == nil {
		meta.Files = map[string]string{}
	}
	b, err := json.MarshalIndent(meta, "", "  ")
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "序列化失败"})
		return
	}
	if err := os.WriteFile(filepath.Join(h.downloadsDir, "meta.json"), b, 0644); err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "写入 meta.json 失败"})
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"ok": true})
}

func (h *AdminHandler) DeleteDownloadFile(w http.ResponseWriter, r *http.Request) {
	relPath := strings.TrimSpace(r.URL.Query().Get("path"))
	if relPath == "" {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "缺少文件路径"})
		return
	}
	cleanRel := filepath.Clean(filepath.FromSlash(relPath))
	if cleanRel == "." || strings.HasPrefix(cleanRel, "..") || filepath.IsAbs(cleanRel) {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "非法路径"})
		return
	}
	fullPath := filepath.Join(h.downloadsDir, cleanRel)
	absDir, _ := filepath.Abs(h.downloadsDir)
	absTarget, _ := filepath.Abs(fullPath)
	if !strings.HasPrefix(absTarget, absDir+string(filepath.Separator)) {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "非法路径"})
		return
	}
	if err := os.Remove(fullPath); err != nil && !os.IsNotExist(err) {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "删除文件失败"})
		return
	}
	_ = os.Remove(fullPath + ".desc.txt")
	meta := h.loadDownloadsMeta()
	normRel := filepath.ToSlash(cleanRel)
	if _, ok := meta.Files[normRel]; ok {
		delete(meta.Files, normRel)
		_ = h.saveDownloadsMeta(meta)
	}
	writeJSON(w, http.StatusOK, map[string]any{"deleted": relPath})
}

func (h *AdminHandler) GetWatermark(w http.ResponseWriter, r *http.Request) {
	cfg := h.store.GetWatermarkConfig()
	writeJSON(w, http.StatusOK, map[string]any{
		"config": cfg,
		"ip":     extractIP(r),
	})
}

func (h *AdminHandler) UpdateWatermark(w http.ResponseWriter, r *http.Request) {
	var cfg db.WatermarkConfig
	if err := json.NewDecoder(r.Body).Decode(&cfg); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "参数格式错误"})
		return
	}
	if err := h.store.SaveWatermarkConfig(cfg); err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "保存水印配置失败"})
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"config": h.store.GetWatermarkConfig()})
}

func (h *AdminHandler) UpdateDownloadFile(w http.ResponseWriter, r *http.Request) {
	var body struct {
		RelPath     string  `json:"relPath"`
		NewName     string  `json:"newName"`
		Description *string `json:"description"`
		Content     *string `json:"content"`
		Password    *string `json:"password"`
	}
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "请求格式错误"})
		return
	}
	cleanRel := filepath.Clean(filepath.FromSlash(strings.TrimSpace(body.RelPath)))
	if cleanRel == "." || strings.HasPrefix(cleanRel, "..") || filepath.IsAbs(cleanRel) {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "非法文件路径"})
		return
	}
	absDir, _ := filepath.Abs(h.downloadsDir)
	oldPath := filepath.Join(h.downloadsDir, cleanRel)
	absOld, err := filepath.Abs(oldPath)
	if err != nil || !strings.HasPrefix(absOld, absDir+string(filepath.Separator)) {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "非法文件路径"})
		return
	}
	if _, err := os.Stat(oldPath); err != nil {
		writeJSON(w, http.StatusNotFound, map[string]string{"error": "文件不存在"})
		return
	}

	targetRel := filepath.ToSlash(cleanRel)
	targetPath := oldPath
	if newName := strings.TrimSpace(body.NewName); newName != "" && newName != filepath.Base(oldPath) {
		baseNew := filepath.Base(newName)
		lowerNew := strings.ToLower(baseNew)
		if lowerNew == "meta.json" || strings.HasSuffix(lowerNew, ".desc.txt") {
			writeJSON(w, http.StatusBadRequest, map[string]string{"error": "禁止使用元数据文件名"})
			return
		}
		targetPath = filepath.Join(filepath.Dir(oldPath), baseNew)
		if err := os.Rename(oldPath, targetPath); err != nil {
			writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "重命名失败"})
			return
		}
		relDir := filepath.ToSlash(filepath.Dir(cleanRel))
		if relDir == "." {
			targetRel = baseNew
		} else {
			targetRel = relDir + "/" + baseNew
		}
	}

	if body.Content != nil {
		if err := os.WriteFile(targetPath, []byte(*body.Content), 0644); err != nil {
			writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "写入文件内容失败"})
			return
		}
	}

	if body.Description != nil || body.Password != nil || targetRel != filepath.ToSlash(cleanRel) {
		meta := h.loadDownloadsMeta()
		oldRel := filepath.ToSlash(cleanRel)
		if targetRel != oldRel {
			if oldDesc, ok := meta.Files[oldRel]; ok {
				delete(meta.Files, oldRel)
				meta.Files[targetRel] = oldDesc
			}
			if oldPwd, ok := meta.Passwords[oldRel]; ok {
				delete(meta.Passwords, oldRel)
				meta.Passwords[targetRel] = oldPwd
			}
		}
		if body.Description != nil {
			meta.Files[targetRel] = *body.Description
		}
		if body.Password != nil {
			if meta.Passwords == nil {
				meta.Passwords = map[string]string{}
			}
			if strings.TrimSpace(*body.Password) == "" {
				delete(meta.Passwords, targetRel)
			} else {
				meta.Passwords[targetRel] = strings.TrimSpace(*body.Password)
			}
		}
		_ = h.saveDownloadsMeta(meta)
	}

	writeJSON(w, http.StatusOK, map[string]string{"status": "ok", "relPath": targetRel})
}

func (h *AdminHandler) GetDownloadFileMeta(w http.ResponseWriter, r *http.Request) {
	rel := filepath.ToSlash(filepath.Clean(filepath.FromSlash(strings.TrimSpace(r.URL.Query().Get("path")))))
	meta := h.loadDownloadsMeta()
	writeJSON(w, http.StatusOK, map[string]string{
		"password": meta.Passwords[rel],
	})
}

func parseShareExpiresAt(raw string) (*time.Time, error) {
	s := strings.TrimSpace(raw)
	if s == "" {
		return nil, nil
	}
	if t, err := time.Parse(time.RFC3339, s); err == nil {
		return &t, nil
	}
	for _, layout := range []string{
		"2006-01-02T15:04:05",
		"2006-01-02T15:04",
		"2006-01-02 15:04:05",
		"2006-01-02 15:04",
	} {
		if t, err := time.ParseInLocation(layout, s, time.Local); err == nil {
			return &t, nil
		}
	}
	return nil, fmt.Errorf("invalid expires_at format")
}

func (h *AdminHandler) UpdateShare(w http.ResponseWriter, r *http.Request) {
	code := r.PathValue("code")
	if code == "" {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "缺少短链 code"})
		return
	}
	var body struct {
		ExtractCode  string `json:"extract_code"`
		MaxDownloads int    `json:"max_downloads"`
		ExpiresAt    string `json:"expires_at"`
	}
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "请求格式错误"})
		return
	}
	expiresAt, err := parseShareExpiresAt(body.ExpiresAt)
	if err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "到期时间格式错误"})
		return
	}
	if err := h.store.UpdateFileShare(code, body.ExtractCode, body.MaxDownloads, expiresAt); err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "更新分享失败"})
		return
	}
	writeJSON(w, http.StatusOK, map[string]string{"status": "ok"})
}

const maxArchiveTotalBytes int64 = 2 << 30 // 2 GB

func (h *AdminHandler) archiveExistingFile(srcPath, relSlash string) {
	archiveDir := filepath.Join(h.downloadsDir, ".archive", filepath.Dir(filepath.FromSlash(relSlash)))
	_ = os.MkdirAll(archiveDir, 0755)
	ts := time.Now().Format("20060102-150405")
	dstArchive := filepath.Join(archiveDir, filepath.Base(srcPath)+"."+ts)
	if err := os.Rename(srcPath, dstArchive); err != nil {
		return
	}
	h.pruneArchiveDir()
}

func (h *AdminHandler) pruneArchiveDir() {
	root := filepath.Join(h.downloadsDir, ".archive")
	type entry struct {
		path    string
		size    int64
		modTime time.Time
	}
	var files []entry
	var total int64
	_ = filepath.WalkDir(root, func(p string, d fs.DirEntry, err error) error {
		if err != nil || d.IsDir() {
			return nil
		}
		if info, err := d.Info(); err == nil {
			total += info.Size()
			files = append(files, entry{path: p, size: info.Size(), modTime: info.ModTime()})
		}
		return nil
	})
	if total <= maxArchiveTotalBytes {
		return
	}
	sort.Slice(files, func(i, j int) bool {
		return files[i].modTime.Before(files[j].modTime)
	})
	for _, f := range files {
		if total <= maxArchiveTotalBytes {
			break
		}
		if os.Remove(f.path) == nil {
			total -= f.size
		}
	}
}

func (h *AdminHandler) ListDownloadArchives(w http.ResponseWriter, r *http.Request) {
	rel := filepath.ToSlash(filepath.Clean(filepath.FromSlash(strings.TrimSpace(r.URL.Query().Get("path")))))
	if rel == "." || strings.HasPrefix(rel, "..") {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "非法路径"})
		return
	}
	archiveDir := filepath.Join(h.downloadsDir, ".archive", filepath.Dir(filepath.FromSlash(rel)))
	base := filepath.Base(rel) + "."
	entries, err := os.ReadDir(archiveDir)
	type archItem struct {
		Name    string `json:"name"`
		Size    int64  `json:"size"`
		ModTime string `json:"modTime"`
	}
	items := make([]archItem, 0)
	if err == nil {
		for _, e := range entries {
			if e.IsDir() || !strings.HasPrefix(e.Name(), base) {
				continue
			}
			if info, err := e.Info(); err == nil {
				items = append(items, archItem{
					Name:    e.Name(),
					Size:    info.Size(),
					ModTime: info.ModTime().Format("2006-01-02 15:04:05"),
				})
			}
		}
	}
	sort.Slice(items, func(i, j int) bool { return items[i].Name > items[j].Name })
	writeJSON(w, http.StatusOK, map[string]any{"items": items})
}

func (h *AdminHandler) RestoreDownloadArchive(w http.ResponseWriter, r *http.Request) {
	var body struct {
		RelPath     string `json:"relPath"`
		ArchiveName string `json:"archiveName"`
	}
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "请求格式错误"})
		return
	}
	cleanRel := filepath.Clean(filepath.FromSlash(strings.TrimSpace(body.RelPath)))
	if cleanRel == "." || strings.HasPrefix(cleanRel, "..") || filepath.IsAbs(cleanRel) {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "非法路径"})
		return
	}
	archBase := filepath.Base(strings.TrimSpace(body.ArchiveName))
	archPath := filepath.Join(h.downloadsDir, ".archive", filepath.Dir(cleanRel), archBase)
	dstPath := filepath.Join(h.downloadsDir, cleanRel)
	if _, err := os.Stat(dstPath); err == nil {
		h.archiveExistingFile(dstPath, filepath.ToSlash(cleanRel))
	}
	if err := os.Rename(archPath, dstPath); err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "恢复归档失败"})
		return
	}
	writeJSON(w, http.StatusOK, map[string]string{"status": "ok"})
}

func (h *AdminHandler) UpdateDownloadCategory(w http.ResponseWriter, r *http.Request) {
	var body struct {
		Category    string `json:"category"`
		Description string `json:"description"`
	}
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "请求格式错误"})
		return
	}
	cat := strings.TrimSpace(body.Category)
	if cat == "" {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "分类名称不能为空"})
		return
	}
	meta := h.loadDownloadsMeta()
	meta.Categories[cat] = body.Description
	if err := h.saveDownloadsMeta(meta); err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "保存分类说明失败"})
		return
	}
	writeJSON(w, http.StatusOK, map[string]string{"status": "ok"})
}
