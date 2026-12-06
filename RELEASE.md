# Release Notes

> **发布节奏说明**：日常开发与修复先统一记录在 `## Unreleased` 中，不再每次提交都递增版本号；按天或数天合并为一个版本，仅在明确指示「发布新版本」时再确定版本号并执行推送/发布。

## v0.1.2 (2026-12-06)

### ✨ Features
- **全局登入口令验证**：新增浅色极简网格线条登录页，与 SQLite `ip_whitelist` 表实现「或」绑定（`auth_enabled` 默认开启）；支持密码复杂度校验（至少 8 位含大小写字母与数字）、连续错误 5 次锁定 5 分钟，口令会话当天内有效。
- **本机 IP 查看**：新增 `/api/my-ip` 接口与前端工具，展示服务端识别的真实客户端 IP 及代理请求头明细。
- **软件仓库在线预览与权限增强**：支持文本/代码/Markdown/图片/PDF 在线预览（大文件采用 `Range` 64KB 动态分块加载）、单文件阅读/下载密码保护（`meta.json` `passwords`，默认不开启），以及管理员独立全页编辑（重命名、改说明、改脚本内容、重新上传替换）。
- **常用命令管理员维护**：管理员在常用命令页面可直接新增、编辑与删除自定义命令。
- **直链分享编辑与历史保留**：支持修改分享的提取码、最大下载次数与到期时间；取消分享改为软删除（`status = 'revoked'`），完整保留历史分享与审计记录。
- **首页收藏与最近使用**：首页顶部新增「我的收藏」和「最近使用」（默认各显示 5 个，支持展开/收起，缓存于 `localStorage`），顶部导航栏新增「首页」入口。
- **软件直链复制**：软件下载列表每个资源新增「复制直链」按钮，方便 Linux 下 `curl` / `wget` 下载。
- **RAID 容量计算器**：支持 RAID 0/1/5/6/10、热备盘、SSD（240G~3840G）与 SATA（4T/8T/16T）快捷规格，底部附计算规则与适用场景。
- **图片区域抠图**：支持上传图片并输入 `0~1` 归一化 `rect`（`x, y, width, height`）或 JSON 对象，实时框选预览并导出 PNG。
- **smartctl 磁盘健康分析**：支持粘贴不同版本 `smartctl -a` 输出，自动翻译基本信息、健康状态、SMART 属性与评判规则，底部附参数说明。
- **JSON 键值提取**：支持按关键字（如 `rowkey`、`url`、`time`、`uuid`）或路径提取 JSON 值，支持模糊匹配、去重与按行输出。
- **时间差计算增强**：支持毫秒级 `datetime-local` 输入，并同步展示毫秒、秒、小时、天、约月、约年。
- **二维码生成增强**：增加字节上限提示与超限保护、固定文本框大小，支持点击放大至最大 `760px` 方便手机扫码。
- **Markdown 转 HTML 同步滚动与大纲跳转**：[MarkdownHtmlTool.tsx](file:///data/code/toolocal/frontend/src/tools/MarkdownHtmlTool.tsx) 新增左右编辑/预览区双向同步滚动，以及可折叠文档大纲侧栏（支持点击标题快速定位跳转，含中/英/德三语翻译）。
- **资源仓库与常用命令服务端分页**：为 `/api/commands` 与软件下载列表新增服务端分页与懒加载模式，并与全局列表配置同步。
- **部署与开源协议**：新增 [Dockerfile](file:///data/code/toolocal/Dockerfile) 与 [docker-compose.yml](file:///data/code/toolocal/docker-compose.yml) 支持 Docker 一键部署；开源协议切换为 **Apache-2.0**（[LICENSE](file:///data/code/toolocal/LICENSE)）。
- **网站与后台增强**：支持 `config.yaml` 配置 `site_name`、`site_description`、`timezone`（同步至 Web 系统配置），全局登录口令默认关闭（`auth_enabled: false`），启动时将 `config.yaml` 系统与水印配置刷入 SQLite；修复 `/admin/` 路径解析与静默跳转问题；新增首页公告横幅（无公告或过期自动隐藏）及后台「公告」管理页（支持发布、编辑、删除、有效期设置、历史搜索与时间筛选、最大长度配置 `announcement_max_length`）。
- **直链分享生命周期与管理增强**：支持在 `config.yaml` 中配置 `share_archive_days`（默认 90 天压缩归档）、`share_delete_days`（默认 180 天清理磁盘）与 `share_max_disk_mb`（默认不限制），始终保留数据库记录并保护永久分享；管理后台支持查看磁盘状态、按名称/短码及自定义时间范围筛选，并允许重新编辑已失效/已取消（磁盘文件仍存在）的分享。
- **常用工具与移动端交互优化**：软件下载页新增全部分类下拉筛选并优化移动端竖排问题；图片工具统一支持点击放大预览；图片压缩新增「开始压缩」与单张删除；批量重命名与 ZIP 打包统一支持 20000 文件 / 1 GB 上限与分页；文本比对与正则测试新增 20 万字符性能保护。
- **图片工具交互与预览增强**：为 [ImageBase64Tool.tsx](file:///data/code/toolocal/frontend/src/tools/ImageBase64Tool.tsx)、[ImageCompressTool.tsx](file:///data/code/toolocal/frontend/src/tools/ImageCompressTool.tsx)、[ImageRectCropTool.tsx](file:///data/code/toolocal/frontend/src/tools/ImageRectCropTool.tsx) 与 [BrowserScreenImageTool.tsx](file:///data/code/toolocal/frontend/src/tools/BrowserScreenImageTool.tsx) 统一增加点击放大预览；图片压缩新增「开始压缩」与单张删除功能；分辨率检测新增 MIME 类型、方向与修改时间展示。
- **批量重命名与 ZIP 打包增强**：[BatchRenameTool.tsx](file:///data/code/toolocal/frontend/src/tools/BatchRenameTool.tsx) 支持自定义序号分隔符与重命名结果 CSV 导出；[BatchRenameTool.tsx](file:///data/code/toolocal/frontend/src/tools/BatchRenameTool.tsx) 与 [ZipCreatorTool.tsx](file:///data/code/toolocal/frontend/src/tools/ZipCreatorTool.tsx) 统一增加 20000 文件 / 1 GB 上限保护与每页 50 条分页展示。
- **全量工具组件德语（Deutsch）翻译与语言选择器**：
  - 在 [App.tsx](file:///data/code/toolocal/frontend/src/App.tsx) 中将语言切换按钮升级为下拉选择器，支持直接选择中文 / English / Deutsch。
  - 为 `frontend/src/tools/` 下全部工具组件（含 [CommandLookupTool.tsx](file:///data/code/toolocal/frontend/src/tools/CommandLookupTool.tsx) 文档速查页与 [AdminTool.tsx](file:///data/code/toolocal/frontend/src/tools/AdminTool.tsx) 后台管理页）补全中/英/德三语翻译。

### ⚡ Optimizations & Security
- **直链分享编辑弹窗**：管理后台直链分享编辑改为内联弹窗，支持「永久有效 / 临时有效」一键切换与日期时间选择器（`datetime-local`），替代原有连续 `window.prompt`。
- **受信任代理 IP 提取**：`config.yaml` 新增 `trusted_proxies`，统一 `middleware.ClientIP` 与 `handler.extractIP`，防止未受信任来源伪造 `X-Forwarded-For` / `X-Real-IP`。
- **直链提取码限流**：同一 `code + IP` 连续输错 5 次提取码锁定 5 分钟（返回 `429`）。
- **管理端上传加固**：禁止上传 `meta.json` 与 `*.desc.txt` 防止覆盖元数据；全局注入 `X-Content-Type-Options`、`X-Frame-Options`、`Referrer-Policy` 安全响应头。
- **前端路由与组件懒加载**：将工具组件转为 `React.lazy` 实现代码分割，并跨文档与软件视图缓存 `/api/admin/ping` 结果。
- **IP 白名单校验缓存**：通过签名 Cookie 缓存 IP 白名单校验结果，并在强制刷新时重新验证；管理后台无权限时自动跳转至根路径。
- **Web 接口测试与图片 Base64 布局优化**：[ApiTesterTool.tsx](file:///data/code/toolocal/frontend/src/tools/ApiTesterTool.tsx) 修复超时标签折行、对齐 Headers/Body 文本框并移除冗余 JSON 校验成功提示；[ImageBase64Tool.tsx](file:///data/code/toolocal/frontend/src/tools/ImageBase64Tool.tsx) 固定文本框大小并对齐，解码结果独立成行居中展示。
- **文本工具超长文本性能保护**：[TextDiffTool.tsx](file:///data/code/toolocal/frontend/src/tools/TextDiffTool.tsx) 与 [RegexTool.tsx](file:///data/code/toolocal/frontend/src/tools/RegexTool.tsx) 新增 200,000 字符上限保护，防止超长文本导致浏览器卡死。

### 🐞 Bug Fixes
- **直链分享永久/临时转换**：修复后端 `UpdateFileShare` 将空字符串直接写入 `expires_at` 导致临时链接转为永久链接后被误判过期的问题，空值统一存为 SQL `NULL` 并支持常见时间格式解析。
- **图片分辨率工具**：修复图片上传预览 URL 提前释放问题，并优化上传栏与大号分辨率卡片布局。
- **菜单栏与搜索下拉多语言修复**：修复 [App.tsx](file:///data/code/toolocal/frontend/src/App.tsx) 中顶部「工具」下拉菜单分组标题、工具名称、「文档」下拉项及搜索结果列表未随语言切换（始终显示中文）的问题，并修复「软件」菜单项硬编码中文及 `DownloadsTool` 分类名称未翻译的问题。
- **图片区域抠图步长修复**：归一化坐标输入框步长调整为 `step=0.01`。

## v0.1.1 (2026-12-05)

### ✨ Features
- **新增德语（Deutsch）多语言支持**：
  - 在 [i18n.tsx](file:///data/code/toolocal/frontend/src/i18n.tsx) 中扩展 `Language` 类型支持 `'de'`，`t(zh, en, de?)` 支持德语翻译并自动设置 `document.documentElement.lang`，`toggleLang` 支持在中文 / English / Deutsch 之间循环切换。
  - 在 [App.tsx](file:///data/code/toolocal/frontend/src/App.tsx) 与 [ToolLayout.tsx](file:///data/code/toolocal/frontend/src/components/ToolLayout.tsx) 中为全部工具名称、分组标题、主题名称、导航按钮及通用提示补充了德语翻译。
- **新增三款实用工具**：
  - **时间戳批量转换**（[BatchTimestampTool.tsx](file:///data/code/toolocal/frontend/src/tools/BatchTimestampTool.tsx)）：支持多行时间戳与日期时间批量互转，自动识别秒/毫秒、切换本地/UTC 时区、一键复制与导出 CSV。
  - **图片压缩**（[ImageCompressTool.tsx](file:///data/code/toolocal/frontend/src/tools/ImageCompressTool.tsx)）：纯前端 Canvas 批量压缩，支持 WebP/JPEG/PNG 输出、质量与最大宽度调节、体积对比及一键打包 ZIP 下载。
  - **摩斯电码编解码**（[MorseCodeTool.tsx](file:///data/code/toolocal/frontend/src/tools/MorseCodeTool.tsx)）：支持英文/数字/标点与摩斯电码互转，并支持 Web Audio 蜂鸣器音频播放。
- **全局水印配置与渲染**：新增 [WatermarkOverlay.tsx](file:///data/code/toolocal/frontend/src/components/WatermarkOverlay.tsx) 并在 [App.tsx](file:///data/code/toolocal/frontend/src/App.tsx) 中挂载全局水印；在 [AdminTool.tsx](file:///data/code/toolocal/frontend/src/tools/AdminTool.tsx) 后台管理新增水印开关、文案、字体大小、透明度、旋转角度与颜色配置；在 [config.yaml](file:///data/code/toolocal/config.yaml) 与 [config.go](file:///data/code/toolocal/internal/config/config.go) 中新增 `watermark` 配置文件入口；后端 [sqlite.go](file:///data/code/toolocal/internal/db/sqlite.go)、[admin.go](file:///data/code/toolocal/internal/handler/admin.go) 与 [main.go](file:///data/code/toolocal/main.go) 新增 `site_settings` 水印配置持久化与公开读取接口，默认关闭。
- **行政编码扩充与车牌简称**：新增 [regions.ts](file:///data/code/toolocal/frontend/src/data/regions.ts) 收录全国地级及以上行政区划及车牌简称映射 `PLATE_CODE_MAP`；重构 [RegionCodeTool.tsx](file:///data/code/toolocal/frontend/src/tools/RegionCodeTool.tsx) 支持 6 位编码与车牌简称检索、省份/级别筛选、卡片与紧凑表格双视图及 CSV 导出。
- **浏览器 / 屏幕 / 图片分辨率检测工具**：新增 [BrowserScreenImageTool.tsx](file:///data/code/toolocal/frontend/src/tools/BrowserScreenImageTool.tsx) 并注册至 [App.tsx](file:///data/code/toolocal/frontend/src/App.tsx)，支持获取浏览器信息、屏幕逻辑/物理分辨率与 DPR、以及本地多图真实像素分辨率检测。
- **Markdown 转 HTML / 批量重命名 / ZIP 打包工具**：新增 [MarkdownHtmlTool.tsx](file:///data/code/toolocal/frontend/src/tools/MarkdownHtmlTool.tsx)、[BatchRenameTool.tsx](file:///data/code/toolocal/frontend/src/tools/BatchRenameTool.tsx) 与 [ZipCreatorTool.tsx](file:///data/code/toolocal/frontend/src/tools/ZipCreatorTool.tsx)。
- **软件管理文件说明与全量工具使用说明**：[AdminTool.tsx](file:///data/code/toolocal/frontend/src/tools/AdminTool.tsx) 与 [admin.go](file:///data/code/toolocal/internal/handler/admin.go) 支持文件说明维护；全站 20 余个工具底部统一补充使用说明。
- **浏览器直连与高频工具增强**：移除服务端 `POST /api/proxy` 代理，优化 [ApiTesterTool.tsx](file:///data/code/toolocal/frontend/src/tools/ApiTesterTool.tsx) 与 [NetTestTool.tsx](file:///data/code/toolocal/frontend/src/tools/NetTestTool.tsx)；[FileShareTool.tsx](file:///data/code/toolocal/frontend/src/tools/FileShareTool.tsx) 新增分享二维码；[UuidTool.tsx](file:///data/code/toolocal/frontend/src/tools/UuidTool.tsx) 新增 UUID v7；[RegexTool.tsx](file:///data/code/toolocal/frontend/src/tools/RegexTool.tsx) 新增命名捕获组与替换预览；[DownloadsTool.tsx](file:///data/code/toolocal/frontend/src/tools/DownloadsTool.tsx) 新增一键复制 `curl` 命令；[App.tsx](file:///data/code/toolocal/frontend/src/App.tsx) 支持 `pushState` 历史导航与 `⌘K` 关键词别名检索。

### ⚡ Optimizations & Refactors
- **资源仓库重命名与类型筛选**：将「常用工具」重命名为「资源仓库（软件 / 脚本 / 小工具）」，在 [DownloadsTool.tsx](file:///data/code/toolocal/frontend/src/tools/DownloadsTool.tsx) 与 [App.tsx](file:///data/code/toolocal/frontend/src/App.tsx) 中新增按文件类型筛选（脚本、压缩包、安装包、文档）。
- **Hash 文件大小限制与进度条**：在 [HashTool.tsx](file:///data/code/toolocal/frontend/src/tools/HashTool.tsx) 中增加 4 GB 文件大小上限校验与 16 MB 分片读取实时进度条。
- **静态资源加速（分包 + Gzip + 强缓存）**：在 [vite.config.ts](file:///data/code/toolocal/frontend/vite.config.ts) 中配置 `manualChunks` 拆分第三方库；在 [main.go](file:///data/code/toolocal/main.go) 中为静态资源增加实时 Gzip 压缩与 `/assets/*` 长期强缓存（`max-age=31536000, immutable`）。
- **工具分类重构**：在 [App.tsx](file:///data/code/toolocal/frontend/src/App.tsx) 中将工具重新划分为「编码与格式」「网络与系统」「文本与转换」「文件与图片」「效率与实用」五个分组。

### 🐞 Bug Fixes
- **直链提取码自定义长度与子路径修复**：移除 [files.go](file:///data/code/toolocal/internal/handler/files.go) 提取页 `maxlength="4"` 限制，前置过期与次数校验，改为相对路径 `d/{code}` 适配 `base_path` 反代。
- **非 HTTPS 内网环境兼容性修复**：[HashTool.tsx](file:///data/code/toolocal/frontend/src/tools/HashTool.tsx) 增加纯 JS SHA-256 降级与哈希比对；[UuidTool.tsx](file:///data/code/toolocal/frontend/src/tools/UuidTool.tsx) 增加 `crypto.getRandomValues` 降级。
- **工具逻辑与时区修复**：修复 [DateCalcTool.tsx](file:///data/code/toolocal/frontend/src/tools/DateCalcTool.tsx) UTC/本地时区混算偏差、[CronTool.tsx](file:///data/code/toolocal/frontend/src/tools/CronTool.tsx) 年份报错与双向同步、[RegexTool.tsx](file:///data/code/toolocal/frontend/src/tools/RegexTool.tsx) `g` 标志控制、[SqlTool.tsx](file:///data/code/toolocal/frontend/src/tools/SqlTool.tsx) 压缩破坏字符串问题及 [RadixTool.tsx](file:///data/code/toolocal/frontend/src/tools/RadixTool.tsx) 非法输入回弹。

## v0.1.0 (2026-12-03 ~ 2026-12-04)

### ✨ Features
- **全量首页与三段式导航**：顶部精简为「工具」「文档」「软件」三个主菜单，首页展示全部工具与文档入口卡片；支持 URL Hash 路由同步、`⌘K`/`Ctrl+K` 搜索快捷键、点击外部/`Esc` 关闭下拉、工具页「返回全部工具」入口。
- **常用命令速查**：新增 Linux、关系型数据库 SQL、Kafka、Elasticsearch、Kubernetes 常用只读运维命令，支持关键词检索与「参数与指标说明」展开。
- **常用工具下载页与分类说明**：支持通过 `config.yaml` 配置 `downloads_dir` 目录，自动归类子文件夹并支持 `meta.json` / `.desc.txt` 中文说明与分类标签筛选。
- **直链分享升级**：支持文件与文本分享、自定义提取码（默认 4 位）、纯 JS 端到端加密防抓包（兼容 HTTP 内网环境），支持配置短链位数（`share_code_length`）、KDF 迭代次数（`share_kdf_iterations`）及自定义有效期（永久 / 分钟 / 小时 / 天）。
- **多套 Flat 暗色主题**：新增 One Dark Pro Flat、Nord Flat、Tokyo Night Flat 与极简暗黑主题，并统一主按钮强调色。
- **安全、白名单与审计**：新增 `allow_ips` 全局 IP 白名单与 `upload_allow_ips` 上传白名单、静默访问日志（`access.log`）与直链分享审计日志（`share.log`），支持 100MB 自动 gzip 压缩与按保留天数自动清理。
- **单文件一键部署与可观测性**：新增 [deploy/toolocal.service](file:///data/code/toolocal/deploy/toolocal.service) 与 [deploy/install.sh](file:///data/code/toolocal/deploy/install.sh)，支持 `GET /healthz` 健康检查、`SIGINT`/`SIGTERM` 优雅停机及核心单元测试。
- **子路径挂载与端口配置**：在 [config.yaml](file:///data/code/toolocal/config.yaml) 中新增 `base_path` 与 `port` 配置项（支持 `--base-path` 与 `--port` 命令行覆盖），前端采用相对路径构建与请求，方便 Nginx 子路径反向代理。

### ⚡ Optimizations & Refactors
- **HTTP 服务超时与并发压测**：为 `http.Server` 增加 `ReadHeaderTimeout`（10s）与 `IdleTimeout`（60s）防止慢速请求攻击；新增 `BenchmarkHealthz` 与 `BenchmarkStaticIndex` 并发性能压测。
- **iPhone / 安卓移动端布局优化**：新增 `viewport-fit=cover` 与安全区域内边距适配；移动端输入框/选择器字号设为 `16px` 防止 iOS Safari 自动放大；优化移动端汉堡导航菜单、顶栏搜索空间、折叠菜单主题切换与 `44px` 触控高度。
- **文本框对齐与暗色主题适配**：统一双栏工具等高标题栏并收敛空状态高度；优化搜索面板、正则工具、时间戳工具在暗色主题下的样式一致性。

### 🐞 Bug Fixes
- **子路径下载链接修复**：将常用软件下载列表返回的 `URL` 改为相对路径 `downloads/...`，修复挂载在子路径下时下载链接丢失前缀的问题。
- **主题选择器图标重叠修复**：为桌面端主题 `<select>` 添加 `appearance-none` 与右侧 `ChevronDown` 图标，解决原生下拉箭头与自定义图标重叠问题。
- **内网 HTTP 与接口测试修复**：修复内网 HTTP 环境下 `crypto.subtle is undefined` 导致加密分享失败的问题；修复 Web 接口测试未填协议头时命中前端路由的问题，支持浏览器本地直连与协议选择。
