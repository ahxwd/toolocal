package logger

import (
	"os"
	"path/filepath"
	"testing"
)

func TestRotatingLoggerWrite(t *testing.T) {
	logFile := filepath.Join(t.TempDir(), "test.log")
	rl := NewRotatingLogger(logFile, 100, 30)
	rl.WriteLine([]byte(`{"msg":"hello"}`))

	data, err := os.ReadFile(logFile)
	if err != nil {
		t.Fatal(err)
	}
	if string(data) != "{\"msg\":\"hello\"}\n" {
		t.Fatalf("unexpected log content: %q", string(data))
	}
}
