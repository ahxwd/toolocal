package config

import (
	"bufio"
	"os"
	"strconv"
	"strings"
)

type LogConfig struct {
	Enabled       bool   `json:"enabled"`
	File          string `json:"file"`
	RetentionDays int    `json:"retention_days"`
	MaxSizeMB     int    `json:"max_size_mb"`
}

type WatermarkConfig struct {
	Enabled    bool    `json:"enabled"`
	TextPrefix string  `json:"text_prefix"`
	Opacity    float64 `json:"opacity"`
	FontSize   int     `json:"font_size"`
	ShowTime   bool    `json:"show_time"`
}

type Config struct {
	Port               int             `json:"port"`
	BasePath           string          `json:"base_path"`
	DownloadsDir       string          `json:"downloads_dir"`
	ShareCodeLength    int             `json:"share_code_length"`
	ShareKDFIterations int             `json:"share_kdf_iterations"`
	ShareArchiveDays   int             `json:"share_archive_days"`
	ShareDeleteDays    int             `json:"share_delete_days"`
	ShareMaxDiskMB     int             `json:"share_max_disk_mb"`
	UploadAllowIPs     []string        `json:"upload_allow_ips"`
	AllowIPs           []string        `json:"allow_ips"`
	AdminAllowIPs      []string        `json:"admin_allow_ips"`
	TrustedProxies     []string        `json:"trusted_proxies"`
	AuthEnabled           bool            `json:"auth_enabled"`
	AnnouncementMaxLength int             `json:"announcement_max_length"`
	AccessPassword     string          `json:"access_password"`
	ListMode           string          `json:"list_mode"`
	PageSize           int             `json:"page_size"`
	SiteName           string          `json:"site_name"`
	SiteDescription    string          `json:"site_description"`
	Timezone           string          `json:"timezone"`
	AccessLog          LogConfig       `json:"access_log"`
	ShareLog           LogConfig       `json:"share_log"`
	Watermark          WatermarkConfig `json:"watermark"`
}

func Default() *Config {
	return &Config{
		Port:               8080,
		DownloadsDir:       "./data/downloads",
		ShareCodeLength:    4,
		ShareKDFIterations: 10000,
		ShareArchiveDays:   90,
		ShareDeleteDays:    180,
		ShareMaxDiskMB:     0,
		UploadAllowIPs:     []string{},
		AllowIPs:           []string{},
		AdminAllowIPs:      []string{},
		TrustedProxies:     []string{"127.0.0.1", "::1"},
		AuthEnabled:           false,
		AnnouncementMaxLength: 500,
		AccessPassword:     "toolocal",
		ListMode:           "pagination",
		PageSize:           20,
		SiteName:           "TooLocal",
		SiteDescription:    "内网效率工具箱",
		Timezone:           "Asia/Shanghai",
		AccessLog: LogConfig{
			Enabled:       true,
			File:          "./logs/access.log",
			RetentionDays: 30,
			MaxSizeMB:     100,
		},
		ShareLog: LogConfig{
			Enabled:       true,
			File:          "./logs/share.log",
			RetentionDays: 90,
			MaxSizeMB:     100,
		},
		Watermark: WatermarkConfig{
			Enabled:    false,
			TextPrefix: "TooLocal",
			Opacity:    0.08,
			FontSize:   14,
			ShowTime:   false,
		},
	}
}

func Load(path string) *Config {
	cfg := Default()
	f, err := os.Open(path)
	if err != nil {
		return cfg
	}
	defer f.Close()

	var section string
	scanner := bufio.NewScanner(f)
	for scanner.Scan() {
		line := scanner.Text()
		if idx := strings.Index(line, "#"); idx >= 0 {
			line = line[:idx]
		}
		trimmed := strings.TrimSpace(line)
		if trimmed == "" {
			continue
		}

		isIndented := strings.HasPrefix(line, " ") || strings.HasPrefix(line, "\t")
		if strings.HasPrefix(trimmed, "- ") && (section == "upload_allow_ips" || section == "allow_ips" || section == "admin_allow_ips" || section == "trusted_proxies") {
			val := strings.TrimSpace(strings.TrimPrefix(trimmed, "- "))
			val = strings.Trim(val, `"'`)
			if val != "" {
				switch section {
				case "upload_allow_ips":
					cfg.UploadAllowIPs = append(cfg.UploadAllowIPs, val)
				case "allow_ips":
					cfg.AllowIPs = append(cfg.AllowIPs, val)
				case "admin_allow_ips":
					cfg.AdminAllowIPs = append(cfg.AdminAllowIPs, val)
				case "trusted_proxies":
					cfg.TrustedProxies = append(cfg.TrustedProxies, val)
				}
			}
			continue
		}

		parts := strings.SplitN(trimmed, ":", 2)
		if len(parts) != 2 {
			continue
		}
		key := strings.TrimSpace(parts[0])
		val := strings.TrimSpace(parts[1])
		val = strings.Trim(val, `"'`)

		if !isIndented && val == "" {
			section = key
			continue
		}
		switch key {
		case "auth_enabled":
			cfg.AuthEnabled = val == "true" || val == "1"
		case "announcement_max_length":
			if n, err := strconv.Atoi(val); err == nil && n >= 50 {
				cfg.AnnouncementMaxLength = n
			}
		case "access_password":
			if val != "" {
				cfg.AccessPassword = val
			}
		case "list_mode":
			if val == "lazy" || val == "pagination" {
				cfg.ListMode = val
			}
		case "page_size":
			if n, err := strconv.Atoi(val); err == nil && n >= 5 && n <= 200 {
				cfg.PageSize = n
			}
		case "site_name":
			if val != "" {
				cfg.SiteName = val
			}
		case "site_description":
			if val != "" {
				cfg.SiteDescription = val
			}
		case "timezone":
			if val != "" {
				cfg.Timezone = val
			}
		}
		if !isIndented {
			section = ""
		}

		switch section {
		case "":
			if key == "port" {
				if n, err := strconv.Atoi(val); err == nil && n > 0 && n <= 65535 {
					cfg.Port = n
				}
			} else if key == "base_path" {
				cfg.BasePath = NormalizeBasePath(val)
			} else if key == "downloads_dir" && val != "" {
				cfg.DownloadsDir = val
			} else if key == "share_code_length" {
				if n, err := strconv.Atoi(val); err == nil && n >= 2 && n <= 32 {
					cfg.ShareCodeLength = n
				}
			} else if key == "share_kdf_iterations" {
				if n, err := strconv.Atoi(val); err == nil && n >= 1000 {
					cfg.ShareKDFIterations = n
				}
			} else if key == "share_archive_days" {
				if n, err := strconv.Atoi(val); err == nil && n >= 0 {
					cfg.ShareArchiveDays = n
				}
			} else if key == "share_delete_days" {
				if n, err := strconv.Atoi(val); err == nil && n >= 0 {
					cfg.ShareDeleteDays = n
				}
			} else if key == "share_max_disk_mb" {
				if n, err := strconv.Atoi(val); err == nil && n >= 0 {
					cfg.ShareMaxDiskMB = n
				}
			}
		case "access_log":
			applyLogField(&cfg.AccessLog, key, val)
		case "share_log":
			applyLogField(&cfg.ShareLog, key, val)
		case "watermark":
			applyWatermarkField(&cfg.Watermark, key, val)
		}
	}
	return cfg
}

// NormalizeBasePath normalizes a URL mount subpath (e.g. "tools/" -> "/tools", "/" -> "").
func NormalizeBasePath(p string) string {
	p = strings.TrimSpace(p)
	p = strings.TrimRight(p, "/")
	if p == "" {
		return ""
	}
	if !strings.HasPrefix(p, "/") {
		p = "/" + p
	}
	return p
}

func applyLogField(lc *LogConfig, key, val string) {
	switch key {
	case "enabled":
		lc.Enabled = val == "true"
	case "file":
		if val != "" {
			lc.File = val
		}
	case "retention_days":
		if n, err := strconv.Atoi(val); err == nil && n > 0 {
			lc.RetentionDays = n
		}
	case "max_size_mb":
		if n, err := strconv.Atoi(val); err == nil && n > 0 {
			lc.MaxSizeMB = n
		}
	}
}

func applyWatermarkField(wc *WatermarkConfig, key, val string) {
	switch key {
	case "enabled":
		wc.Enabled = val == "true"
	case "text_prefix":
		wc.TextPrefix = val
	case "opacity":
		if f, err := strconv.ParseFloat(val, 64); err == nil && f > 0 && f <= 1 {
			wc.Opacity = f
		}
	case "font_size":
		if n, err := strconv.Atoi(val); err == nil && n >= 10 && n <= 48 {
			wc.FontSize = n
		}
	case "show_time":
		wc.ShowTime = val == "true"
	}
}

// UpdateAllowIPs updates the top-level allow_ips list in config.yaml while preserving comments and other settings.
func UpdateAllowIPs(path string, allowIPs []string) error {
	if path == "" {
		return nil
	}
	b, err := os.ReadFile(path)
	if err != nil {
		return err
	}
	lines := strings.Split(string(b), "\n")
	var out []string
	inAllowIPs := false
	replaced := false

	appendBlock := func() {
		out = append(out, "allow_ips:")
		for _, ip := range allowIPs {
			ip = strings.TrimSpace(ip)
			if ip != "" {
				out = append(out, "  - "+ip)
			}
		}
		replaced = true
	}

	for _, line := range lines {
		trimmed := strings.TrimSpace(line)
		isIndented := strings.HasPrefix(line, " ") || strings.HasPrefix(line, "\t")
		if inAllowIPs {
			if trimmed == "" || strings.HasPrefix(trimmed, "#") || (isIndented && strings.HasPrefix(trimmed, "- ")) {
				continue
			}
			inAllowIPs = false
		}
		if !isIndented && strings.HasPrefix(trimmed, "allow_ips:") {
			inAllowIPs = true
			appendBlock()
			continue
		}
		out = append(out, line)
	}
	if !replaced {
		appendBlock()
	}
	return os.WriteFile(path, []byte(strings.Join(out, "\n")), 0644)
}
