# Release Notes

> **发布节奏说明**：日常开发与修复先统一记录在 `## Unreleased` 中，不再每次提交都递增版本号；按天或数天合并为一个版本，仅在明确指示「发布新版本」时再确定版本号并执行推送/发布。

## Unreleased

### ✨ Features
- **全量工具组件德语（Deutsch）翻译与语言选择器**：
  - 在 [App.tsx](file:///data/code/toolocal/frontend/src/App.tsx) 中将语言切换按钮升级为下拉选择器，支持直接选择中文 / English / Deutsch。
  - 为 `frontend/src/tools/` 下 28 个工具组件的界面文案、占位符与提示信息补充德语翻译。

## v0.1.10 (2026-12-05)

### ✨ Features
- **新增德语（Deutsch）多语言支持**：
  - 在 [i18n.tsx](file:///data/code/toolocal/frontend/src/i18n.tsx) 中扩展 `Language` 类型支持 `'de'`，`t(zh, en, de?)` 支持德语翻译并自动设置 `document.documentElement.lang`，`toggleLang` 支持在中文 / English / Deutsch 之间循环切换。
  - 在 [App.tsx](file:///data/code/toolocal/frontend/src/App.tsx) 与 [ToolLayout.tsx](file:///data/code/toolocal/frontend/src/components/ToolLayout.tsx) 中为全部工具名称、分组标题、主题名称、导航按钮及通用提示补充了德语翻译。

## v0.1.9 (2026-12-05)

### ✨ Features
- **新增三款实用工具**：
  - **时间戳批量转换**（[BatchTimestampTool.tsx](file:///data/code/toolocal/frontend/src/tools/BatchTimestampTool.tsx)）：支持多行时间戳与日期时间批量互转，自动识别秒/毫秒、切换本地/UTC 时区、一键复制与导出 CSV。
  - **图片压缩**（[ImageCompressTool.tsx](file:///data/code/toolocal/frontend/src/tools/ImageCompressTool.tsx)）：纯前端 Canvas 批量压缩，支持 WebP/JPEG/PNG 输出、质量与最大宽度调节、体积对比及一键打包 ZIP 下载。
  - **摩斯电码编解码**（[MorseCodeTool.tsx](file:///data/code/toolocal/frontend/src/tools/MorseCodeTool.tsx)）：支持英文/数字/标点与摩斯电码互转，并支持 Web Audio 蜂鸣器音频播放。
- **全局水印配置与渲染**：新增 [WatermarkOverlay.tsx](file:///data/code/toolocal/frontend/src/components/WatermarkOverlay.tsx) 并在 [App.tsx](file:///data/code/toolocal/frontend/src/App.tsx) 中挂载全局水印；在 [AdminTool.tsx](file:///data/code/toolocal/frontend/src/tools/AdminTool.tsx) 后台管理新增水印开关、文案、字体大小、透明度、旋转角度与颜色配置；在 [config.yaml](file:///data/code/toolocal/config.yaml) 与 [config.go](file:///data/code/toolocal/internal/config/config.go) 中新增 `watermark` 配置文件入口；后端 [sqlite.go](file:///data/code/toolocal/internal/db/sqlite.go)、[admin.go](file:///data/code/toolocal/internal/handler/admin.go) 与 [main.go](file:///data/code/toolocal/main.go) 新增 `site_settings` 水印配置持久化与公开读取接口，默认关闭。

### ⚡ Optimizations & Refactors
- **资源仓库重命名与类型筛选**：将「常用工具」重命名为「资源仓库（软件 / 脚本 / 小工具）」，在 [DownloadsTool.tsx](file:///data/code/toolocal/frontend/src/tools/DownloadsTool.tsx) 与 [App.tsx](file:///data/code/toolocal/frontend/src/App.tsx) 中新增按文件类型筛选（脚本、压缩包、安装包、文档），方便同时管理常用软件与 Linux 运维脚本。
- **Hash 文件大小限制与进度条**：在 [HashTool.tsx](file:///data/code/toolocal/frontend/src/tools/HashTool.tsx) 中增加 4 GB 文件大小上限校验与提示，并采用 16 MB 分片读取展示实时进度条。
- **静态资源加速（分包 + Gzip + 强缓存）**：在 [vite.config.ts](file:///data/code/toolocal/frontend/vite.config.ts) 中配置 `manualChunks` 将大型第三方库拆分为独立 chunk；在 [main.go](file:///data/code/toolocal/main.go) 中为静态资源增加实时 Gzip 压缩与 `/assets/*` 长期强缓存（`max-age=31536000, immutable`），大幅提升 Cloudflare 等代理场景下的首屏加载速度。
- **工具分类重构**：在 [App.tsx](file:///data/code/toolocal/frontend/src/App.tsx) 中将工具重新划分为「编码与格式」「网络与系统」「文本与转换」「文件与图片」「效率与实用」五个分组，提升导航清晰度。

## v0.1.8 (2026-12-05)

### ✨ Features
- **行政编码增加全国车牌号码简称**：在 [regions.ts](file:///data/code/toolocal/frontend/src/data/regions.ts) 中新增全国地级及以上行政区划车牌简称映射 `PLATE_CODE_MAP`；[RegionCodeTool.tsx](file:///data/code/toolocal/frontend/src/tools/RegionCodeTool.tsx) 支持按车牌简称（如 `冀A`、`粤B`）检索、在卡片与表格视图中展示并一键复制车牌简称，以及在导出 CSV 中包含车牌简称列。
- **浏览器 / 屏幕 / 图片分辨率检测工具**：新增 [BrowserScreenImageTool.tsx](file:///data/code/toolocal/frontend/src/tools/BrowserScreenImageTool.tsx) 并注册至 [App.tsx](file:///data/code/toolocal/frontend/src/App.tsx)，支持获取当前浏览器名称、版本号、渲染引擎、操作系统与完整 User-Agent，实时获取屏幕逻辑分辨率、物理像素估算、DPR、可用工作区与浏览器视口大小，以及本地多图上传/拖拽获取真实像素分辨率、宽高比与百万像素数。

## v0.1.7 (2026-12-05)

### ✨ Features
- **软件管理文件说明与元数据同步**：[AdminTool.tsx](file:///data/code/toolocal/frontend/src/tools/AdminTool.tsx) 软件目录管理支持上传时填写文件说明、列表展开/收起查看及在线编辑说明；[admin.go](file:///data/code/toolocal/internal/handler/admin.go) 上传与删除接口同步维护 `meta.json` 中的文件说明。
- **全量工具底部使用说明补全**：参考 InBrowser.App 风格，为全站所有前端工具底部统一补充了简明的使用说明（包含“适合做什么”与“怎么用”），覆盖文本处理、编解码、网络探测、格式转换、文件打包与重命名等 20 余个工具页面。

## v0.1.6 (2026-12-05)

### ✨ Features
- **Markdown 转 HTML 转换器**：新增 [MarkdownHtmlTool.tsx](file:///data/code/toolocal/frontend/src/tools/MarkdownHtmlTool.tsx)，基于 `marked` 实现纯前端 Markdown 解析，支持 GFM 语法（表格/任务列表）、单换行转 `<br>`、HTML 源码与实时预览切换、导入 `.md` 文件及导出完整 HTML 文档。
- **文件批量重命名**：新增 [BatchRenameTool.tsx](file:///data/code/toolocal/frontend/src/tools/BatchRenameTool.tsx)，支持拖拽/批量添加文件，提供查找替换（含正则与忽略大小写）、前缀/后缀、自动编号（起始/步长/补零位数）、大小写转换、扩展名处理、重名冲突检测，以及一键打包下载 ZIP。
- **ZIP 打包工具**：新增 [ZipCreatorTool.tsx](file:///data/code/toolocal/frontend/src/tools/ZipCreatorTool.tsx)，基于 `jszip` 实现纯浏览器本地压缩，支持添加文件与文件夹（保留目录结构）、自定义压缩包内路径、压缩级别选择（0/1/6/9）与实时打包进度条。

## v0.1.5 (2026-12-05)

### ✨ Features
- **全国地级市行政编码扩充与页面重构**：新增 [regions.ts](file:///data/code/toolocal/frontend/src/data/regions.ts) 收录全国地级及以上行政区划，重构 [RegionCodeTool.tsx](file:///data/code/toolocal/frontend/src/tools/RegionCodeTool.tsx) 支持 6 位编码反查、省份/级别筛选、卡片与紧凑表格双视图及 CSV 导出。
- **浏览器直连工具 Chrome 专项优化**：移除服务端 `POST /api/proxy` 代理，[ApiTesterTool.tsx](file:///data/code/toolocal/frontend/src/tools/ApiTesterTool.tsx) 新增 Mixed Content/禁用请求头诊断、`no-cors`/Credentials/超时取消控制与 `Ctrl+Enter` 快捷键；[NetTestTool.tsx](file:///data/code/toolocal/frontend/src/tools/NetTestTool.tsx) 新增 Chrome 受限端口预检、协议切换与状态筛选。
- **直链分享与高频工具增强**：[FileShareTool.tsx](file:///data/code/toolocal/frontend/src/tools/FileShareTool.tsx) 新增分享二维码预览；[UuidTool.tsx](file:///data/code/toolocal/frontend/src/tools/UuidTool.tsx) 新增 UUID v7；[RegexTool.tsx](file:///data/code/toolocal/frontend/src/tools/RegexTool.tsx) 新增命名捕获组与正则替换预览；[DownloadsTool.tsx](file:///data/code/toolocal/frontend/src/tools/DownloadsTool.tsx) 新增一键复制 `curl` 命令；[App.tsx](file:///data/code/toolocal/frontend/src/App.tsx) 支持 `pushState` 历史导航与 `⌘K` 关键词别名检索。

### 🐞 Bug Fixes
- **直链提取码自定义长度与子路径修复**：移除 [files.go](file:///data/code/toolocal/internal/handler/files.go) 提取页 `maxlength="4"` 限制，前置过期与次数校验，改为相对路径 `d/{code}` 适配 `base_path` 反代。
- **非 HTTPS 内网环境兼容性修复**：[HashTool.tsx](file:///data/code/toolocal/frontend/src/tools/HashTool.tsx) 增加纯 JS SHA-256 降级与哈希比对；[UuidTool.tsx](file:///data/code/toolocal/frontend/src/tools/UuidTool.tsx) 增加 `crypto.getRandomValues` 降级。
- **工具逻辑与时区修复**：修复 [DateCalcTool.tsx](file:///data/code/toolocal/frontend/src/tools/DateCalcTool.tsx) UTC/本地时区混算偏差、[CronTool.tsx](file:///data/code/toolocal/frontend/src/tools/CronTool.tsx) 年份报错与双向同步、[RegexTool.tsx](file:///data/code/toolocal/frontend/src/tools/RegexTool.tsx) `g` 标志控制、[SqlTool.tsx](file:///data/code/toolocal/frontend/src/tools/SqlTool.tsx) 压缩破坏字符串问题及 [RadixTool.tsx](file:///data/code/toolocal/frontend/src/tools/RadixTool.tsx) 非法输入回弹。

## v0.1.4 (2026-12-04)

### ✨ Features
- **子路径挂载与端口配置**：在 [config.yaml](file:///data/code/toolocal/config.yaml) 中新增 `base_path` 与 `port` 配置项（支持 `--base-path` 与 `--port` 命令行覆盖），前端采用相对路径构建与请求，方便 Nginx 子路径反向代理。

### ⚡ Optimizations & Refactors
- **HTTP 服务超时与并发压测**：为 `http.Server` 增加 `ReadHeaderTimeout`（10s）与 `IdleTimeout`（60s）防止慢速请求攻击；新增 `BenchmarkHealthz` 与 `BenchmarkStaticIndex` 并发性能压测。

### 🐞 Bug Fixes
- **子路径下载链接修复**：将常用软件下载列表返回的 `URL` 改为相对路径 `downloads/...`，修复挂载在子路径下时下载链接丢失前缀的问题。

## v0.1.3 (2026-12-04)

### ✨ Features
- **全局可访问 IP 白名单**：在 `config.yaml` 中新增 `allow_ips` 配置项，支持精确 IP 与 CIDR 网段；留空默认允许所有 IP 访问，配置后未命中白名单的 IP 将返回 `403 Forbidden`。

### ⚡ Optimizations & Refactors
- **iPhone / 安卓移动端布局优化**：新增 `viewport-fit=cover` 与安全区域内边距适配；移动端输入框/选择器字号设为 `16px` 防止 iOS Safari 自动放大；优化移动端顶栏搜索空间、折叠菜单主题切换与 `44px` 触控高度。

### 🐞 Bug Fixes
- **主题选择器图标重叠修复**：为桌面端主题 `<select>` 添加 `appearance-none` 与右侧 `ChevronDown` 图标，解决原生下拉箭头与自定义图标重叠问题。

## v0.1.2 (2026-12-03)

### ✨ Features
- **常用工具下载分类与说明**：支持在 `downloads_dir` 下通过子文件夹自动归类，支持 `meta.json` 或同名 `.desc.txt` 为分类和文件配置中文说明，前端支持分类标签筛选。
- **直链分享自定义有效期**：有效期支持「永久」与「自定义周期（分钟 / 小时 / 天）」。
- **全局交互增强**：支持 URL Hash 路由同步（刷新保留当前工具）、`⌘K`/`Ctrl+K` 搜索快捷键、点击外部/`Esc` 关闭下拉、工具页「返回全部工具」入口。

### 🐞 Bug Fixes & ⚡ Refactors
- **文本框对齐与留白优化**：统一双栏工具的等高标题栏，修复左右文本框错位问题；收敛空状态默认高度并支持垂直拖拽调整。
- **主题与移动端适配**：优化移动端顶部导航宽度分配，修复搜索面板、正则工具、时间戳工具在暗色主题下的样式一致性。

## v0.1.1 (2026-12-03)

### ✨ Features
- **单文件一键部署**：新增 [deploy/toolocal.service](file:///data/code/toolocal/deploy/toolocal.service) 与 [deploy/install.sh](file:///data/code/toolocal/deploy/install.sh)，支持一键部署到 `/opt/toolocal` 并注册 systemd 服务。
- **运维可观测性**：新增 `GET /healthz` 健康检查接口与 `SIGINT`/`SIGTERM` 优雅停机（Graceful Shutdown）。
- **移动端适配与主题强调色**：新增移动端汉堡导航菜单，并为 One Dark Pro Flat、Nord Flat、Tokyo Night Flat 统一主按钮强调色。
- **自动化单元测试**：新增 `config_test.go`、`files_test.go`、`rotating_test.go` 核心单元测试。

## v0.1.0 (2026-12-03)

### ✨ Features
- **全量首页与三段式导航**：顶部精简为「工具」「文档」「软件」三个主菜单，首页展示全部工具与文档入口卡片。
- **常用命令速查**：新增 Linux、关系型数据库 SQL、Kafka、Elasticsearch、Kubernetes 常用只读运维命令，支持关键词检索与「参数与指标说明」展开。
- **常用工具下载页**：支持通过 `config.yaml` 配置 `downloads_dir` 目录，自动同步展示并下载内网工具包。
- **直链分享升级**：支持文件与文本分享、自定义提取码（默认 4 位）、纯 JS 端到端加密防抓包（兼容 HTTP 内网环境），支持配置短链位数（`share_code_length`）与 KDF 迭代次数（`share_kdf_iterations`）。
- **多套 Flat 暗色主题**：新增 One Dark Pro Flat、Nord Flat、Tokyo Night Flat 与极简暗黑主题。
- **安全与审计**：新增 `upload_allow_ips` 上传白名单、静默访问日志（`access.log`）与直链分享审计日志（`share.log`），支持 100MB 自动 gzip 压缩与按保留天数自动清理。

### 🐞 Bug Fixes
- 修复内网 HTTP 环境下 `crypto.subtle is undefined` 导致加密分享失败的问题。
- 修复 Web 接口测试未填协议头时命中前端路由的问题，并支持浏览器本地直连与协议选择。
