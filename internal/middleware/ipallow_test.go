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

	t.Run("spoofing and bypass prevention", func(t *testing.T) {
		SetTrustedProxies([]string{"127.0.0.1", "::1"})
		defer SetTrustedProxies(nil)
		h := IPAllowlist([]string{"127.0.0.1", "::1", "192.168.1.0/24"}, okHandler)

		cases := []struct {
			name       string
			remoteAddr string
			xff        string
			xrip       string
			wantCode   int
		}{
			{"untrusted direct IP", "8.8.8.8:1234", "", "", http.StatusForbidden},
			{"untrusted spoofing XFF", "8.8.8.8:1234", "127.0.0.1", "", http.StatusForbidden},
			{"untrusted spoofing X-Real-IP", "8.8.8.8:1234", "", "127.0.0.1", http.StatusForbidden},
			{"trusted proxy multi-hop XFF spoofed left", "127.0.0.1:1234", "127.0.0.1, 8.8.8.8", "", http.StatusForbidden},
			{"trusted proxy valid client in XFF", "127.0.0.1:1234", "8.8.8.8, 192.168.1.10", "", http.StatusOK},
			{"trusted proxy invalid XFF falls back", "127.0.0.1:1234", "not-an-ip, 8.8.8.8", "", http.StatusForbidden},
			{"IPv6 loopback allowed", "[::1]:1234", "", "", http.StatusOK},
		}

		for _, tc := range cases {
			req := httptest.NewRequest(http.MethodGet, "/", nil)
			req.RemoteAddr = tc.remoteAddr
			if tc.xff != "" {
				req.Header.Set("X-Forwarded-For", tc.xff)
			}
			if tc.xrip != "" {
				req.Header.Set("X-Real-IP", tc.xrip)
			}
			rec := httptest.NewRecorder()
			h.ServeHTTP(rec, req)
			if rec.Code != tc.wantCode {
				t.Fatalf("%s: expected %d, got %d", tc.name, tc.wantCode, rec.Code)
			}
		}
	})

	t.Run("AdminIPAllowlist defaults to loopback", func(t *testing.T) {
		SetTrustedProxies(nil)
		h := AdminIPAllowlist(nil, okHandler)

		req := httptest.NewRequest(http.MethodGet, "/api/admin/ping", nil)
		req.RemoteAddr = "192.168.1.50:1234"
		rec := httptest.NewRecorder()
		h.ServeHTTP(rec, req)
		if rec.Code != http.StatusForbidden {
			t.Fatalf("expected 403 for non-loopback on empty admin_allow_ips, got %d", rec.Code)
		}

		req2 := httptest.NewRequest(http.MethodGet, "/api/admin/ping", nil)
		req2.RemoteAddr = "127.0.0.1:1234"
		rec2 := httptest.NewRecorder()
		h.ServeHTTP(rec2, req2)
		if rec2.Code != http.StatusOK {
			t.Fatalf("expected 200 for loopback on empty admin_allow_ips, got %d", rec2.Code)
		}
	})

	t.Run("AdminIPAllowlist CIDR and spoofing prevention", func(t *testing.T) {
		SetTrustedProxies([]string{"127.0.0.1"})
		defer SetTrustedProxies(nil)
		h := AdminIPAllowlist([]string{"10.10.0.0/16"}, okHandler)

		cases := []struct {
			name       string
			remoteAddr string
			xff        string
			wantCode   int
		}{
			{"direct allowed CIDR", "10.10.5.8:1234", "", http.StatusOK},
			{"direct disallowed IP", "192.168.1.50:1234", "", http.StatusForbidden},
			{"untrusted spoofing XFF", "8.8.8.8:1234", "10.10.0.5", http.StatusForbidden},
			{"trusted proxy valid XFF", "127.0.0.1:1234", "10.10.0.5", http.StatusOK},
			{"trusted proxy multi-hop spoofed XFF", "127.0.0.1:1234", "10.10.0.5, 8.8.8.8", http.StatusForbidden},
		}

		for _, tc := range cases {
			req := httptest.NewRequest(http.MethodGet, "/api/admin/ping", nil)
			req.RemoteAddr = tc.remoteAddr
			if tc.xff != "" {
				req.Header.Set("X-Forwarded-For", tc.xff)
			}
			rec := httptest.NewRecorder()
			h.ServeHTTP(rec, req)
			if rec.Code != tc.wantCode {
				t.Fatalf("%s: expected %d, got %d", tc.name, tc.wantCode, rec.Code)
			}
		}
	})
}
