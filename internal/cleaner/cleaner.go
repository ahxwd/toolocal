package cleaner

import (
	"compress/gzip"
	"io"
	"log"
	"os"
	"path/filepath"
	"sort"
	"time"

	"toolocal/internal/db"
)

func Start(store *db.Store, uploadDir string, interval time.Duration, archiveDays, deleteDays, maxDiskMB int) {
	ticker := time.NewTicker(interval)
	go func() {
		for range ticker.C {
			cleanOnce(store, uploadDir, archiveDays, deleteDays, maxDiskMB)
		}
	}()
}

func cleanOnce(store *db.Store, uploadDir string, archiveDays, deleteDays, maxDiskMB int) {
	// Mark expired/exhausted shares in DB without deleting records or files immediately
	if expired, err := store.ListExpiredOrExhausted(); err == nil {
		for _, item := range expired {
			_ = store.DeleteByID(item.ID)
		}
	}

	items, err := store.ListFileShares()
	if err != nil {
		log.Printf("[cleaner] list shares error: %v", err)
		return
	}

	now := time.Now()
	protected := make(map[string]bool)
	for _, item := range items {
		if item.ExpiresAt == nil {
			protected[item.StorageName] = true
			protected[item.StorageName+".gz"] = true
			continue
		}
		filePath := filepath.Join(uploadDir, item.StorageName)
		gzPath := filePath + ".gz"
		age := now.Sub(item.CreatedAt)

		if deleteDays > 0 && age > time.Duration(deleteDays)*24*time.Hour {
			_ = os.Remove(filePath)
			_ = os.Remove(gzPath)
			continue
		}

		if archiveDays > 0 && age > time.Duration(archiveDays)*24*time.Hour {
			if _, err := os.Stat(filePath); err == nil {
				if _, err := os.Stat(gzPath); os.IsNotExist(err) {
					if err := gzipFile(filePath, gzPath); err == nil {
						_ = os.Remove(filePath)
						log.Printf("[cleaner] archived share: code=%s name=%s", item.Code, item.OriginalName)
					}
				}
			}
		}
	}

	if maxDiskMB > 0 {
		enforceMaxDisk(uploadDir, int64(maxDiskMB)*1024*1024, protected)
	}
}

func gzipFile(src, dst string) error {
	in, err := os.Open(src)
	if err != nil {
		return err
	}
	defer in.Close()

	out, err := os.Create(dst)
	if err != nil {
		return err
	}
	defer out.Close()

	gw := gzip.NewWriter(out)
	if _, err := io.Copy(gw, in); err != nil {
		gw.Close()
		_ = os.Remove(dst)
		return err
	}
	return gw.Close()
}

func enforceMaxDisk(dir string, maxBytes int64, protected map[string]bool) {
	entries, err := os.ReadDir(dir)
	if err != nil {
		return
	}
	type fileInfo struct {
		path    string
		name    string
		size    int64
		modTime time.Time
	}
	var files []fileInfo
	var total int64
	for _, e := range entries {
		if e.IsDir() {
			continue
		}
		info, err := e.Info()
		if err != nil {
			continue
		}
		total += info.Size()
		if protected[e.Name()] {
			continue
		}
		files = append(files, fileInfo{
			path:    filepath.Join(dir, e.Name()),
			name:    e.Name(),
			size:    info.Size(),
			modTime: info.ModTime(),
		})
	}
	if total <= maxBytes {
		return
	}
	sort.Slice(files, func(i, j int) bool {
		return files[i].modTime.Before(files[j].modTime)
	})
	for _, f := range files {
		if total <= maxBytes {
			break
		}
		if err := os.Remove(f.path); err == nil {
			total -= f.size
			log.Printf("[cleaner] removed oldest file for disk limit: %s", f.path)
		}
	}
}
