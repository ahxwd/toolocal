package config

import (
	"os"
	"path/filepath"
	"testing"
)

func TestLoadConfig(t *testing.T) {
	tmp := filepath.Join(t.TempDir(), "config.yaml")
	yaml := `
# comment
port: 9090
base_path: /tools/
downloads_dir: /tmp/dl
share_code_length: 3
share_kdf_iterations: 15000
allow_ips:
  - 192.168.1.100
  - 172.16.0.0/12
upload_allow_ips:
  - 127.0.0.1
  - 10.0.0.0/8
access_log:
  enabled: false
  file: /tmp/access.log
  retention_days: 7
  max_size_mb: 50
`
	if err := os.WriteFile(tmp, []byte(yaml), 0644); err != nil {
		t.Fatal(err)
	}
	cfg := Load(tmp)
	if cfg.Port != 9090 {
		t.Fatalf("expected Port 9090, got %d", cfg.Port)
	}
	if cfg.BasePath != "/tools" {
		t.Fatalf("expected BasePath /tools, got %q", cfg.BasePath)
	}
	if cfg.DownloadsDir != "/tmp/dl" {
		t.Fatalf("expected /tmp/dl, got %s", cfg.DownloadsDir)
	}
	if cfg.ShareCodeLength != 3 {
		t.Fatalf("expected ShareCodeLength 3, got %d", cfg.ShareCodeLength)
	}
	if cfg.ShareKDFIterations != 15000 {
		t.Fatalf("expected ShareKDFIterations 15000, got %d", cfg.ShareKDFIterations)
	}
	if len(cfg.UploadAllowIPs) != 2 || cfg.UploadAllowIPs[1] != "10.0.0.0/8" {
		t.Fatalf("unexpected UploadAllowIPs: %v", cfg.UploadAllowIPs)
	}
	if len(cfg.AllowIPs) != 2 || cfg.AllowIPs[0] != "192.168.1.100" || cfg.AllowIPs[1] != "172.16.0.0/12" {
		t.Fatalf("unexpected AllowIPs: %v", cfg.AllowIPs)
	}
	if cfg.AccessLog.Enabled || cfg.AccessLog.RetentionDays != 7 || cfg.AccessLog.MaxSizeMB != 50 {
		t.Fatalf("unexpected AccessLog: %+v", cfg.AccessLog)
	}
}

func TestNormalizeBasePath(t *testing.T) {
	cases := map[string]string{
		"":         "",
		"/":        "",
		"  /  ":    "",
		"tools":    "/tools",
		"/tools":   "/tools",
		"/tools/":  "/tools",
		"/a/b/c/":  "/a/b/c",
		" a/b ":    "/a/b",
	}
	for in, want := range cases {
		if got := NormalizeBasePath(in); got != want {
			t.Errorf("NormalizeBasePath(%q) = %q, want %q", in, got, want)
		}
	}
}
