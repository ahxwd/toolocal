import { lazy, Suspense, useEffect, useMemo, useRef, useState, type ComponentType } from 'react'
import {
  Braces,
  Binary,
  Regex,
  Clock,
  Fingerprint,
  Link,
  CalendarClock,
  Globe,
  Database,
  Calculator,
  Image,
  QrCode,
  KeyRound,
  FileText,
  ListFilter,
  Languages,
  UploadCloud,
  FileSpreadsheet,
  Search,
  Palette,
  Terminal,
  ChevronDown,
  Send,
  GitCompare,
  CalendarDays,
  BookOpenText,
  FolderDown,
  Menu,
  X,
  ArrowLeft,
  Hash,
  Network,
  Type,
  FileCode2,
  FileEdit,
  Archive,
  Activity,
  ArrowLeftRight,
  HardDrive,
  MapPin,
  Settings,
  Monitor,
  Star,
} from 'lucide-react'
const JsonYamlTool = lazy(() => import('./tools/JsonYamlTool').then((m) => ({ default: m.JsonYamlTool })))
const Base64Tool = lazy(() => import('./tools/Base64Tool').then((m) => ({ default: m.Base64Tool })))
const RegexTool = lazy(() => import('./tools/RegexTool').then((m) => ({ default: m.RegexTool })))
const TimestampTool = lazy(() => import('./tools/TimestampTool').then((m) => ({ default: m.TimestampTool })))
const UuidTool = lazy(() => import('./tools/UuidTool').then((m) => ({ default: m.UuidTool })))
const UrlTool = lazy(() => import('./tools/UrlTool').then((m) => ({ default: m.UrlTool })))
const CronTool = lazy(() => import('./tools/CronTool').then((m) => ({ default: m.CronTool })))
const HttpStatusTool = lazy(() => import('./tools/HttpStatusTool').then((m) => ({ default: m.HttpStatusTool })))
const SqlTool = lazy(() => import('./tools/SqlTool').then((m) => ({ default: m.SqlTool })))
const RadixTool = lazy(() => import('./tools/RadixTool').then((m) => ({ default: m.RadixTool })))
const ApiTesterTool = lazy(() => import('./tools/ApiTesterTool').then((m) => ({ default: m.ApiTesterTool })))
const ImageBase64Tool = lazy(() => import('./tools/ImageBase64Tool').then((m) => ({ default: m.ImageBase64Tool })))
const QrCodeTool = lazy(() => import('./tools/QrCodeTool').then((m) => ({ default: m.QrCodeTool })))
const PasswordTool = lazy(() => import('./tools/PasswordTool').then((m) => ({ default: m.PasswordTool })))
const WordCountTool = lazy(() => import('./tools/TextTools').then((m) => ({ default: m.WordCountTool })))
const DedupTool = lazy(() => import('./tools/TextTools').then((m) => ({ default: m.DedupTool })))
const TextProcessTool = lazy(() => import('./tools/TextTools').then((m) => ({ default: m.TextProcessTool })))
const HashTool = lazy(() => import('./tools/HashTool').then((m) => ({ default: m.HashTool })))
const IpTool = lazy(() => import('./tools/IpTool').then((m) => ({ default: m.IpTool })))
const NetTestTool = lazy(() => import('./tools/NetTestTool').then((m) => ({ default: m.NetTestTool })))
const PinyinTool = lazy(() => import('./tools/PinyinTool').then((m) => ({ default: m.PinyinTool })))
const ExcelCsvTool = lazy(() => import('./tools/ExcelCsvTool').then((m) => ({ default: m.ExcelCsvTool })))
const FileShareTool = lazy(() => import('./tools/FileShareTool').then((m) => ({ default: m.FileShareTool })))
const TextDiffTool = lazy(() => import('./tools/TextDiffTool').then((m) => ({ default: m.TextDiffTool })))
const DateCalcTool = lazy(() => import('./tools/DateCalcTool').then((m) => ({ default: m.DateCalcTool })))
const CommandLookupTool = lazy(() => import('./tools/CommandLookupTool').then((m) => ({ default: m.CommandLookupTool })))
const DownloadsTool = lazy(() => import('./tools/DownloadsTool').then((m) => ({ default: m.DownloadsTool })))
const FullHalfWidthTool = lazy(() => import('./tools/FullHalfWidthTool').then((m) => ({ default: m.FullHalfWidthTool })))
const ByteUnitTool = lazy(() => import('./tools/ByteUnitTool').then((m) => ({ default: m.ByteUnitTool })))
const RegionCodeTool = lazy(() => import('./tools/RegionCodeTool').then((m) => ({ default: m.RegionCodeTool })))
const AdminTool = lazy(() => import('./tools/AdminTool').then((m) => ({ default: m.AdminTool })))
const MarkdownHtmlTool = lazy(() => import('./tools/MarkdownHtmlTool').then((m) => ({ default: m.MarkdownHtmlTool })))
const BatchRenameTool = lazy(() => import('./tools/BatchRenameTool').then((m) => ({ default: m.BatchRenameTool })))
const ZipCreatorTool = lazy(() => import('./tools/ZipCreatorTool').then((m) => ({ default: m.ZipCreatorTool })))
const BrowserScreenImageTool = lazy(() => import('./tools/BrowserScreenImageTool').then((m) => ({ default: m.BrowserScreenImageTool })))
const BatchTimestampTool = lazy(() => import('./tools/BatchTimestampTool'))
const ImageCompressTool = lazy(() => import('./tools/ImageCompressTool'))
const MorseCodeTool = lazy(() => import('./tools/MorseCodeTool'))
const RaidCalcTool = lazy(() => import('./tools/RaidCalcTool').then((m) => ({ default: m.RaidCalcTool })))
const ImageRectCropTool = lazy(() => import('./tools/ImageRectCropTool').then((m) => ({ default: m.ImageRectCropTool })))
const SmartctlTool = lazy(() => import('./tools/SmartctlTool').then((m) => ({ default: m.SmartctlTool })))
const JsonKeyExtractTool = lazy(() => import('./tools/JsonKeyExtractTool').then((m) => ({ default: m.JsonKeyExtractTool })))
const MyIpTool = lazy(() => import('./tools/MyIpTool').then((m) => ({ default: m.MyIpTool })))
import { WatermarkOverlay, WatermarkConfig } from './components/WatermarkOverlay'
import { useI18n, type Language } from './i18n'

interface ToolItem {
  id: string
  name: string
  nameEn: string
  nameDe: string
  category: 'encode' | 'network' | 'text' | 'file' | 'life' | 'doc' | 'soft'
  icon: any
  component: ComponentType<any>
  hidden?: boolean
}

const TOOLS: ToolItem[] = [
  // 编码与格式
  { id: 'json-yaml', name: 'JSON / YAML', nameEn: 'JSON / YAML', nameDe: 'JSON / YAML', category: 'encode', icon: Braces, component: JsonYamlTool },
  { id: 'json-extract', name: 'JSON 键值提取', nameEn: 'JSON Key Extractor', nameDe: 'JSON-Schlüssel-Extraktor', category: 'encode', icon: Braces, component: JsonKeyExtractTool },
  { id: 'base64', name: 'Base64 编解码', nameEn: 'Base64 Encode/Decode', nameDe: 'Base64 Kodieren/Dekodieren', category: 'encode', icon: Binary, component: Base64Tool },
  { id: 'url', name: 'URL 编解码', nameEn: 'URL Encode/Decode', nameDe: 'URL Kodieren/Dekodieren', category: 'encode', icon: Link, component: UrlTool },
  { id: 'sql', name: 'SQL 格式化', nameEn: 'SQL Formatter', nameDe: 'SQL-Formatierer', category: 'encode', icon: Database, component: SqlTool },
  { id: 'markdown-html', name: 'Markdown 转 HTML', nameEn: 'Markdown to HTML', nameDe: 'Markdown zu HTML', category: 'encode', icon: FileCode2, component: MarkdownHtmlTool },
  { id: 'hash', name: 'Hash 哈希计算', nameEn: 'Hash Calculator', nameDe: 'Hash-Rechner', category: 'encode', icon: Hash, component: HashTool },
  { id: 'regex', name: '正则测试', nameEn: 'Regex Tester', nameDe: 'Regex-Tester', category: 'encode', icon: Regex, component: RegexTool },
  { id: 'uuid', name: 'UUID 生成', nameEn: 'UUID Generator', nameDe: 'UUID-Generator', category: 'encode', icon: Fingerprint, component: UuidTool },
  { id: 'morse', name: '摩斯电码', nameEn: 'Morse Code', nameDe: 'Morsecode', category: 'encode', icon: Binary, component: MorseCodeTool },

  // 网络与系统
  { id: 'api-tester', name: 'Web 接口测试', nameEn: 'Web API Tester', nameDe: 'Web-API-Tester', category: 'network', icon: Send, component: ApiTesterTool },
  { id: 'http', name: 'HTTP 状态码', nameEn: 'HTTP Status Codes', nameDe: 'HTTP-Statuscodes', category: 'network', icon: Globe, component: HttpStatusTool },
  { id: 'ip-calc', name: 'IP 计算器/网段', nameEn: 'IP / Subnet Calculator', nameDe: 'IP- / Subnetz-Rechner', category: 'network', icon: Network, component: IpTool },
  { id: 'my-ip', name: '本机 IP 查看', nameEn: 'My IP Address', nameDe: 'Meine IP-Adresse', category: 'network', icon: Globe, component: MyIpTool },
  { id: 'net-test', name: 'Ping / 端口测试', nameEn: 'Ping / Port Test', nameDe: 'Ping- / Port-Test', category: 'network', icon: Activity, component: NetTestTool },
  { id: 'browser-screen-image', name: '浏览器/屏幕/图片分辨率', nameEn: 'Browser / Screen / Image Res', nameDe: 'Browser- / Bildschirm- / Bildauflösung', category: 'network', icon: Monitor, component: BrowserScreenImageTool },
  { id: 'timestamp', name: '时间戳转换', nameEn: 'Timestamp Converter', nameDe: 'Zeitstempel-Konverter', category: 'network', icon: Clock, component: TimestampTool },
  { id: 'batch-timestamp', name: '时间戳批量转换', nameEn: 'Batch Timestamp', nameDe: 'Stapel-Zeitstempel', category: 'network', icon: Clock, component: BatchTimestampTool },
  { id: 'cron', name: 'Cron 解析', nameEn: 'Cron Parser', nameDe: 'Cron-Parser', category: 'network', icon: CalendarClock, component: CronTool },
  { id: 'radix', name: '进制转换', nameEn: 'Radix Converter', nameDe: 'Zahlensystem-Konverter', category: 'network', icon: Calculator, component: RadixTool },
  { id: 'byte-unit', name: '字节单位转换', nameEn: 'Byte Unit Converter', nameDe: 'Byte-Einheiten-Konverter', category: 'network', icon: HardDrive, component: ByteUnitTool },
  { id: 'raid-calc', name: 'RAID 容量计算', nameEn: 'RAID Calculator', nameDe: 'RAID-Rechner', category: 'network', icon: HardDrive, component: RaidCalcTool },
  { id: 'smartctl', name: 'smartctl 磁盘分析', nameEn: 'smartctl Analyzer', nameDe: 'smartctl-Analyse', category: 'network', icon: HardDrive, component: SmartctlTool },

  // 文本与转换
  { id: 'wordcount', name: '字数统计', nameEn: 'Word Count', nameDe: 'Wortzähler', category: 'text', icon: FileText, component: WordCountTool },
  { id: 'dedup', name: '文本去重', nameEn: 'Text Deduplicator', nameDe: 'Text-Deduplizierung', category: 'text', icon: ListFilter, component: DedupTool },
  { id: 'text-process', name: '文本处理', nameEn: 'Text Processor', nameDe: 'Textverarbeitung', category: 'text', icon: Type, component: TextProcessTool },
  { id: 'diff', name: '文本比对', nameEn: 'Text Diff', nameDe: 'Textvergleich', category: 'text', icon: GitCompare, component: TextDiffTool },
  { id: 'pinyin', name: '拼音转换', nameEn: 'Pinyin Converter', nameDe: 'Pinyin-Konverter', category: 'text', icon: Languages, component: PinyinTool },
  { id: 'full-half', name: '全半角转换', nameEn: 'Full/Half-width', nameDe: 'Voll-/Halbbreite', category: 'text', icon: ArrowLeftRight, component: FullHalfWidthTool },
  { id: 'excel-csv', name: 'Excel 转 CSV', nameEn: 'Excel to CSV', nameDe: 'Excel zu CSV', category: 'text', icon: FileSpreadsheet, component: ExcelCsvTool },

  // 文件与图片
  { id: 'img-b64', name: '图片 Base64 互转', nameEn: 'Image Base64', nameDe: 'Bild / Base64', category: 'file', icon: Image, component: ImageBase64Tool },
  { id: 'img-compress', name: '图片压缩', nameEn: 'Image Compress', nameDe: 'Bildkomprimierung', category: 'file', icon: Image, component: ImageCompressTool },
  { id: 'img-rect-crop', name: '图片区域抠图', nameEn: 'Image Rect Crop', nameDe: 'Bildbereich-Zuschnitt', category: 'file', icon: Image, component: ImageRectCropTool },
  { id: 'fileshare', name: '直链分享', nameEn: 'Direct File Share', nameDe: 'Direkte Dateifreigabe', category: 'file', icon: UploadCloud, component: FileShareTool },
  { id: 'batch-rename', name: '文件批量重命名', nameEn: 'Batch Rename', nameDe: 'Stapel-Umbenennung', category: 'file', icon: FileEdit, component: BatchRenameTool },
  { id: 'zip-creator', name: 'ZIP 打包工具', nameEn: 'ZIP Creator', nameDe: 'ZIP-Archiv-Ersteller', category: 'file', icon: Archive, component: ZipCreatorTool },

  // 效率与实用
  { id: 'qrcode', name: '二维码生成', nameEn: 'QR Code Generator', nameDe: 'QR-Code-Generator', category: 'life', icon: QrCode, component: QrCodeTool },
  { id: 'password', name: '密码生成', nameEn: 'Password Generator', nameDe: 'Passwort-Generator', category: 'life', icon: KeyRound, component: PasswordTool },
  { id: 'date-calc', name: '时间计算', nameEn: 'Date Calculator', nameDe: 'Datumsrechner', category: 'life', icon: CalendarDays, component: DateCalcTool },
  { id: 'region-code', name: '行政编码/区号', nameEn: 'Region & Area Code', nameDe: 'Regions- & Vorwahlcode', category: 'life', icon: MapPin, component: RegionCodeTool },

  { id: 'cmd-lookup', name: '常用命令', nameEn: 'Command Lookup', nameDe: 'Befehlsreferenz', category: 'doc', icon: BookOpenText, component: () => <CommandLookupTool /> },
  { id: 'downloads', name: '资源仓库', nameEn: 'Resource Downloads', nameDe: 'Ressourcen-Downloads', category: 'soft', icon: FolderDown, component: DownloadsTool },
  { id: 'admin', name: '系统管理', nameEn: 'System Admin', nameDe: 'Systemverwaltung', category: 'soft', icon: Settings, component: AdminTool, hidden: true },
]

const TOOL_GROUPS = [
  { id: 'encode', label: '编码与格式', labelEn: 'Encoding & Format', labelDe: 'Kodierung & Format' },
  { id: 'network', label: '网络与系统', labelEn: 'Network & System', labelDe: 'Netzwerk & System' },
  { id: 'text', label: '文本与转换', labelEn: 'Text & Conversion', labelDe: 'Text & Konvertierung' },
  { id: 'file', label: '文件与图片', labelEn: 'Files & Images', labelDe: 'Dateien & Bilder' },
  { id: 'life', label: '效率与实用', labelEn: 'Productivity', labelDe: 'Produktivität' },
] as const

type ThemeId = 'light' | 'dark' | 'one-dark' | 'nord' | 'tokyo-night'

const THEMES: { id: ThemeId; label: string; labelEn?: string; labelDe?: string; isDark: boolean }[] = [
  { id: 'light', label: '浅色默认', labelEn: 'Light Default', labelDe: 'Hell Standard', isDark: false },
  { id: 'dark', label: '极简暗黑', labelEn: 'Minimal Dark', labelDe: 'Minimalistisch Dunkel', isDark: true },
  { id: 'one-dark', label: 'One Dark Pro Flat', isDark: true },
  { id: 'nord', label: 'Nord Flat', isDark: true },
  { id: 'tokyo-night', label: 'Tokyo Night Flat', isDark: true },
]

export default function App() {
  const { lang, setLang, t } = useI18n()
  const [activeId, setActiveId] = useState<string>(() => {
    const hash = window.location.hash.replace(/^#/, '')
    if (hash && (hash === 'home' || TOOLS.some((t) => t.id === hash))) {
      return hash
    }
    if (window.location.pathname.replace(/\/+$/, '').endsWith('/admin')) {
      return 'admin'
    }
    return 'home'
  })
  const [cmdCat, setCmdCat] = useState<'linux' | 'sql' | 'kafka' | 'es' | 'k8s'>('linux')
  const [search, setSearch] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const [openCat, setOpenCat] = useState<string | null>(null)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [theme, setTheme] = useState<ThemeId>(() => (localStorage.getItem('theme') as ThemeId) || 'light')
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('toolocal_favorites')
      return raw ? (JSON.parse(raw) as string[]) : []
    } catch {
      return []
    }
  })
  const [recentIds, setRecentIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('toolocal_recent')
      return raw ? (JSON.parse(raw) as string[]) : []
    } catch {
      return []
    }
  })
  const [favoritesExpanded, setFavoritesExpanded] = useState(false)
  const [announcement, setAnnouncement] = useState<{ title: string; content: string; expires_at: string | null } | null>(null)

  useEffect(() => {
    fetch('api/announcement')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.item) setAnnouncement(d.item)
      })
      .catch(() => {})
  }, [])
  const [recentExpanded, setRecentExpanded] = useState(false)
  const [authChecked, setAuthChecked] = useState(false)
  const [authenticated, setAuthenticated] = useState(false)
  const [loginPassword, setLoginPassword] = useState('')
  const [loginError, setLoginError] = useState('')
  const [loginLoading, setLoginLoading] = useState(false)
  const searchInputRef = useRef<HTMLInputElement>(null)
  const searchBoxRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash.replace(/^#/, '')
      if (hash && (hash === 'home' || TOOLS.some((t) => t.id === hash))) {
        setActiveId(hash)
      } else if (!hash) {
        setActiveId('home')
      }
    }
    window.addEventListener('hashchange', handleHashChange)
    return () => window.removeEventListener('hashchange', handleHashChange)
  }, [])

  useEffect(() => {
    const targetHash = activeId === 'home' ? '' : `#${activeId}`
    if (window.location.hash !== targetHash) {
      window.history.pushState(null, '', targetHash || window.location.pathname + window.location.search)
    }
  }, [activeId])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        searchInputRef.current?.focus()
        setSearchOpen(true)
      } else if (e.key === 'Escape') {
        setSearchOpen(false)
        setOpenCat(null)
        searchInputRef.current?.blur()
      }
    }
    const onClickOutside = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setSearchOpen(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    document.addEventListener('mousedown', onClickOutside)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('mousedown', onClickOutside)
    }
  }, [])

  useEffect(() => {
    fetch('api/auth/status')
      .then((res) => res.json())
      .then((data) => {
        setAuthenticated(Boolean(data?.authenticated))
      })
      .catch(() => {
        setAuthenticated(true)
      })
      .finally(() => {
        setAuthChecked(true)
      })
  }, [])

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!loginPassword.trim()) return
    setLoginLoading(true)
    setLoginError('')
    try {
      const res = await fetch('api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: loginPassword }),
      })
      if (res.ok) {
        setAuthenticated(true)
        setLoginPassword('')
      } else {
        const data = await res.json().catch(() => ({}))
        setLoginError(data.error || t('口令错误，请重试', 'Invalid password', 'Falsches Passwort'))
      }
    } catch {
      setLoginError(t('网络请求失败', 'Network error', 'Netzwerkfehler'))
    } finally {
      setLoginLoading(false)
    }
  }

  useEffect(() => {
    const info = THEMES.find((t) => t.id === theme) || THEMES[0]
    document.documentElement.classList.toggle('dark', info.isDark)
    document.documentElement.setAttribute('data-theme', theme)
    localStorage.setItem('theme', theme)
  }, [theme])

  useEffect(() => {
    localStorage.setItem('toolocal_favorites', JSON.stringify(favoriteIds))
  }, [favoriteIds])

  useEffect(() => {
    localStorage.setItem('toolocal_recent', JSON.stringify(recentIds))
  }, [recentIds])

  useEffect(() => {
    if (activeId === 'home') return
    const exists = TOOLS.some((tool) => tool.id === activeId && !tool.hidden)
    if (!exists) return
    setRecentIds((prev) => [activeId, ...prev.filter((id) => id !== activeId)].slice(0, 20))
  }, [activeId])

  const toggleFavorite = (id: string) => {
    setFavoriteIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [id, ...prev]))
  }

  const removeRecent = (id: string) => {
    setRecentIds((prev) => prev.filter((item) => item !== id))
  }

  const favoriteTools = useMemo(
    () => favoriteIds.map((id) => TOOLS.find((t) => t.id === id && !t.hidden)).filter((t): t is ToolItem => Boolean(t)),
    [favoriteIds]
  )

  const recentTools = useMemo(
    () => recentIds.map((id) => TOOLS.find((t) => t.id === id && !t.hidden)).filter((t): t is ToolItem => Boolean(t)),
    [recentIds]
  )

  const displayedFavorites = favoritesExpanded ? favoriteTools : favoriteTools.slice(0, 5)
  const displayedRecent = recentExpanded ? recentTools : recentTools.slice(0, 5)

const TOOL_KEYWORDS: Record<string, string> = {
  'json-yaml': 'json yaml 格式化 校验 转换',
  'json-extract': 'json key value 提取 列表 按行 抽取',
  'api-tester': 'http api curl postman 接口 调试',
  'base64': 'base64 编码 解码 jwt',
  'regex': 'regex 正则 匹配 替换',
  'timestamp': 'unix 时间戳 日期 时区',
  'uuid': 'uuid guid v4 v7 生成',
  'url': 'url query 参数 编解码',
  'cron': 'cron 定时任务 crontab',
  'http': 'http 状态码 404 502',
  'sql': 'sql mysql postgres oracle 格式化',
  'radix': '进制 二进制 十六进制 hex',
  'byte-unit': '字节 kb mb gb gib 带宽',
  'raid-calc': 'raid 0 1 5 6 10 阵列 磁盘 容量 计算 冗余 热备',
  'smartctl': 'smartctl smart 硬盘 磁盘 健康 坏道 通电时间 温度 nvme sata',
  'img-rect-crop': '图片 抠图 裁剪 rect x y width height json 坐标 框选',
  'hash': 'hash md5 sha256 sha512 校验',
  'ip-calc': 'ip cidr 子网掩码 网段',
  'my-ip': 'ip 本机 公网 内网 出口 ip 查看',
  'net-test': 'ping 端口 连通性 探测',
  'img-b64': '图片 base64 转换',
  'excel-csv': 'excel xlsx csv 表格',
  'qrcode': '二维码 qrcode 扫码',
  'password': '密码 随机 口令 强度',
  'wordcount': '字数 统计 字符 行数',
  'dedup': '去重 列表 清洗',
  'text-process': '文本 大小写 驼峰 替换 排序 空白',
  'diff': 'diff 比对 差异 对比',
  'date-calc': '日期 天数 工作日 计算',
  'pinyin': '拼音 汉字 声调',
  'full-half': '全角 半角 标点',
  'region-code': '行政编码 区号 邮编 身份证 省市',
  'fileshare': '直链 分享 文件 加密 提取码',
  'cmd-lookup': '命令 linux sql kafka es k8s',
  'downloads': '软件 下载 安装包 工具 脚本 linux 资源 仓库',
}

  const searchResults = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return []
    return TOOLS.filter(
      (t) =>
        !t.hidden &&
        (t.name.toLowerCase().includes(q) ||
          t.id.includes(q) ||
          (TOOL_KEYWORDS[t.id] || '').includes(q))
    )
  }, [search])

  const activeTool = TOOLS.find((t) => t.id === activeId)
  const ActiveComponent = activeTool?.component

  const [siteInfo, setSiteInfo] = useState({ siteName: 'TooLocal', siteDescription: '内网效率工具箱' })
  useEffect(() => {
    fetch('api/ui/site-info')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.site_name || d?.site_description) {
          const name = d.site_name || 'TooLocal'
          const desc = d.site_description || ''
          setSiteInfo({ siteName: name, siteDescription: desc })
          document.title = desc ? `${name} - ${desc}` : name
        }
      })
      .catch(() => {})
  }, [])
  const [watermark, setWatermark] = useState<{ config: WatermarkConfig; ip: string }>({
    config: { enabled: false, text_prefix: 'TooLocal', opacity: 0.08, font_size: 14, show_time: false },
    ip: '',
  })

  useEffect(() => {
    const loadWatermark = () => {
      fetch('api/watermark')
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data?.config) {
            setWatermark({ config: data.config, ip: data.ip || '' })
          }
        })
        .catch(() => {})
    }
    loadWatermark()
    window.addEventListener('watermark-updated', loadWatermark)
    return () => window.removeEventListener('watermark-updated', loadWatermark)
  }, [])

  if (!authChecked) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-neutral-50 text-sm text-neutral-500 dark:bg-neutral-950 dark:text-neutral-400">
        {t('正在验证访问权限...', 'Checking access...', 'Zugriff wird geprüft...')}
      </div>
    )
  }

  if (!authenticated) {
    return (
      <div
        className="relative flex min-h-screen items-center justify-center overflow-hidden bg-neutral-50 px-4 text-neutral-900"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(0,0,0,0.035) 1px, transparent 1px), linear-gradient(to bottom, rgba(0,0,0,0.035) 1px, transparent 1px)',
          backgroundSize: '32px 32px',
        }}
      >
        <div className="pointer-events-none absolute inset-x-0 top-1/2 h-px -translate-y-24 bg-gradient-to-r from-transparent via-neutral-300/80 to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 top-1/2 h-px translate-y-24 bg-gradient-to-r from-transparent via-neutral-300/80 to-transparent" />

        <form
          onSubmit={handleLogin}
          className="relative w-full max-w-sm rounded-2xl border border-neutral-200/90 bg-white/90 p-7 shadow-lg shadow-neutral-200/50 backdrop-blur-md"
        >
          <div className="mb-6 flex flex-col items-center text-center">
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-neutral-200 bg-neutral-900 text-white shadow-xs">
              <KeyRound className="h-5 w-5" />
            </div>
            <h1 className="text-lg font-semibold tracking-tight text-neutral-950">
              {siteInfo.siteName}
            </h1>
            <p className="mt-1 text-xs text-neutral-500">
              {t('请输入当日访问口令以进入工作台', 'Enter today’s access password to continue', 'Tagespasswort eingeben')}
            </p>
          </div>

          <input
            type="password"
            value={loginPassword}
            onChange={(e) => setLoginPassword(e.target.value)}
            placeholder={t('输入访问口令...', 'Enter password...', 'Passwort eingeben...')}
            autoFocus
            className="w-full rounded-xl border border-neutral-200 bg-neutral-50/80 px-4 py-2.5 text-sm text-neutral-900 placeholder-neutral-400 outline-none transition focus:border-neutral-400 focus:bg-white focus:ring-2 focus:ring-neutral-900/5"
          />
          {loginError && (
            <p className="mt-2.5 text-center text-xs text-rose-600">{loginError}</p>
          )}
          <button
            type="submit"
            disabled={loginLoading || !loginPassword.trim()}
            className="mt-4 w-full rounded-xl bg-neutral-900 py-2.5 text-sm font-medium text-white shadow-xs transition hover:bg-neutral-800 active:scale-[0.99] disabled:opacity-40"
          >
            {loginLoading ? t('验证中...', 'Verifying...', 'Prüfe...') : t('进入工作台', 'Unlock', 'Entsperren')}
          </button>
        </form>
      </div>
    )
  }

  return (
    <div className="theme-page min-h-screen bg-neutral-50 text-neutral-900 dark:bg-neutral-950 dark:text-neutral-100">
      <WatermarkOverlay config={watermark.config} ip={watermark.ip} />
      {/* Top Navbar */}
      <header className="theme-header sticky top-0 z-40 border-b border-neutral-200/50 bg-white/80 pt-[env(safe-area-inset-top)] backdrop-blur-md dark:border-neutral-800/40 dark:bg-neutral-950/80">
        <div className="mx-auto flex h-14 w-full lg:w-[75vw] items-center justify-between gap-2.5 sm:gap-4 px-3 sm:px-6">
          {/* Brand + Nav */}
          <div className="flex items-center gap-6">
            <button
              onClick={() => setActiveId('home')}
              className="flex items-center font-semibold tracking-tight text-neutral-950 dark:text-white"
            >
              <span>{siteInfo.siteName}</span>
            </button>

            <nav className="hidden md:flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  setActiveId('home')
                  setOpenCat(null)
                }}
                className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                  activeId === 'home'
                    ? 'bg-neutral-100 text-neutral-950 dark:bg-neutral-800 dark:text-white'
                    : 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-neutral-800/60 dark:hover:text-neutral-100'
                }`}
              >
                <span>{t('首页', 'Home', 'Startseite')}</span>
              </button>

              {/* 工具菜单（含 技术工具、文档图片、效率工具） */}
              <div
                className="relative"
                onMouseEnter={() => setOpenCat('tools')}
                onMouseLeave={() => setOpenCat(null)}
              >
                <button
                  type="button"
                  onClick={() => setOpenCat(openCat === 'tools' ? null : 'tools')}
                  className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                    activeTool && ['dev', 'media', 'efficiency'].includes(activeTool.category)
                      ? 'bg-neutral-100 text-neutral-950 dark:bg-neutral-800 dark:text-white'
                      : 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-neutral-800/60 dark:hover:text-neutral-100'
                  }`}
                >
                  <span>{t('工具', 'Tools', 'Tools')}</span>
                  <ChevronDown className="h-3.5 w-3.5 opacity-60" />
                </button>

                {openCat === 'tools' && (
                  <div className="absolute left-0 top-full z-50 pt-1.5 w-[520px] max-w-[calc(100vw-2rem)]">
                    <div className="theme-surface grid max-h-[calc(100vh-4.5rem)] overflow-y-auto grid-cols-3 gap-3 rounded-xl border border-neutral-200/60 bg-white p-3 shadow-lg dark:border-neutral-800/60 dark:bg-neutral-900">
                      {TOOL_GROUPS.map((grp) => {
                        const items = TOOLS.filter((t) => !t.hidden && t.category === grp.id)
                        return (
                          <div key={grp.id} className="flex flex-col gap-1">
                            <div className="px-2 py-1 text-xs font-semibold text-neutral-400">{lang === 'de' ? grp.labelDe : lang === 'en' ? grp.labelEn : grp.label}</div>
                            {items.map((tool) => {
                              const Icon = tool.icon
                              const active = tool.id === activeId
                              return (
                                <button
                                  key={tool.id}
                                  onClick={() => {
                                    setActiveId(tool.id)
                                    setOpenCat(null)
                                  }}
                                  className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-xs transition ${
                                    active
                                      ? 'bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900'
                                      : 'text-neutral-700 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-800'
                                  }`}
                                >
                                  <Icon className="h-3.5 w-3.5 shrink-0" />
                                  <span className="truncate">{lang === 'de' ? tool.nameDe : lang === 'en' ? tool.nameEn : tool.name}</span>
                                </button>
                              )
                            })}
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* 文档菜单（含常用命令分类） */}
              <div
                className="relative"
                onMouseEnter={() => setOpenCat('doc')}
                onMouseLeave={() => setOpenCat(null)}
              >
                <button
                  type="button"
                  onClick={() => {
                    setCmdCat('linux')
                    setActiveId('cmd-lookup')
                    setOpenCat(null)
                  }}
                  className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                    activeTool?.category === 'doc'
                      ? 'bg-neutral-100 text-neutral-950 dark:bg-neutral-800 dark:text-white'
                      : 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-neutral-800/60 dark:hover:text-neutral-100'
                  }`}
                >
                  <span>{t('文档', 'Docs', 'Doku')}</span>
                  <ChevronDown className="h-3.5 w-3.5 opacity-60" />
                </button>

                {openCat === 'doc' && (
                  <div className="absolute left-0 top-full z-50 pt-1.5 w-48 max-w-[calc(100vw-2rem)]">
                    <div className="theme-surface flex max-h-[calc(100vh-4.5rem)] overflow-y-auto flex-col gap-1 rounded-xl border border-neutral-200/60 bg-white p-1.5 shadow-lg dark:border-neutral-800/60 dark:bg-neutral-900">
                      {[
                        { id: 'linux' as const, label: 'Linux 常用命令', labelEn: 'Linux Commands', labelDe: 'Linux-Befehle' },
                        { id: 'sql' as const, label: '关系型数据库 SQL', labelEn: 'Relational SQL', labelDe: 'Relationale SQL' },
                        { id: 'kafka' as const, label: 'Kafka 常用命令', labelEn: 'Kafka Commands', labelDe: 'Kafka-Befehle' },
                        { id: 'es' as const, label: 'Elasticsearch API', labelEn: 'Elasticsearch API', labelDe: 'Elasticsearch API' },
                        { id: 'k8s' as const, label: 'Kubernetes 命令', labelEn: 'Kubernetes Commands', labelDe: 'Kubernetes-Befehle' },
                      ].map((c) => (
                        <button
                          key={c.id}
                          onClick={() => {
                            setCmdCat(c.id)
                            setActiveId('cmd-lookup')
                            setOpenCat(null)
                          }}
                          className={`flex w-full items-center rounded-lg px-2.5 py-2 text-left text-xs transition ${
                            activeId === 'cmd-lookup' && cmdCat === c.id
                              ? 'bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900'
                              : 'text-neutral-700 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-800'
                          }`}
                        >
                          {lang === 'de' ? c.labelDe : lang === 'en' ? c.labelEn : c.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* 软件菜单 */}
              <button
                type="button"
                onClick={() => setActiveId('downloads')}
                className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                  activeTool?.category === 'soft'
                    ? 'bg-neutral-100 text-neutral-950 dark:bg-neutral-800 dark:text-white'
                    : 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-neutral-800/60 dark:hover:text-neutral-100'
                }`}
              >
                <span>{t('软件', 'Software', 'Software')}</span>
              </button>
            </nav>
          </div>

          {/* Search & Theme */}
          <div className="flex min-w-0 items-center gap-2">
            <div ref={searchBoxRef} className="relative min-w-0 flex-1 sm:flex-initial">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-neutral-400" />
              <input
                ref={searchInputRef}
                value={search}
                onFocus={() => setSearchOpen(true)}
                onChange={(e) => {
                  setSearch(e.target.value)
                  setSearchOpen(true)
                }}
                placeholder={t('搜索工具 (⌘K)', 'Search tools (⌘K)', 'Tools suchen (⌘K)')}
                className="theme-input h-9 w-full sm:w-56 rounded-lg border border-neutral-200 bg-neutral-50 py-1.5 pl-8 pr-7 text-sm outline-none transition focus:border-neutral-400 focus:bg-white dark:border-neutral-800 dark:bg-neutral-900 dark:focus:border-neutral-600"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch('')
                    searchInputRef.current?.focus()
                  }}
                  aria-label="清空搜索"
                  className="absolute right-2 top-2.5 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
              {searchOpen && search.trim() && (
                <div className="theme-surface absolute right-0 top-full z-50 mt-1.5 w-[calc(100vw-2rem)] sm:w-64 rounded-xl border border-neutral-200 bg-white p-1.5 shadow-lg dark:border-neutral-800 dark:bg-neutral-900">
                  {searchResults.length > 0 ? (
                    <div className="max-h-72 overflow-y-auto">
                      {searchResults.map((tool) => {
                        const Icon = tool.icon
                        return (
                          <button
                            key={tool.id}
                            onClick={() => {
                              setActiveId(tool.id)
                              setSearch('')
                              setSearchOpen(false)
                            }}
                            className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm text-neutral-700 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-800"
                          >
                            <Icon className="h-4 w-4 shrink-0" />
                            <span className="truncate">{tool.name}</span>
                          </button>
                        )
                      })}
                    </div>
                  ) : (
                    <div className="px-3 py-4 text-center text-xs text-neutral-400">
                      {t('未找到匹配的工具', 'No matching tools found', 'Keine passenden Tools gefunden')}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="relative hidden sm:flex shrink-0 items-center">
              <Languages className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-neutral-500" />
              <select
                value={lang}
                onChange={(e) => setLang(e.target.value as Language)}
                title={t('切换语言 (中文 / English / Deutsch)', 'Switch Language (中文 / English / Deutsch)', 'Sprache wechseln (中文 / English / Deutsch)')}
                className="theme-input h-9 appearance-none cursor-pointer rounded-lg border border-neutral-200/60 bg-white pl-8 pr-7 text-xs font-medium text-neutral-700 outline-none transition hover:bg-neutral-100 dark:border-neutral-800/50 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800"
              >
                <option value="zh">中文</option>
                <option value="en">English</option>
                <option value="de">Deutsch</option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-2 h-3.5 w-3.5 text-neutral-400" />
            </div>

            <div className="relative hidden sm:flex shrink-0 items-center">
              <Palette className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-neutral-500" />
              <select
                value={theme}
                onChange={(e) => setTheme(e.target.value as ThemeId)}
                title={t('切换主题', 'Switch Theme', 'Design wechseln')}
                className="theme-input h-9 appearance-none cursor-pointer rounded-lg border border-neutral-200/60 bg-white pl-8 pr-7 text-xs font-medium text-neutral-700 outline-none transition hover:bg-neutral-100 dark:border-neutral-800/50 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800"
              >
                {THEMES.map((th) => (
                  <option key={th.id} value={th.id}>{lang === 'de' && th.labelDe ? th.labelDe : lang === 'en' && th.labelEn ? th.labelEn : th.label}</option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2 h-3.5 w-3.5 text-neutral-400" />
            </div>

            <button
              type="button"
              onClick={() => setMobileOpen(!mobileOpen)}
              className="theme-input inline-flex h-10 w-10 sm:h-9 sm:w-9 items-center justify-center rounded-lg border border-neutral-200/60 bg-white text-neutral-700 md:hidden dark:border-neutral-800/50 dark:bg-neutral-900 dark:text-neutral-200"
              aria-label="菜单"
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="theme-surface border-t border-neutral-200/50 bg-white px-3 py-3 md:hidden dark:border-neutral-800/40 dark:bg-neutral-900">
            <div className="flex flex-col gap-1">
              <button
                onClick={() => { setActiveId('home'); setMobileOpen(false) }}
                className="min-h-[44px] rounded-lg px-3 py-2 text-left text-sm font-medium hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                {t('全部工具首页', 'All Tools Home', 'Alle Tools (Startseite)')}
              </button>
              <button
                onClick={() => { setCmdCat('linux'); setActiveId('cmd-lookup'); setMobileOpen(false) }}
                className="min-h-[44px] rounded-lg px-3 py-2 text-left text-sm font-medium hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                {t('文档 · 常用命令', 'Docs · Commands', 'Doku · Befehle')}
              </button>
              <button
                onClick={() => { setActiveId('downloads'); setMobileOpen(false) }}
                className="min-h-[44px] rounded-lg px-3 py-2 text-left text-sm font-medium hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                {t('资源 · 软件与脚本', 'Resources · Software', 'Ressourcen · Software')}
              </button>
              <div className="mt-2 flex items-center justify-between border-t border-neutral-200/50 pt-3 px-3 dark:border-neutral-800/40">
                <span className="flex items-center gap-2 text-xs font-medium text-neutral-500 dark:text-neutral-400">
                  <Languages className="h-3.5 w-3.5" />
                  <span>{t('语言', 'Language', 'Sprache')}</span>
                </span>
                <select
                  value={lang}
                  onChange={(e) => setLang(e.target.value as Language)}
                  title={t('语言', 'Language', 'Sprache')}
                  className="theme-input h-9 cursor-pointer rounded-lg border border-neutral-200/60 bg-white px-2.5 text-xs font-medium text-neutral-700 outline-none dark:border-neutral-800/50 dark:bg-neutral-900 dark:text-neutral-200"
                >
                  <option value="zh">中文</option>
                  <option value="en">English</option>
                  <option value="de">Deutsch</option>
                </select>
              </div>
              <div className="mt-2 flex items-center justify-between border-t border-neutral-200/50 pt-3 px-3 dark:border-neutral-800/40">
                <span className="flex items-center gap-2 text-xs font-medium text-neutral-500 dark:text-neutral-400">
                  <Palette className="h-3.5 w-3.5" />
                  <span>{t('界面主题', 'Theme', 'Design')}</span>
                </span>
                <select
                  value={theme}
                  onChange={(e) => setTheme(e.target.value as ThemeId)}
                  title={t('切换主题', 'Switch Theme', 'Design wechseln')}
                  className="theme-input h-9 cursor-pointer rounded-lg border border-neutral-200/60 bg-white px-2.5 text-xs font-medium text-neutral-700 outline-none dark:border-neutral-800/50 dark:bg-neutral-900 dark:text-neutral-200"
                >
                  {THEMES.map((th) => (
                    <option key={th.id} value={th.id}>{lang === 'de' && th.labelDe ? th.labelDe : lang === 'en' && th.labelEn ? th.labelEn : th.label}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full lg:w-[75vw] px-3 py-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:px-6 sm:py-5">
        {activeId !== 'home' && (
          <div className="mb-3 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setActiveId('home')}
              className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium text-neutral-500 transition hover:bg-neutral-200/60 hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-neutral-800/60 dark:hover:text-neutral-100"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>{t('返回全部工具', 'Back to All Tools', 'Zurück zu allen Tools')}</span>
            </button>
            {TOOLS.some((t) => t.id === activeId && !t.hidden) && (
              <button
                type="button"
                onClick={() => toggleFavorite(activeId)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                  favoriteIds.includes(activeId)
                    ? 'border-amber-300/70 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300'
                    : 'border-neutral-200/70 bg-white/80 text-neutral-600 hover:bg-neutral-100 dark:border-neutral-800/60 dark:bg-neutral-900/50 dark:text-neutral-300 dark:hover:bg-neutral-800/60'
                }`}
              >
                <Star className={`h-3.5 w-3.5 ${favoriteIds.includes(activeId) ? 'fill-current' : ''}`} />
                <span>{favoriteIds.includes(activeId) ? t('已收藏', 'Favorited', 'Favorit') : t('加入收藏', 'Add Favorite', 'Favorisieren')}</span>
              </button>
            )}
          </div>
        )}
        {activeId === 'cmd-lookup' ? (
          <Suspense fallback={<div className="py-12 text-center text-sm text-neutral-400">{t('加载中...', 'Loading...', 'Wird geladen...')}</div>}>
            <CommandLookupTool initialCat={cmdCat} />
          </Suspense>
        ) : ActiveComponent ? (
          <Suspense fallback={<div className="py-12 text-center text-sm text-neutral-400">{t('加载中...', 'Loading...', 'Wird geladen...')}</div>}>
            <ActiveComponent />
          </Suspense>
        ) : (
          <div className="flex flex-col gap-6">
            {announcement && (
              <div className="max-h-32 overflow-y-auto rounded-2xl border border-amber-200/80 bg-amber-50/70 px-4 py-3 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold">{announcement.title || t('系统公告', 'Announcement', 'Ankündigung')}</span>
                  {announcement.expires_at && (
                    <span className="text-[11px] opacity-75">
                      {t('有效期至', 'Expires', 'Gültig bis')}: {new Date(announcement.expires_at).toLocaleString()}
                    </span>
                  )}
                </div>
                <p className="mt-1 whitespace-pre-wrap leading-relaxed">{announcement.content}</p>
              </div>
            )}
            {/* 首页顶部：收藏 + 最近使用（各最多显示 5 个） */}
            <div className="flex flex-col gap-4 rounded-2xl border border-neutral-200/60 bg-white/60 p-4 dark:border-neutral-800/50 dark:bg-neutral-900/30">
              <section className="flex flex-col gap-2.5">
                <div className="flex items-center justify-between">
                  <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                    <Star className="h-3.5 w-3.5 text-amber-500" />
                    <span>{t('我的收藏', 'Favorites', 'Favoriten')}</span>
                  </h2>
                  {favoriteTools.length > 5 && (
                    <button
                      type="button"
                      onClick={() => setFavoritesExpanded((v) => !v)}
                      className="text-[11px] font-medium text-neutral-500 transition hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-100"
                    >
                      {favoritesExpanded
                        ? t('收起', 'Collapse', 'Einklappen')
                        : t(`展开全部 (${favoriteTools.length})`, `Show all (${favoriteTools.length})`, `Alle (${favoriteTools.length})`)}
                    </button>
                  )}
                </div>
                {displayedFavorites.length > 0 ? (
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-5">
                    {displayedFavorites.map((tool) => {
                      const Icon = tool.icon
                      return (
                        <div
                          key={tool.id}
                          className="group theme-surface relative flex min-h-[44px] items-center rounded-xl border border-neutral-200/60 bg-white/95 transition hover:border-neutral-300 hover:bg-neutral-50 dark:border-neutral-800/50 dark:bg-neutral-900/60 dark:hover:bg-neutral-800/70"
                        >
                          <button
                            type="button"
                            onClick={() => setActiveId(tool.id)}
                            className="flex min-w-0 flex-1 items-center gap-2.5 px-3 py-2.5 text-left text-sm font-medium text-neutral-800 active:scale-[0.98] dark:text-neutral-200"
                          >
                            <Icon className="h-4 w-4 shrink-0 text-neutral-500 dark:text-neutral-400" />
                            <span className="truncate">{lang === 'de' ? tool.nameDe : lang === 'en' ? tool.nameEn : tool.name}</span>
                          </button>
                          <button
                            type="button"
                            title={t('取消收藏', 'Remove favorite', 'Favorit entfernen')}
                            onClick={() => toggleFavorite(tool.id)}
                            className="mr-1.5 rounded-md p-1 text-amber-500 transition hover:bg-amber-500/10"
                          >
                            <Star className="h-3.5 w-3.5 fill-current" />
                          </button>
                        </div>
                      )
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-neutral-400 dark:text-neutral-500">
                    {t('暂无收藏，点击下方任意工具、文档或软件卡片右侧星标即可加入收藏', 'No favorites yet. Click the star icon on any item below to add.', 'Noch keine Favoriten. Klicken Sie auf das Stern-Symbol unten.')}
                  </p>
                )}
              </section>

              <div className="h-px bg-neutral-200/60 dark:bg-neutral-800/60" />

              <section className="flex flex-col gap-2.5">
                <div className="flex items-center justify-between">
                  <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                    <Clock className="h-3.5 w-3.5 text-blue-500" />
                    <span>{t('最近使用', 'Recently Used', 'Zuletzt verwendet')}</span>
                  </h2>
                  {recentTools.length > 5 && (
                    <button
                      type="button"
                      onClick={() => setRecentExpanded((v) => !v)}
                      className="text-[11px] font-medium text-neutral-500 transition hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-100"
                    >
                      {recentExpanded
                        ? t('收起', 'Collapse', 'Einklappen')
                        : t(`展开全部 (${recentTools.length})`, `Show all (${recentTools.length})`, `Alle (${recentTools.length})`)}
                    </button>
                  )}
                </div>
                {displayedRecent.length > 0 ? (
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-5">
                    {displayedRecent.map((tool) => {
                      const Icon = tool.icon
                      const isFav = favoriteIds.includes(tool.id)
                      return (
                        <div
                          key={tool.id}
                          className="group theme-surface relative flex min-h-[44px] items-center rounded-xl border border-neutral-200/60 bg-white/95 transition hover:border-neutral-300 hover:bg-neutral-50 dark:border-neutral-800/50 dark:bg-neutral-900/60 dark:hover:bg-neutral-800/70"
                        >
                          <button
                            type="button"
                            onClick={() => setActiveId(tool.id)}
                            className="flex min-w-0 flex-1 items-center gap-2.5 px-3 py-2.5 text-left text-sm font-medium text-neutral-800 active:scale-[0.98] dark:text-neutral-200"
                          >
                            <Icon className="h-4 w-4 shrink-0 text-neutral-500 dark:text-neutral-400" />
                            <span className="truncate">{lang === 'de' ? tool.nameDe : lang === 'en' ? tool.nameEn : tool.name}</span>
                          </button>
                          <div className="mr-1 flex items-center gap-0.5">
                            <button
                              type="button"
                              title={isFav ? t('取消收藏', 'Remove favorite', 'Favorit entfernen') : t('加入收藏', 'Add favorite', 'Favorisieren')}
                              onClick={() => toggleFavorite(tool.id)}
                              className={`rounded-md p-1 transition ${
                                isFav
                                  ? 'text-amber-500 hover:bg-amber-500/10'
                                  : 'text-neutral-300 opacity-0 group-hover:opacity-100 hover:text-amber-500 dark:text-neutral-600'
                              }`}
                            >
                              <Star className={`h-3.5 w-3.5 ${isFav ? 'fill-current' : ''}`} />
                            </button>
                            <button
                              type="button"
                              title={t('从最近使用中移除', 'Remove from recent', 'Aus Verlauf entfernen')}
                              onClick={() => removeRecent(tool.id)}
                              className="rounded-md p-1 text-neutral-400 opacity-0 transition group-hover:opacity-100 hover:bg-neutral-200/60 hover:text-neutral-700 dark:hover:bg-neutral-700/60 dark:hover:text-neutral-200"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-neutral-400 dark:text-neutral-500">
                    {t('暂无最近使用记录，打开任意工具、文档或软件后会自动记录', 'No recent items yet. Open any tool, doc, or software to record.', 'Noch keine Einträge.')}
                  </p>
                )}
              </section>
            </div>

            <div>
              <h1 className="text-xl font-semibold tracking-tight text-neutral-950 dark:text-neutral-50">
                {t('全部工具导航', 'All Tools', 'Alle Tools')}
              </h1>
              <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
                {t('点击任意卡片直接进入对应工具、文档或软件下载页面', 'Click any card to open the tool, documentation, or downloads', 'Klicken Sie auf eine Karte, um das Tool, die Dokumentation oder Downloads zu öffnen')}
              </p>
            </div>
            {[
              ...TOOL_GROUPS,
              { id: 'doc' as const, label: '文档', labelEn: 'Documentation', labelDe: 'Dokumentation' },
              { id: 'soft' as const, label: '软件', labelEn: 'Software', labelDe: 'Software' },
            ].map((grp) => {
              const items = TOOLS.filter((tool) => !tool.hidden && tool.category === grp.id)
              return (
                <section key={grp.id} className="flex flex-col gap-3">
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
                    {lang === 'de' ? grp.labelDe : lang === 'en' ? grp.labelEn : grp.label}
                  </h2>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                    {items.map((tool) => {
                      const Icon = tool.icon
                      const isFav = favoriteIds.includes(tool.id)
                      return (
                        <div
                          key={tool.id}
                          className="group theme-surface relative flex min-h-[44px] items-center rounded-xl border border-neutral-200/50 bg-white/90 transition hover:border-neutral-300 hover:bg-neutral-50 dark:border-neutral-800/40 dark:bg-neutral-900/50 dark:hover:bg-neutral-800/60"
                        >
                          <button
                            onClick={() => setActiveId(tool.id)}
                            className="flex min-w-0 flex-1 items-center gap-2.5 px-3 sm:px-3.5 py-2.5 sm:py-3 text-left text-sm font-medium text-neutral-800 active:scale-[0.98] dark:text-neutral-200"
                          >
                            <Icon className="h-4 w-4 shrink-0 text-neutral-500 dark:text-neutral-400" />
                            <span className="truncate">{lang === 'de' ? tool.nameDe : lang === 'en' ? tool.nameEn : tool.name}</span>
                          </button>
                          <button
                            type="button"
                            title={isFav ? t('取消收藏', 'Remove favorite', 'Favorit entfernen') : t('加入收藏', 'Add favorite', 'Favorisieren')}
                            onClick={() => toggleFavorite(tool.id)}
                            className={`mr-2 rounded-md p-1 transition ${
                              isFav
                                ? 'text-amber-500 hover:bg-amber-500/10'
                                : 'text-neutral-300 opacity-0 group-hover:opacity-100 hover:text-amber-500 dark:text-neutral-600'
                            }`}
                          >
                            <Star className={`h-3.5 w-3.5 ${isFav ? 'fill-current' : ''}`} />
                          </button>
                        </div>
                      )
                    })}
                  </div>
                </section>
              )
            })}
          </div>
        )}
      </main>
    </div>
  )
}
