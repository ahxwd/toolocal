package handler

import (
	"encoding/json"
	"net/http"
	"net/url"
	"os"
	"path/filepath"
	"sort"
	"strings"
	"time"
)

type DownloadItem struct {
	Name    string `json:"name"`
	Size    int64  `json:"size"`
	ModTime string `json:"modTime"`
	URL     string `json:"url"`
}

type DownloadsHandler struct {
	dir string
}

func NewDownloadsHandler(dir string) *DownloadsHandler {
	_ = os.MkdirAll(dir, 0755)
	return &DownloadsHandler{dir: dir}
}

func (h *DownloadsHandler) List(w http.ResponseWriter, r *http.Request) {
	entries, err := os.ReadDir(h.dir)
	if err != nil {
		http.Error(w, "读取工具目录失败", http.StatusInternalServerError)
		return
	}

	items := make([]DownloadItem, 0, len(entries))
	for _, e := range entries {
		if e.IsDir() || strings.HasPrefix(e.Name(), ".") {
			continue
		}
		info, err := e.Info()
		if err != nil {
			continue
		}
		items = append(items, DownloadItem{
			Name:    e.Name(),
			Size:    info.Size(),
			ModTime: info.ModTime().Format(time.DateTime),
			URL:     "/downloads/" + url.PathEscape(e.Name()),
		})
	}

	sort.Slice(items, func(i, j int) bool {
		return items[i].ModTime > items[j].ModTime
	})

	w.Header().Set("Content-Type", "application/json")
	_ = json.NewEncoder(w).Encode(map[string]any{
		"dir":   h.dir,
		"items": items,
	})
}

func (h *DownloadsHandler) Download(w http.ResponseWriter, r *http.Request) {
	name := filepath.Base(r.PathValue("name"))
	if name == "" || name == "." || name == ".." {
		http.NotFound(w, r)
		return
	}
	fullPath := filepath.Join(h.dir, name)
	info, err := os.Stat(fullPath)
	if err != nil || info.IsDir() {
		http.NotFound(w, r)
		return
	}
	w.Header().Set("Content-Disposition", `attachment; filename="`+name+`"`)
	http.ServeFile(w, r, fullPath)
}
