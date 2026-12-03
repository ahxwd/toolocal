package handler

import (
	"encoding/json"
	"io"
	"net/http"
	"strings"
	"time"
)

type proxyReq struct {
	Method  string            `json:"method"`
	URL     string            `json:"url"`
	Headers map[string]string `json:"headers"`
	Body    string            `json:"body"`
}

func ProxyRequest(w http.ResponseWriter, r *http.Request) {
	var req proxyReq
	if err := json.NewDecoder(io.LimitReader(r.Body, 4<<20)).Decode(&req); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "请求参数解析失败"})
		return
	}
	targetURL := strings.TrimSpace(req.URL)
	if targetURL == "" {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "URL 不能为空"})
		return
	}
	if !strings.HasPrefix(targetURL, "http://") && !strings.HasPrefix(targetURL, "https://") {
		targetURL = "http://" + targetURL
	}

	var bodyReader io.Reader
	if req.Method != "GET" && req.Method != "HEAD" && req.Body != "" {
		bodyReader = strings.NewReader(req.Body)
	}

	httpReq, err := http.NewRequest(req.Method, targetURL, bodyReader)
	if err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "构造请求失败: " + err.Error()})
		return
	}
	for k, v := range req.Headers {
		httpReq.Header.Set(k, v)
	}

	client := &http.Client{Timeout: 20 * time.Second}
	resp, err := client.Do(httpReq)
	if err != nil {
		writeJSON(w, http.StatusBadGateway, map[string]string{"error": "请求目标失败: " + err.Error()})
		return
	}
	defer resp.Body.Close()

	respBytes, _ := io.ReadAll(io.LimitReader(resp.Body, 4<<20))
	headers := make(map[string]string)
	for k, vals := range resp.Header {
		headers[k] = strings.Join(vals, ", ")
	}

	writeJSON(w, http.StatusOK, map[string]any{
		"status":     resp.Status,
		"statusCode": resp.StatusCode,
		"headers":    headers,
		"body":       string(respBytes),
	})
}
