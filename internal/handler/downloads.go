package handler

import (
	"crypto/subtle"
	"encoding/json"
	"io/fs"
	"net/http"
	"net/url"
	"os"
	"path/filepath"
	"sort"
	"strconv"
	"strings"
	"sync"
	"time"
)

type DownloadsMeta struct {
	Categories map[string]string `json:"categories"`
	Files      map[string]string `json:"files"`
	Passwords  map[string]string `json:"passwords,omitempty"`
}

type DownloadCategory struct {
	Name        string `json:"name"`
	Description string `json:"description"`
	Count       int    `json:"count"`
}

type DownloadItem struct {
	Name        string `json:"name"`
	RelPath     string `json:"relPath"`
	Category    string `json:"category"`
	Description string `json:"description"`
	Size        int64  `json:"size"`
	ModTime     string `json:"modTime"`
	URL         string `json:"url"`
	HasPassword bool   `json:"has_password"`
}

type DownloadsHandler struct {
	dir        string
	mu         sync.RWMutex
	cachedAt   time.Time
	cachedList []DownloadItem
	cachedCats []DownloadCategory
}

func NewDownloadsHandler(dir string) *DownloadsHandler {
	_ = os.MkdirAll(dir, 0755)
	metaPath := filepath.Join(dir, "meta.json")
	if _, err := os.Stat(metaPath); os.IsNotExist(err) {
		sample := DownloadsMeta{
			Categories: map[string]string{
				"开发工具": "常用 IDE、编译器与调试工具",
				"运维工具": "SSH 客户端、监控与网络排查工具",
			},
			Files: map[string]string{
				"开发工具/example.zip": "示例说明：可在此配置对应文件的功能描述与版本说明",
			},
		}
		if b, err := json.MarshalIndent(sample, "", "  "); err == nil {
			_ = os.WriteFile(metaPath, b, 0644)
		}
	}
	return &DownloadsHandler{dir: dir}
}

func (h *DownloadsHandler) loadMeta() DownloadsMeta {
	meta := DownloadsMeta{
		Categories: map[string]string{},
		Files:      map[string]string{},
	}
	b, err := os.ReadFile(filepath.Join(h.dir, "meta.json"))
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
	if meta.Passwords == nil {
		meta.Passwords = map[string]string{}
	}
	return meta
}

func (h *DownloadsHandler) getDownloads() ([]DownloadItem, []DownloadCategory) {
	h.mu.RLock()
	if time.Since(h.cachedAt) < 10*time.Second && h.cachedList != nil {
		items := h.cachedList
		cats := h.cachedCats
		h.mu.RUnlock()
		return items, cats
	}
	h.mu.RUnlock()

	meta := h.loadMeta()
	items := make([]DownloadItem, 0)
	catCount := map[string]int{}

	_ = filepath.WalkDir(h.dir, func(path string, d fs.DirEntry, err error) error {
		if err != nil {
			return nil
		}
		name := d.Name()
		if strings.HasPrefix(name, ".") {
			if d.IsDir() && path != h.dir {
				return filepath.SkipDir
			}
			return nil
		}
		if d.IsDir() {
			if d.Name() == ".archive" {
				return fs.SkipDir
			}
			return nil
		}
		if name == "meta.json" || strings.HasSuffix(name, ".desc.txt") {
			return nil
		}

		rel, err := filepath.Rel(h.dir, path)
		if err != nil {
			return nil
		}
		relSlash := filepath.ToSlash(rel)

		info, err := d.Info()
		if err != nil {
			return nil
		}

		category := "默认"
		if idx := strings.Index(relSlash, "/"); idx > 0 {
			category = relSlash[:idx]
		}

		desc := meta.Files[relSlash]
		if desc == "" {
			desc = meta.Files[name]
		}
		if desc == "" {
			if b, err := os.ReadFile(path + ".desc.txt"); err == nil {
				desc = strings.TrimSpace(string(b))
			}
		}

		parts := strings.Split(relSlash, "/")
		for i, p := range parts {
			parts[i] = url.PathEscape(p)
		}

		items = append(items, DownloadItem{
			Name:        name,
			RelPath:     relSlash,
			Category:    category,
			Description: desc,
			Size:        info.Size(),
			ModTime:     info.ModTime().Format(time.DateTime),
			URL:         "downloads/" + strings.Join(parts, "/"),
			HasPassword: meta.Passwords[relSlash] != "",
		})
		catCount[category]++
		return nil
	})
	sort.Slice(items, func(i, j int) bool {
		if items[i].Category != items[j].Category {
			if items[i].Category == "默认" {
				return false
			}
			if items[j].Category == "默认" {
				return true
			}
			return items[i].Category < items[j].Category
		}
		return items[i].ModTime > items[j].ModTime
	})

	categories := make([]DownloadCategory, 0, len(catCount))
	for cat, cnt := range catCount {
		categories = append(categories, DownloadCategory{
			Name:        cat,
			Description: meta.Categories[cat],
			Count:       cnt,
		})
	}
	sort.Slice(categories, func(i, j int) bool {
		if categories[i].Name == "默认" {
			return false
		}
		if categories[j].Name == "默认" {
			return true
		}
		return categories[i].Name < categories[j].Name
	})

	h.mu.Lock()
	h.cachedList = items
	h.cachedCats = categories
	h.cachedAt = time.Now()
	h.mu.Unlock()

	return items, categories
}

func (h *DownloadsHandler) List(w http.ResponseWriter, r *http.Request) {
	items, categories := h.getDownloads()
	w.Header().Set("Cache-Control", "private, max-age=5")

	catFilter := strings.TrimSpace(r.URL.Query().Get("cat"))
	qFilter := strings.ToLower(strings.TrimSpace(r.URL.Query().Get("q")))
	if (catFilter != "" && catFilter != "all") || qFilter != "" {
		filtered := make([]DownloadItem, 0, len(items))
		for _, it := range items {
			if catFilter != "" && catFilter != "all" && it.Category != catFilter {
				continue
			}
			if qFilter != "" {
				hay := strings.ToLower(it.Name + " " + it.RelPath + " " + it.Category + " " + it.Description)
				if !strings.Contains(hay, qFilter) {
					continue
				}
			}
			filtered = append(filtered, it)
		}
		items = filtered
	}

	total := len(items)
	page, _ := strconv.Atoi(r.URL.Query().Get("page"))
	pageSize, _ := strconv.Atoi(r.URL.Query().Get("page_size"))
	if page > 0 && pageSize > 0 {
		start := (page - 1) * pageSize
		if start > total {
			start = total
		}
		end := start + pageSize
		if end > total {
			end = total
		}
		items = items[start:end]
	}

	w.Header().Set("Content-Type", "application/json")
	_ = json.NewEncoder(w).Encode(map[string]any{
		"dir":        h.dir,
		"categories": categories,
		"items":      items,
		"total":      total,
		"page":       page,
		"page_size":  pageSize,
	})
}

func (h *DownloadsHandler) Download(w http.ResponseWriter, r *http.Request) {
	reqPath := r.PathValue("path")
	if reqPath == "" {
		http.NotFound(w, r)
		return
	}
	cleanRel := filepath.Clean(filepath.FromSlash(reqPath))
	if cleanRel == "." || strings.HasPrefix(cleanRel, "..") || filepath.IsAbs(cleanRel) {
		http.NotFound(w, r)
		return
	}
	fullPath := filepath.Join(h.dir, cleanRel)
	absDir, err1 := filepath.Abs(h.dir)
	absTarget, err2 := filepath.Abs(fullPath)
	if err1 != nil || err2 != nil || !strings.HasPrefix(absTarget, absDir+string(filepath.Separator)) {
		http.NotFound(w, r)
		return
	}

	info, err := os.Stat(fullPath)
	if err != nil || info.IsDir() {
		http.NotFound(w, r)
		return
	}

	meta := h.loadMeta()
	relSlash := filepath.ToSlash(cleanRel)
	if expectedPwd := meta.Passwords[relSlash]; expectedPwd != "" {
		provided := r.URL.Query().Get("pwd")
		if provided == "" {
			provided = r.Header.Get("X-Download-Password")
		}
		if subtle.ConstantTimeCompare([]byte(provided), []byte(expectedPwd)) != 1 {
			writeJSON(w, http.StatusUnauthorized, map[string]string{"error": "需要阅读/下载密码"})
			return
		}
	}

	if r.URL.Query().Get("inline") == "1" {
		w.Header().Set("Content-Disposition", `inline; filename="`+filepath.Base(fullPath)+`"`)
	} else {
		w.Header().Set("Content-Disposition", `attachment; filename="`+filepath.Base(fullPath)+`"`)
	}
	http.ServeFile(w, r, fullPath)
}
