#!/usr/bin/env bash
set -euo pipefail

INSTALL_DIR="/opt/toolocal"
SERVICE_FILE="/etc/systemd/system/toolocal.service"
DO_BUILD=false

for arg in "$@"; do
  case "$arg" in
    --build|-b)
      DO_BUILD=true
      ;;
  esac
done

if [ "$DO_BUILD" = true ]; then
  echo "==> 正在构建前端与后端二进制..."
  (cd frontend && npm run build)
  go build -o toolocal .
fi

if [ ! -f "./toolocal" ]; then
  echo "错误：当前目录未找到 toolocal 二进制文件，请先编译或使用 --build 参数。"
  exit 1
fi

echo "==> 开始部署 / 热更新 Toolocal 到 ${INSTALL_DIR}..."
mkdir -p "${INSTALL_DIR}/data/downloads" "${INSTALL_DIR}/logs"

# 使用临时文件 + mv 原子替换，避免覆盖运行中的二进制报 Text file busy
cp -f ./toolocal "${INSTALL_DIR}/toolocal.new"
chmod +x "${INSTALL_DIR}/toolocal.new"
mv -f "${INSTALL_DIR}/toolocal.new" "${INSTALL_DIR}/toolocal"

if [ ! -f "${INSTALL_DIR}/config.yaml" ] && [ -f "./config.yaml" ]; then
  cp ./config.yaml "${INSTALL_DIR}/config.yaml"
  echo "==> 已初始化配置文件 ${INSTALL_DIR}/config.yaml"
fi

if [ ! -f "${SERVICE_FILE}" ] || ! cmp -s ./deploy/toolocal.service "${SERVICE_FILE}"; then
  cp -f ./deploy/toolocal.service "${SERVICE_FILE}"
  systemctl daemon-reload
  systemctl enable toolocal
  echo "==> 已更新 systemd 服务配置"
fi

systemctl restart toolocal
echo "==> 热更新完成！当前服务状态：$(systemctl is-active toolocal)"
