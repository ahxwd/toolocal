# Stage 1: Build frontend
FROM node:20-alpine AS frontend-builder
WORKDIR /src/frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# Stage 2: Build Go binary
FROM golang:1.24-alpine AS go-builder
WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download
COPY . .
COPY --from=frontend-builder /src/frontend/dist ./frontend/dist
RUN CGO_ENABLED=0 GOOS=linux go build -ldflags="-s -w" -o /out/toolocal .

# Stage 3: Runtime image
FROM alpine:3.21
RUN apk add --no-cache ca-certificates tzdata
WORKDIR /app
COPY --from=go-builder /out/toolocal /app/toolocal
COPY config.yaml /app/config.yaml
RUN mkdir -p /app/data /app/downloads
EXPOSE 8080
VOLUME ["/app/data", "/app/downloads"]
ENTRYPOINT ["/app/toolocal"]
CMD ["--config", "/app/config.yaml", "--data", "/app/data"]
