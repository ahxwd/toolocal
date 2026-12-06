import { useEffect, useMemo, useRef, useState } from 'react'
import { Search, ChevronDown, ChevronUp, Plus, Pencil, Trash2 } from 'lucide-react'
import { ToolCard, CopyButton, btnPrimary, btnSecondary, inputCls } from '../components/ToolLayout'
import { useI18n } from '../i18n'

type Category = 'all' | 'kafka' | 'es' | 'k8s' | 'linux' | 'sql'

interface CmdItem {
  cat: 'kafka' | 'es' | 'k8s' | 'linux' | 'sql'
  title: string
  cmd: string
  desc: string
  params: string
  metrics: string
}

const COMMANDS: CmdItem[] = [
  // Kafka
  {
    cat: 'kafka',
    title: '查看 Topic 列表',
    cmd: 'kafka-topics.sh --bootstrap-server localhost:9092 --list',
    desc: '列出集群中所有 Topic',
    params: '--bootstrap-server：指定 Kafka Broker 地址；--list：仅列出 Topic 名称。',
    metrics: '每行输出一个 Topic 名称，包含内部主题（如 __consumer_offsets）。',
  },
  {
    cat: 'kafka',
    title: '查看 Topic 详情',
    cmd: 'kafka-topics.sh --bootstrap-server localhost:9092 --describe --topic my-topic',
    desc: '查看分区、Leader 与 ISR 分布',
    params: '--describe：输出分区元数据；--topic：指定目标 Topic。',
    metrics: '关注 Leader（当前主副本）、Replicas（所有副本节点）、Isr（同步副本集合，若少于 Replicas 说明存在副本同步延迟）。',
  },
  {
    cat: 'kafka',
    title: '查看消费组列表',
    cmd: 'kafka-consumer-groups.sh --bootstrap-server localhost:9092 --list',
    desc: '列出当前所有消费组 ID',
    params: '--bootstrap-server：Broker 地址；--list：列出所有活跃及已提交过 Offset 的消费组。',
    metrics: '每行一个 Group ID，可用于后续 --describe 排查积压。',
  },
  {
    cat: 'kafka',
    title: '查看消费组积压',
    cmd: 'kafka-consumer-groups.sh --bootstrap-server localhost:9092 --describe --group my-group',
    desc: '查看消费组 Offset 与 LAG 延迟',
    params: '--describe：查看消费进度；--group：指定消费组名称。',
    metrics: 'CURRENT-OFFSET（当前已消费位置）、LOG-END-OFFSET（最新消息位置）、LAG（未消费积压量，持续增长说明消费能力不足或卡死）。',
  },
  {
    cat: 'kafka',
    title: '控制台消费消息',
    cmd: 'kafka-console-consumer.sh --bootstrap-server localhost:9092 --topic my-topic --from-beginning',
    desc: '从头消费并查看指定 Topic 消息',
    params: '--from-beginning：从最早可用 Offset 开始读取；可加 --max-messages 10 限制条数。',
    metrics: '标准输出逐行打印消息体，按 Ctrl+C 退出。',
  },

  // Elasticsearch
  {
    cat: 'es',
    title: '查看集群健康状态',
    cmd: 'GET /_cluster/health?pretty',
    desc: '检查 green / yellow / red 状态与节点数',
    params: '?pretty：格式化 JSON 输出。',
    metrics: 'status 为 green 表示全部主副分片正常；yellow 表示副本未分配；red 表示主分片缺失。关注 unassigned_shards 与 active_shards_percent_as_number。',
  },
  {
    cat: 'es',
    title: '查看所有索引',
    cmd: 'GET /_cat/indices?v&s=store.size:desc',
    desc: '按存储大小降序列出索引',
    params: 'v：显示表头；s=store.size:desc：按占用空间从大到小排序。',
    metrics: 'health（健康度）、pri/rep（主/副分片数）、docs.count（文档数）、store.size（总存储大小）。',
  },
  {
    cat: 'es',
    title: '查看节点状态',
    cmd: 'GET /_cat/nodes?v&h=ip,name,heap.percent,ram.percent,cpu,load_1m,node.role,master',
    desc: '查看节点 CPU、内存、堆内存与角色',
    params: 'v：显示表头；h=...：指定只输出关键列。',
    metrics: 'heap.percent 长期 >75% 易触发频繁 GC；cpu 与 load_1m 过高需排查慢查询；master 列带 * 表示当前主节点。',
  },
  {
    cat: 'es',
    title: '查看磁盘分配 (Allocation)',
    cmd: 'GET /_cat/allocation?v',
    desc: '查看各节点分片数与磁盘占用情况',
    params: 'v：显示表头；展示每个节点的分片分布与磁盘水位。',
    metrics: 'shards（节点分片数）、disk.used / disk.avail（已用/可用空间）、disk.percent（超过 85% 会触发低水位停止分配新分片）。',
  },
  {
    cat: 'es',
    title: '查看线程池 (Thread Pool)',
    cmd: 'GET /_cat/thread_pool?v&h=node_name,name,active,queue,rejected',
    desc: '排查 search / write 队列堆积与拒绝数',
    params: 'h=...：过滤节点名、线程池名、活跃线程、排队数、拒绝数。',
    metrics: '关注 search 和 write 的 queue 与 rejected；rejected > 0 说明集群已过载并开始拒绝请求。',
  },
  {
    cat: 'es',
    title: '查看分片分配',
    cmd: 'GET /_cat/shards?v',
    desc: '排查未分配分片 (UNASSIGNED)',
    params: 'v：显示表头；可追加 &h=index,shard,prirep,state,unassigned.reason。',
    metrics: 'state 为 STARTED 表示正常；UNASSIGNED 需结合 unassigned.reason（如节点离线、磁盘满）排查。',
  },
  {
    cat: 'es',
    title: '查看索引 Mapping',
    cmd: 'GET /my-index/_mapping?pretty',
    desc: '获取指定索引字段映射结构',
    params: 'my-index：替换为实际索引名；?pretty：美化输出。',
    metrics: '查看字段类型（keyword / text / date / long）及分词器 analyzer 配置，确认是否支持聚合或精确匹配。',
  },
  {
    cat: 'es',
    title: 'DSL 条件查询',
    cmd: 'POST /my-index/_search\n{\n  "query": { "match": { "message": "error" } },\n  "size": 20\n}',
    desc: '按关键词检索最近 20 条文档',
    params: 'match：分词匹配；size：返回条数（默认 10）。',
    metrics: '关注 took（查询耗时 ms）、hits.total.value（命中总数）及 hits.hits（具体文档列表）。',
  },

  // Kubernetes
  {
    cat: 'k8s',
    title: '查看所有命名空间 Pod',
    cmd: 'kubectl get pods -A -o wide',
    desc: '查看全部 Pod 状态、IP 与所在节点',
    params: '-A：所有命名空间；-o wide：额外显示 Pod IP 与所在 Node。',
    metrics: 'READY（就绪容器数/总数）、STATUS（Running/Pending/CrashLoopBackOff）、RESTARTS（重启次数，持续增加说明容器异常退出）。',
  },
  {
    cat: 'k8s',
    title: '查看 Pod 日志',
    cmd: 'kubectl logs -f --tail=200 -n <ns> <pod-name>',
    desc: '实时跟踪最近 200 行容器日志',
    params: '-f：持续跟踪；--tail=200：仅拉取末尾 200 行；-n：命名空间；多容器 Pod 需加 -c <container>。',
    metrics: '实时输出容器标准输出/错误日志，若需查看崩溃前日志可加 --previous。',
  },
  {
    cat: 'k8s',
    title: '进入容器终端',
    cmd: 'kubectl exec -it -n <ns> <pod-name> -- /bin/sh',
    desc: '交互式进入运行中的容器',
    params: '-it：分配伪终端并保持标准输入；若容器内有 bash 可将 /bin/sh 换为 /bin/bash。',
    metrics: '成功进入后可直接在容器内执行诊断命令（如 ps、netstat、curl）。',
  },
  {
    cat: 'k8s',
    title: '从容器内下载文件',
    cmd: 'kubectl cp <ns>/<pod-name>:/path/in/container ./local-file',
    desc: '将容器内的日志或文件拷贝到本地',
    params: '格式为 <命名空间>/<Pod名>:<容器内绝对路径> <本地路径>；容器内需包含 tar 命令。',
    metrics: '无报错即表示传输完成，可通过 ls -lh ./local-file 校验文件大小。',
  },
  {
    cat: 'k8s',
    title: '上传文件到容器内',
    cmd: 'kubectl cp ./local-file <ns>/<pod-name>:/path/in/container',
    desc: '将本地文件拷贝到指定容器目录',
    params: '格式为 <本地路径> <命名空间>/<Pod名>:<容器内目标路径>。',
    metrics: '传输完成后可通过 kubectl exec 进入容器 ls 确认文件权限与内容。',
  },
  {
    cat: 'k8s',
    title: '查看资源详情与事件',
    cmd: 'kubectl describe pod -n <ns> <pod-name>',
    desc: '排查 Pending / CrashLoopBackOff 原因',
    params: 'describe pod：输出 Pod 完整配置、状态条件与最近事件。',
    metrics: '重点看最底部的 Events 区域（如 FailedScheduling、ImagePullBackOff、OOMKilled 等具体报错）。',
  },
  {
    cat: 'k8s',
    title: '查看节点资源占用',
    cmd: 'kubectl top nodes && kubectl top pods -A',
    desc: '查看节点与 Pod 的 CPU / 内存使用',
    params: '依赖集群已安装 metrics-server；-A 列出所有命名空间 Pod。',
    metrics: '关注 CPU% 与 MEMORY%，节点接近 90% 以上可能触发驱逐（Eviction）或调度失败。',
  },

  // Linux
  {
    cat: 'linux',
    title: 'tcpdump 网络抓包',
    cmd: 'tcpdump -i any -nn -s 0 port 8080 -w capture.pcap',
    desc: '抓取指定端口的完整数据包并保存为 pcap 文件',
    params: '-i any：监听所有网卡；-nn：不解析主机名和端口名；-s 0：抓取完整数据包不截断；-w：写入文件供 Wireshark 分析。',
    metrics: '按 Ctrl+C 停止后输出 packets captured（捕获包数）与 packets dropped by kernel（内核丢包数，应为 0）。',
  },
  {
    cat: 'linux',
    title: 'curl 下载图片或文件',
    cmd: 'curl -L -o image.png "https://example.com/pic.png"',
    desc: '自动跟随重定向并保存为指定文件名',
    params: '-L：跟随 301/302 重定向；-o：指定本地保存文件名（大写 -O 则保留原文件名）。',
    metrics: '终端显示下载进度、总大小、平均速率与耗时，完成后可用 file image.png 验证文件类型。',
  },
  {
    cat: 'linux',
    title: 'grep 检索日志关键字',
    cmd: 'grep -rn --color=auto -C 5 "ERROR" /var/log/app.log',
    desc: '递归搜索关键字并显示前后 5 行上下文',
    params: '-r：递归目录；-n：显示行号；-C 5：显示匹配行前后各 5 行（-A 仅后、-B 仅前）；-i 可忽略大小写。',
    metrics: '输出格式为 行号:匹配内容，快速定位异常堆栈上下文。',
  },
  {
    cat: 'linux',
    title: 'zip 压缩日志文件',
    cmd: 'zip -r logs_$(date +%F).zip /var/log/app/*.log',
    desc: '按当天日期打包压缩日志文件',
    params: '-r：递归压缩目录；$(date +%F) 自动生成 YYYY-MM-DD 格式日期。',
    metrics: '输出每个文件的 deflated 压缩率（如 85%），完成后可用 unzip -l 查看压缩包内容。',
  },
  {
    cat: 'linux',
    title: 'find 查找指定时间后的日志',
    cmd: 'find /var/log -type f -name "*.log" -newermt "2026-12-01 00:00:00"',
    desc: '查找指定时间点之后修改过的日志文件',
    params: '-type f：仅查普通文件；-name：文件名通配；-newermt：修改时间晚于指定时间（也可使用 -mtime -1 查 24 小时内）。',
    metrics: '逐行输出符合条件的文件完整路径，可配合 | xargs ls -lh 查看大小。',
  },
  {
    cat: 'linux',
    title: '查看大文件末尾并过滤',
    cmd: 'tail -n 500 -f /var/log/app.log | grep -i "exception"',
    desc: '实时追踪日志并高亮过滤异常信息',
    params: '-n 500：先输出最后 500 行；-f：持续监听文件新增内容；grep -i：忽略大小写过滤。',
    metrics: '实时输出包含 exception 的日志行，适合线上发布或压测时观察异常。',
  },
  {
    cat: 'linux',
    title: '查看端口占用进程',
    cmd: 'ss -tulnp | grep :8080',
    desc: '快速定位监听指定端口的进程与 PID',
    params: '-t：TCP；-u：UDP；-l：仅监听状态；-n：显示数字端口；-p：显示进程名与 PID（需 root 或对应用户权限）。',
    metrics: '关注 Local Address:Port（监听地址，0.0.0.0 表示对外暴露，127.0.0.1 仅本机）及末尾 users:(("proc",pid=...))。',
  },
  {
    cat: 'linux',
    title: '查看磁盘空间使用率',
    cmd: 'df -hT',
    desc: '查看各挂载点文件系统类型与剩余空间',
    params: '-h：人类可读单位（GB/MB）；-T：显示文件系统类型（ext4/xfs 等）。',
    metrics: '重点关注 Use%（超过 85% 需清理或扩容）和 Avail（剩余可用空间）。',
  },
  {
    cat: 'linux',
    title: '排查大目录与大文件',
    cmd: 'du -sh * | sort -rh | head -n 20',
    desc: '统计当前目录下占用空间最大的前 20 项',
    params: '-s：汇总每个参数大小；-h：人类可读；sort -rh：按人类可读数值倒序；head -n 20：取前 20 条。',
    metrics: '快速定位吃满磁盘的日志目录或临时文件。',
  },
  {
    cat: 'linux',
    title: '查看内存与 Swap 使用',
    cmd: 'free -h',
    desc: '查看物理内存、缓存及 Swap 占用情况',
    params: '-h：以 GB/MB 自动换算显示。',
    metrics: '重点看 available（真正可用内存，包含可回收 buff/cache），而非单纯看 free；若 Swap used 持续增长说明物理内存吃紧。',
  },
  {
    cat: 'linux',
    title: '查看 CPU 占用最高进程',
    cmd: 'ps aux --sort=-%cpu | head -n 15',
    desc: '按 CPU 使用率降序列出前 15 个进程',
    params: '--sort=-%cpu：按 %CPU 降序排列；head -n 15：显示表头及前 14 个进程。',
    metrics: '关注 %CPU、PID、STAT（R 运行、S 休眠、D 不可中断 I/O 等待、Z 僵尸进程）及 COMMAND。',
  },
  {
    cat: 'linux',
    title: '查看内存占用最高进程',
    cmd: 'ps aux --sort=-%mem | head -n 15',
    desc: '按内存使用率降序列出前 15 个进程',
    params: '--sort=-%mem：按 %MEM 降序排列。',
    metrics: '关注 %MEM 与 RSS（实际驻留物理内存 KB），排查内存泄漏进程。',
  },
  {
    cat: 'linux',
    title: '查看已删除但未释放空间的文件',
    cmd: 'lsof +L1',
    desc: '排查 df 显示磁盘满但 du 找不到大文件的问题',
    params: '+L1：列出链接数为 0（已被 rm 删除但仍被进程打开）的文件。',
    metrics: '输出 SIZE/OFF 较大的记录，需重启或 reload 对应 PID 进程才能释放磁盘空间。',
  },
  {
    cat: 'linux',
    title: '查看 systemd 服务日志',
    cmd: 'journalctl -u nginx -n 200 --no-pager',
    desc: '查看指定系统服务最近 200 条日志',
    params: '-u：指定服务单元名；-n 200：最近 200 条；--no-pager：直接输出不分页；可加 -f 实时跟踪。',
    metrics: '按时间顺序输出服务启动、报错及退出状态码。',
  },
  {
    cat: 'linux',
    title: '查看磁盘 I/O 性能',
    cmd: 'iostat -xz 1 5',
    desc: '每秒采样一次，连续 5 次查看磁盘 I/O 负载',
    params: '-x：扩展统计；-z：隐藏无活动设备；1 5：间隔 1 秒采样 5 次（需安装 sysstat）。',
    metrics: '关注 %util（接近 100% 说明磁盘饱和）、await（平均每次 I/O 等待耗时 ms）与 r/s、w/s。',
  },

  // SQL (关系型数据库)
  {
    cat: 'sql',
    title: '条件查询与排序分页',
    cmd: "SELECT id, name, status, created_at\nFROM orders\nWHERE status = 'PAID' AND created_at >= '2026-12-01 00:00:00'\nORDER BY created_at DESC\nLIMIT 20 OFFSET 0;",
    desc: '按条件过滤并按时间倒序分页查询',
    params: 'WHERE：行级过滤条件；ORDER BY ... DESC：降序；LIMIT 20 OFFSET 0：每页 20 条，从第 0 条开始。',
    metrics: '大表分页建议配合索引字段（如 created_at 或自增 id），避免深分页 OFFSET 过大导致全表扫描。',
  },
  {
    cat: 'sql',
    title: '聚合统计（总数/求和/均值）',
    cmd: "SELECT COUNT(*) AS total_cnt,\n       COUNT(DISTINCT user_id) AS uv,\n       SUM(amount) AS total_amt,\n       ROUND(AVG(amount), 2) AS avg_amt\nFROM orders\nWHERE status = 'PAID';",
    desc: '统计订单数、去重用户数、总金额与客单价',
    params: 'COUNT(*)：总行数；COUNT(DISTINCT col)：去重计数；SUM/AVG：求和与均值；ROUND(..., 2)：保留两位小数。',
    metrics: '注意 NULL 值不计入 SUM/AVG/COUNT(col)，但计入 COUNT(*)。',
  },
  {
    cat: 'sql',
    title: '分组统计与分组后过滤',
    cmd: "SELECT user_id, COUNT(*) AS order_cnt, SUM(amount) AS total_amt\nFROM orders\nWHERE created_at >= '2026-12-01'\nGROUP BY user_id\nHAVING COUNT(*) >= 3 AND SUM(amount) > 1000\nORDER BY total_amt DESC;",
    desc: '按用户分组统计并筛选出高频高消费用户',
    params: 'GROUP BY：按指定列分组；HAVING：对分组聚合后的结果进行过滤（WHERE 在分组前过滤）。',
    metrics: 'SELECT 中非聚合列必须出现在 GROUP BY 中（MySQL only_full_group_by 模式下强制要求）。',
  },
  {
    cat: 'sql',
    title: '多表关联查询 (LEFT JOIN)',
    cmd: "SELECT o.id AS order_id, u.username, o.amount, o.created_at\nFROM orders o\nLEFT JOIN users u ON o.user_id = u.id\nWHERE o.status = 'PAID'\nLIMIT 50;",
    desc: '以订单表为主表左连接用户表获取用户名',
    params: 'LEFT JOIN：保留左表全部行，右表无匹配时字段为 NULL；INNER JOIN 则仅保留两表都匹配的行。',
    metrics: '关联字段（o.user_id 与 u.id）应建有索引；若右表存在多条匹配记录会导致左表行数倍增。',
  },
]

const TABS: { id: Category; label: string }[] = [
  { id: 'all', label: '全部' },
  { id: 'linux', label: 'Linux' },
  { id: 'sql', label: '关系型数据库' },
  { id: 'kafka', label: 'Kafka' },
  { id: 'es', label: 'Elasticsearch' },
  { id: 'k8s', label: 'Kubernetes' },
]

export function CommandLookupTool({ initialCat = 'linux' }: { initialCat?: Category }) {
  const { t } = useI18n()
  const [cat, setCat] = useState<Category>(initialCat)
  const [query, setQuery] = useState('')
  const [expanded, setExpanded] = useState<Record<string, boolean>>({})
  const [customCmds, setCustomCmds] = useState<(CmdItem & { id?: number })[]>([])
  const [isAdmin, setIsAdmin] = useState(false)
  const [listMode, setListMode] = useState<'pagination' | 'lazy'>('pagination')
  const [pageSize, setPageSize] = useState(20)
  const [page, setPage] = useState(1)
  const [visibleCount, setVisibleCount] = useState(20)
  const lazySentinelRef = useRef<HTMLDivElement | null>(null)
  const [cmdForm, setCmdForm] = useState<{
    id?: number
    cat: string
    title: string
    cmd: string
    desc: string
    params: string
    metrics: string
    saving?: boolean
  } | null>(null)

  const loadCustomCmds = () => {
    fetch('api/commands')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.items) setCustomCmds(d.items)
      })
      .catch(() => {})
  }

  useEffect(() => {
    setCat(initialCat)
  }, [initialCat])

  useEffect(() => {
    loadCustomCmds()
    fetch('api/ui/list-config')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.list_mode === 'lazy' || d?.list_mode === 'pagination') setListMode(d.list_mode)
        if (typeof d?.page_size === 'number' && d.page_size >= 5) {
          setPageSize(d.page_size)
          setVisibleCount(d.page_size)
        }
      })
      .catch(() => {})
    fetch('api/admin/ping')
      .then((r) => {
        if (r.ok) setIsAdmin(true)
      })
      .catch(() => {})
  }, [])

  const switchListMode = async (mode: 'pagination' | 'lazy') => {
    setListMode(mode)
    setPage(1)
    setVisibleCount(pageSize)
    await fetch('api/admin/ui/list-config', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ list_mode: mode, page_size: pageSize }),
    }).catch(() => {})
  }

  const saveCmdForm = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!cmdForm) return
    setCmdForm((p) => (p ? { ...p, saving: true } : null))
    const url = cmdForm.id ? `api/admin/commands/${cmdForm.id}` : 'api/admin/commands'
    const method = cmdForm.id ? 'PUT' : 'POST'
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        cat: cmdForm.cat,
        title: cmdForm.title,
        cmd: cmdForm.cmd,
        desc: cmdForm.desc,
        params: cmdForm.params,
        metrics: cmdForm.metrics,
      }),
    })
    if (res.ok) {
      setCmdForm(null)
      loadCustomCmds()
    } else {
      setCmdForm((p) => (p ? { ...p, saving: false } : null))
    }
  }

  const deleteCustomCmd = async (id: number) => {
    if (!window.confirm(t('确定删除该自定义命令？', 'Delete this command?', 'Befehl löschen?'))) return
    const res = await fetch(`api/admin/commands/${id}`, { method: 'DELETE' })
    if (res.ok) loadCustomCmds()
  }

  const allCommands = useMemo(() => [...customCmds, ...COMMANDS], [customCmds])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return allCommands.filter((item) => {
      if (cat !== 'all' && item.cat !== cat) return false
      if (!q) return true
      return (
        item.title.toLowerCase().includes(q) ||
        item.cmd.toLowerCase().includes(q) ||
        item.desc.toLowerCase().includes(q) ||
        item.params.toLowerCase().includes(q) ||
        item.metrics.toLowerCase().includes(q)
      )
    })
  }, [cat, query, allCommands])

  useEffect(() => {
    if (listMode !== 'lazy' || visibleCount >= filtered.length) return
    const el = lazySentinelRef.current
    if (!el) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisibleCount((c) => c + pageSize)
        }
      },
      { rootMargin: '120px' }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [listMode, visibleCount, filtered.length, pageSize])

  const toggleExpand = (key: string) => {
    setExpanded((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  if (cmdForm) {
    return (
      <ToolCard
        title={cmdForm.id ? t('编辑常用命令', 'Edit Command', 'Befehl bearbeiten') : t('新增常用命令', 'New Command', 'Neuer Befehl')}
        description={t('保存后将写入数据库并在常用命令列表中展示', 'Saved to database and shown in command list', 'Wird in der Datenbank gespeichert')}
        actions={
          <button type="button" onClick={() => setCmdForm(null)} className={btnSecondary}>
            {t('← 返回命令列表', '← Back to Commands', '← Zurück')}
          </button>
        }
      >
        <form onSubmit={saveCmdForm} className="space-y-3 text-xs">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1">
              <span className="font-medium text-neutral-600 dark:text-neutral-300">{t('分类', 'Category', 'Kategorie')}</span>
              <select
                value={cmdForm.cat}
                onChange={(e) => setCmdForm((p) => (p ? { ...p, cat: e.target.value } : null))}
                className="rounded-lg border border-neutral-200 bg-white px-3 py-2 text-xs dark:border-neutral-700 dark:bg-neutral-900"
              >
                <option value="linux">Linux</option>
                <option value="sql">SQL</option>
                <option value="kafka">Kafka</option>
                <option value="es">Elasticsearch</option>
                <option value="k8s">Kubernetes</option>
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-medium text-neutral-600 dark:text-neutral-300">{t('标题', 'Title', 'Titel')}</span>
              <input
                required
                type="text"
                value={cmdForm.title}
                onChange={(e) => setCmdForm((p) => (p ? { ...p, title: e.target.value } : null))}
                className={inputCls}
              />
            </label>
          </div>
          <label className="flex flex-col gap-1">
            <span className="font-medium text-neutral-600 dark:text-neutral-300">{t('命令内容', 'Command', 'Befehl')}</span>
            <textarea
              required
              rows={3}
              value={cmdForm.cmd}
              onChange={(e) => setCmdForm((p) => (p ? { ...p, cmd: e.target.value } : null))}
              className="w-full rounded-lg border border-neutral-200 bg-neutral-50 p-2.5 font-mono text-xs dark:border-neutral-700 dark:bg-neutral-950"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-medium text-neutral-600 dark:text-neutral-300">{t('功能说明', 'Description', 'Beschreibung')}</span>
            <input
              type="text"
              value={cmdForm.desc}
              onChange={(e) => setCmdForm((p) => (p ? { ...p, desc: e.target.value } : null))}
              className={inputCls}
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-medium text-neutral-600 dark:text-neutral-300">{t('参数说明', 'Parameters', 'Parameter')}</span>
            <textarea
              rows={2}
              value={cmdForm.params}
              onChange={(e) => setCmdForm((p) => (p ? { ...p, params: e.target.value } : null))}
              className="w-full rounded-lg border border-neutral-200 bg-neutral-50 p-2.5 text-xs dark:border-neutral-700 dark:bg-neutral-950"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-medium text-neutral-600 dark:text-neutral-300">{t('输出指标解读', 'Metrics', 'Metriken')}</span>
            <textarea
              rows={2}
              value={cmdForm.metrics}
              onChange={(e) => setCmdForm((p) => (p ? { ...p, metrics: e.target.value } : null))}
              className="w-full rounded-lg border border-neutral-200 bg-neutral-50 p-2.5 text-xs dark:border-neutral-700 dark:bg-neutral-950"
            />
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setCmdForm(null)} className={btnSecondary}>
              {t('取消', 'Cancel', 'Abbrechen')}
            </button>
            <button type="submit" disabled={cmdForm.saving} className={btnPrimary}>
              {cmdForm.saving ? t('保存中...', 'Saving...', 'Speichert...') : t('保存', 'Save', 'Speichern')}
            </button>
          </div>
        </form>
      </ToolCard>
    )
  }

  return (
    <ToolCard
      actions={
        isAdmin ? (
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-neutral-200 p-0.5 text-xs dark:border-neutral-800">
              <button
                type="button"
                onClick={() => switchListMode('pagination')}
                className={`rounded-md px-2 py-1 transition ${listMode === 'pagination' ? 'bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900' : 'text-neutral-500'}`}
              >
                {t('分页', 'Paged', 'Seiten')}
              </button>
              <button
                type="button"
                onClick={() => switchListMode('lazy')}
                className={`rounded-md px-2 py-1 transition ${listMode === 'lazy' ? 'bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900' : 'text-neutral-500'}`}
              >
                {t('懒加载', 'Lazy', 'Lazy')}
              </button>
            </div>
            <button
              type="button"
              onClick={() => setCmdForm({ cat: cat === 'all' ? 'linux' : cat, title: '', cmd: '', desc: '', params: '', metrics: '' })}
              className={btnPrimary}
            >
              <Plus className="h-3.5 w-3.5" />
              {t('新增命令', 'New Command', 'Neuer Befehl')}
            </button>
          </div>
        ) : undefined
      }
      title={t('常用命令', 'Common Commands', 'Häufige Befehle')}
      description={t(
        '速查 Kafka、Elasticsearch、Kubernetes 与 Linux 高频运维查询命令（只读无删改）',
        'Quick reference for read-only Kafka, Elasticsearch, Kubernetes, and Linux ops commands',
        'Kurzreferenz für schreibgeschützte Kafka-, Elasticsearch-, Kubernetes- und Linux-Befehle'
      )}
      guide={
        <div className="space-y-1">
          <p>• <strong>{t('适合做什么', 'What it is for', 'Wofür es gedacht ist')}</strong>：{t('在日常运维、排查故障或新环境部署时，快速检索 Kafka、ES、K8s、Linux 等只读查询命令，避免记忆模糊或误操作。', 'Quickly look up read-only query commands for Kafka, ES, K8s, Linux, etc. during daily ops, troubleshooting, or new deployments.', 'Schlagen Sie schnell schreibgeschützte Abfragebefehle für Kafka, ES, K8s, Linux usw. im täglichen Betrieb oder bei der Fehlerbehebung nach.')}</p>
          <p>• <strong>{t('怎么用', 'How to use', 'Verwendung')}</strong>：{t('点击顶部标签切换组件分类，或直接在搜索框输入关键词过滤，点击命令右侧复制按钮即可粘贴到终端执行。', 'Click the top tabs to switch categories or type keywords to filter, then click Copy to paste into your terminal.', 'Klicken Sie auf die oberen Tabs oder filtern Sie per Suchfeld und kopieren Sie den Befehl in Ihr Terminal.')}</p>
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCat(tab.id)}
                className={`h-9 rounded-lg px-3.5 text-sm font-medium transition ${
                  cat === tab.id
                    ? 'bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900'
                    : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200/70 dark:bg-neutral-800/70 dark:text-neutral-300 dark:hover:bg-neutral-800'
                }`}
              >
                {tab.id === 'all'
                  ? t('全部', 'All', 'Alle')
                  : tab.id === 'sql'
                    ? t('关系型数据库', 'Relational DB', 'Relationale DB')
                    : tab.label}
              </button>
            ))}
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-neutral-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('搜索命令或关键词...', 'Search commands or keywords...', 'Befehle oder Stichwörter suchen...')}
              className={`${inputCls} pl-9`}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3">
          {(listMode === 'lazy'
            ? filtered.slice(0, visibleCount)
            : filtered.slice((Math.min(page, Math.max(1, Math.ceil(filtered.length / pageSize))) - 1) * pageSize, Math.min(page, Math.max(1, Math.ceil(filtered.length / pageSize))) * pageSize)
          ).map((item) => {
            const key = `${item.cat}-${item.title}`
            const isOpen = !!expanded[key]
            return (
              <div
                key={key}
                className="theme-surface flex flex-col gap-2 rounded-xl border border-neutral-200/50 bg-neutral-50/50 p-3.5 dark:border-neutral-800/40 dark:bg-neutral-900/40"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-neutral-200/70 px-1.5 py-0.5 font-mono text-[11px] font-semibold uppercase text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300">
                      {item.cat}
                    </span>
                    <span className="text-sm font-semibold">{item.title}</span>
                    <span className="hidden text-xs text-neutral-500 sm:inline">· {item.desc}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => toggleExpand(key)}
                      className="theme-input inline-flex h-9 items-center gap-1 rounded-lg border border-neutral-200/60 bg-white px-2.5 text-xs font-medium text-neutral-600 transition hover:bg-neutral-100 dark:border-neutral-700/50 dark:bg-neutral-800/80 dark:text-neutral-300 dark:hover:bg-neutral-700/80"
                    >
                      <span>{t('参数与指标说明', 'Params & Metrics', 'Parameter & Metriken')}</span>
                      {isOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                    </button>
                    <div className="flex items-center gap-2">
                      {isAdmin && (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              setCmdForm({
                                id: (item as CmdItem & { id?: number }).id,
                                cat: item.cat,
                                title: item.title,
                                cmd: item.cmd,
                                desc: item.desc,
                                params: item.params,
                                metrics: item.metrics,
                              })
                            }
                            className={btnSecondary}
                            title={t('编辑命令', 'Edit command', 'Befehl bearbeiten')}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          {(item as CmdItem & { id?: number }).id && (
                            <button
                              type="button"
                              onClick={() => deleteCustomCmd((item as CmdItem & { id: number }).id)}
                              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50/70 px-2.5 py-1.5 text-xs font-medium text-rose-600 transition hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-400"
                              title={t('删除命令', 'Delete command', 'Befehl löschen')}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </>
                      )}
                      <CopyButton text={item.cmd} />
                    </div>
                  </div>
                </div>
                <pre className="theme-input overflow-x-auto rounded-lg border border-neutral-200/40 bg-white/80 p-2.5 font-mono text-xs text-neutral-800 dark:border-neutral-800/40 dark:bg-neutral-950/60 dark:text-neutral-200">
                  {item.cmd}
                </pre>
                {isOpen && (
                  <div className="space-y-1.5 rounded-lg bg-neutral-100/70 p-3 text-xs leading-relaxed text-neutral-600 dark:bg-neutral-950/40 dark:text-neutral-300">
                    <div>
                      <span className="font-semibold text-neutral-800 dark:text-neutral-100">{t('参数说明：', 'Parameters:', 'Parameter:')}</span>
                      {item.params}
                    </div>
                    <div>
                      <span className="font-semibold text-neutral-800 dark:text-neutral-100">{t('输出指标：', 'Output Metrics:', 'Ausgabemetriken:')}</span>
                      {item.metrics}
                    </div>
                  </div>
                )}
              </div>
            )
          })}
          {filtered.length === 0 && (
            <div className="py-10 text-center text-sm text-neutral-400">{t('未找到匹配的命令', 'No matching commands found', 'Keine passenden Befehle gefunden')}</div>
          )}
          {listMode === 'pagination' && Math.ceil(filtered.length / pageSize) > 1 && (
            <div className="flex items-center justify-between pt-2 text-xs text-neutral-500">
              <span>
                {t(
                  `第 ${Math.min(page, Math.ceil(filtered.length / pageSize))} / ${Math.ceil(filtered.length / pageSize)} 页（共 ${filtered.length} 条）`,
                  `Page ${Math.min(page, Math.ceil(filtered.length / pageSize))} / ${Math.ceil(filtered.length / pageSize)} (${filtered.length} total)`,
                  `Seite ${Math.min(page, Math.ceil(filtered.length / pageSize))} / ${Math.ceil(filtered.length / pageSize)}`
                )}
              </span>
              <div className="flex gap-2">
                <button type="button" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} className={btnSecondary}>
                  {t('上一页', 'Prev', 'Zurück')}
                </button>
                <button
                  type="button"
                  disabled={page >= Math.ceil(filtered.length / pageSize)}
                  onClick={() => setPage((p) => Math.min(Math.ceil(filtered.length / pageSize), p + 1))}
                  className={btnSecondary}
                >
                  {t('下一页', 'Next', 'Weiter')}
                </button>
              </div>
            </div>
          )}
          {listMode === 'lazy' && visibleCount < filtered.length && (
            <div ref={lazySentinelRef} className="flex justify-center py-3 text-xs text-neutral-400">
              {t(`正在加载更多（剩余 ${filtered.length - visibleCount} 条）...`, `Loading more (${filtered.length - visibleCount} left)...`, `Lade mehr...`)}
            </div>
          )}
        </div>
      </div>
    </ToolCard>
  )
}
