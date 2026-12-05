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

if [ -f "./config.yaml" ]; then
  if [ ! -f "${INSTALL_DIR}/config.yaml" ]; then
    cp ./config.yaml "${INSTALL_DIR}/config.yaml"
    echo "==> 已初始化配置文件 ${INSTALL_DIR}/config.yaml"
  elif command -v python3 >/dev/null 2>&1 && python3 -c "import yaml" >/dev/null 2>&1; then
    python3 - "${INSTALL_DIR}/config.yaml" "./config.yaml" <<'PYEOF'
import sys, shutil, yaml

dst_path, src_path = sys.argv[1], sys.argv[2]
with open(dst_path, "r", encoding="utf-8") as f:
    dst = yaml.safe_load(f) or {}
with open(src_path, "r", encoding="utf-8") as f:
    src = yaml.safe_load(f) or {}

added = []
def merge_missing(target, template, prefix=""):
    for k, v in template.items():
        key_path = f"{prefix}.{k}" if prefix else str(k)
        if k not in target:
            target[k] = v
            added.append(key_path)
        elif isinstance(target[k], dict) and isinstance(v, dict):
            merge_missing(target[k], v, key_path)

merge_missing(dst, src)
if added:
    shutil.copy2(dst_path, dst_path + ".bak")
    with open(dst_path, "w", encoding="utf-8") as f:
        yaml.safe_dump(dst, f, allow_unicode=True, sort_keys=False, default_flow_style=False)
    print(f"==> 已增量合并配置项到 {dst_path}: {', '.join(added)}（原配置已备份至 {dst_path}.bak）")
else:
    print(f"==> 配置文件 {dst_path} 无新增配置项，保持不变")
PYEOF
  else
    echo "==> 警告：未检测到 python3 PyYAML，跳过 ${INSTALL_DIR}/config.yaml 增量合并"
  fi
fi

if [ ! -f "${SERVICE_FILE}" ] || ! cmp -s ./deploy/toolocal.service "${SERVICE_FILE}"; then
  cp -f ./deploy/toolocal.service "${SERVICE_FILE}"
  systemctl daemon-reload
  systemctl enable toolocal
  echo "==> 已更新 systemd 服务配置"
fi

systemctl restart toolocal
echo "==> 热更新完成！当前服务状态：$(systemctl is-active toolocal)"
