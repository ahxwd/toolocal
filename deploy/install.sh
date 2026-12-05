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
import re, sys, shutil, yaml

dst_path, src_path = sys.argv[1], sys.argv[2]
with open(dst_path, "r", encoding="utf-8") as f:
    dst_text = f.read()
with open(src_path, "r", encoding="utf-8") as f:
    src_text = f.read()

dst_data = yaml.safe_load(dst_text) or {}

# 按顶层 key 拆分模板文件，保留每个参数上方的注释说明及下方缩进/注释示例
blocks = []
pending_comments = []
cur_key = None
cur_lines = []

for line in src_text.splitlines():
    m = re.match(r'^([A-Za-z0-9_]+):(?:\s|$)', line)
    if m:
        if cur_key is not None:
            blocks.append((cur_key, "\n".join(cur_lines)))
        cur_key = m.group(1)
        cur_lines = pending_comments + [line]
        pending_comments = []
    elif cur_key is None:
        # 文件头部注释保留忽略，仅收集紧邻下一个 key 的注释
        if line.strip() == "":
            pending_comments = []
        elif line.lstrip().startswith("#"):
            pending_comments.append(line)
    else:
        if line.strip() == "":
            blocks.append((cur_key, "\n".join(cur_lines)))
            cur_key = None
            cur_lines = []
        else:
            cur_lines.append(line)

if cur_key is not None:
    blocks.append((cur_key, "\n".join(cur_lines)))

added_keys = []
append_blocks = []
for key, block in blocks:
    if key not in dst_data:
        added_keys.append(key)
        append_blocks.append(block)

if append_blocks:
    shutil.copy2(dst_path, dst_path + ".bak")
    sep = "\n\n" if dst_text.endswith("\n") else "\n\n"
    new_text = dst_text.rstrip() + sep + "\n\n".join(append_blocks) + "\n"
    with open(dst_path, "w", encoding="utf-8") as f:
        f.write(new_text)
    print(f"==> 已增量追加配置项及参数说明到 {dst_path}: {', '.join(added_keys)}（原配置已备份至 {dst_path}.bak）")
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
