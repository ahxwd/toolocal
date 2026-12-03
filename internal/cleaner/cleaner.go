package cleaner

import (
	"log"
	"os"
	"path/filepath"
	"time"

	"toolocal/internal/db"
)

func Start(store *db.Store, uploadDir string, interval time.Duration) {
	ticker := time.NewTicker(interval)
	go func() {
		for range ticker.C {
			cleanOnce(store, uploadDir)
		}
	}()
}

func cleanOnce(store *db.Store, uploadDir string) {
	items, err := store.ListExpiredOrExhausted()
	if err != nil {
		log.Printf("[cleaner] list expired error: %v", err)
		return
	}
	for _, item := range items {
		filePath := filepath.Join(uploadDir, item.StorageName)
		if err := os.Remove(filePath); err != nil && !os.IsNotExist(err) {
			log.Printf("[cleaner] remove file %s error: %v", filePath, err)
			continue
		}
		if err := store.DeleteByID(item.ID); err != nil {
			log.Printf("[cleaner] delete db record %d error: %v", item.ID, err)
			continue
		}
		log.Printf("[cleaner] cleaned expired share: code=%s name=%s", item.Code, item.OriginalName)
	}
}
