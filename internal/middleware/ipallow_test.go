package middleware

import (
	"net/http"
	"net/http/httptest"
	"testing"
)

func TestIPAllowlist(t *testing.T) {
	okHandler := http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusOK)
	})

	t.Run("empty allowlist allows all", func(t *testing.T) {
		h := IPAllowlist(nil, okHandler)
		req := httptest.NewRequest(http.MethodGet, "/", nil)
		req.RemoteAddr = "1.2.3.4:12345"
		rec := httptest.NewRecorder()
		h.ServeHTTP(rec, req)
		if rec.Code != http.StatusOK {
			t.Fatalf("expected 200, got %d", rec.Code)
		}
	})

	t.Run("exact IP and CIDR", func(t *testing.T) {
		SetTrustedProxies([]string{"127.0.0.1", "10.0.0.1"})
		defer SetTrustedProxies(nil)
		h := IPAllowlist([]string{"127.0.0.1", "192.168.1.0/24"}, okHandler)

		cases := []struct {
			remoteAddr string
			xff        string
			wantCode   int
		}{
			{"127.0.0.1:1000", "", http.StatusOK},
			{"192.168.1.55:1000", "", http.StatusOK},
			{"10.0.0.1:1000", "", http.StatusForbidden},
			{"10.0.0.1:1000", "192.168.1.99, 10.0.0.1", http.StatusOK},
			{"127.0.0.1:1000", "8.8.8.8", http.StatusForbidden},
		}

		for _, tc := range cases {
			req := httptest.NewRequest(http.MethodGet, "/", nil)
			req.RemoteAddr = tc.remoteAddr
			if tc.xff != "" {
				req.Header.Set("X-Forwarded-For", tc.xff)
			}
			rec := httptest.NewRecorder()
			h.ServeHTTP(rec, req)
			if rec.Code != tc.wantCode {
				t.Fatalf("remote=%s xff=%s: expected %d, got %d", tc.remoteAddr, tc.xff, tc.wantCode, rec.Code)
			}
		}
	})
}
