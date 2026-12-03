#!/usr/bin/env bash
set -euo pipefail

INSTALL_DIR="/opt/toolocal"
SERVICE_FILE="/etc/systemd/system/toolocal.service"

echo "==> 开始部署 Toolocal 到 ${INSTALL_DIR}..."
mkdir -p "${INSTALL_DIR}/data/downloads" "${INSTALL_DIR}/logs"

if [ ! -f "./toolocal" ]; then
  echo "错误：当前目录未找到 toolocal 二进制文件，请先编译或下载。"
  exit 1
fi

cp -f ./toolocal "${INSTALL_DIR}/toolocal"
chmod +x "${INSTALL_DIR}/toolocal"

if [ ! -f "${INSTALL_DIR}/config.yaml" ] && [ -f "./config.yaml" ]; then
  cp ./config.yaml "${INSTALL_DIR}/config.yaml"
  echo "==> 已初始化配置文件 ${INSTALL_DIR}/config.yaml"
fi

cp -f ./deploy/toolocal.service "${SERVICE_FILE}"
systemctl daemon-reload
systemctl enable toolocal
systemctl restart toolocal

echo "==> 部署完成！查看状态：systemctl status toolocal"
