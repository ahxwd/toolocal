package middleware

import (
	"net"
	"net/http"
	"strings"
)

// IPAllowlist restricts access to clients whose IP matches allowIPs (exact IP or CIDR).
// An empty allowIPs list allows all IPs.
func IPAllowlist(allowIPs []string, next http.Handler) http.Handler {
	if len(allowIPs) == 0 {
		return next
	}

	var exactIPs []string
	var cidrs []*net.IPNet
	for _, rule := range allowIPs {
		rule = strings.TrimSpace(rule)
		if rule == "" {
			continue
		}
		if strings.Contains(rule, "/") {
			if _, cidr, err := net.ParseCIDR(rule); err == nil {
				cidrs = append(cidrs, cidr)
			}
		} else {
			exactIPs = append(exactIPs, rule)
		}
	}

	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		ipStr := clientIP(r)
		if !isAllowed(ipStr, exactIPs, cidrs) {
			http.Error(w, "403 Forbidden: IP not allowed", http.StatusForbidden)
			return
		}
		next.ServeHTTP(w, r)
	})
}

// AdminIPAllowlist restricts access to admin endpoints.
// If allowIPs is empty, it defaults to loopback addresses (127.0.0.1 and ::1).
func AdminIPAllowlist(allowIPs []string, next http.Handler) http.Handler {
	rules := allowIPs
	if len(rules) == 0 {
		rules = []string{"127.0.0.1", "::1"}
	}
	return IPAllowlist(rules, next)
}

func isAllowed(ipStr string, exactIPs []string, cidrs []*net.IPNet) bool {
	for _, exact := range exactIPs {
		if exact == ipStr {
			return true
		}
	}
	if len(cidrs) > 0 {
		if ip := net.ParseIP(ipStr); ip != nil {
			for _, cidr := range cidrs {
				if cidr.Contains(ip) {
					return true
				}
			}
		}
	}
	return false
}
