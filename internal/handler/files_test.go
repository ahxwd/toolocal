package handler

import "testing"

func TestIsIPAllowed(t *testing.T) {
	if !isIPAllowed("192.168.1.50", nil) {
		t.Fatal("empty allowList should allow all IPs")
	}
	allow := []string{"127.0.0.1", "192.168.10.0/24"}
	if !isIPAllowed("127.0.0.1", allow) {
		t.Fatal("exact IP should be allowed")
	}
	if !isIPAllowed("192.168.10.42", allow) {
		t.Fatal("CIDR IP should be allowed")
	}
	if isIPAllowed("192.168.11.42", allow) {
		t.Fatal("outside CIDR IP should be denied")
	}
}

func TestRandomShortCode(t *testing.T) {
	c3 := randomShortCode(3)
	if len(c3) != 3 {
		t.Fatalf("expected length 3, got %d (%s)", len(c3), c3)
	}
	c6 := randomShortCode(6)
	if len(c6) != 6 {
		t.Fatalf("expected length 6, got %d (%s)", len(c6), c6)
	}
}
