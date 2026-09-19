import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { createBrowserRouter, Navigate, Outlet, RouterProvider, useLocation, useNavigate, useOutletContext } from 'react-router'
import {
  Avatar,
  Badge,
  Button,
  Checkbox,
  IconButton,
  InputField,
  Modal,
  ThemeProvider,
  Tooltip,
  useTheme,
} from '@figma/astraui'
import {
  Activity,
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  BarChart3,
  Bell,
  BookOpen,
  Plus,
  RefreshCw,
  Boxes,
  Bot,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Circle,
  CircleHelp,
  Clock3,
  Cpu,
  Database,
  Download,
  Eye,
  EyeOff,
  Factory,
  FileSearch,
  FileText,
  FileUp,
  FolderKanban,
  FolderOpen,
  GitCompareArrows,
  Home,
  KeyRound,
  Layers,
  LineChart,
  Loader2,
  LayoutGrid,
  ListChecks,
  Lock,
  LogOut,
  Mail,
  Network,
  Package,
  Pencil,
  Phone,
  ScrollText,
  Search,
  Send,
  Settings,
  ShieldCheck,
  Sparkles,
  Target,
  Truck,
  Upload,
  UserCircle,
  UserCog,
  Users,
  Workflow,
  X,
} from 'lucide-react'

type View =
  | 'login'
  | 'dashboard'
  | 'agents'
  | 'design'
  | 'dataAgent'
  | 'changeAgent'
  | 'askAgent'
  | 'customerAgent'
  | 'bidAgent'
  | 'commAgent'
  | 'qualityAgent'
  | 'knowledge'
  | 'data'
  | 'tasks'
  | 'permissions'
  | 'mailbox'
  | 'settings'

/* Map View names → URL paths (used throughout the app for navigation). */
function viewToPath(v: View): string {
  const map: Record<View, string> = {
    login: '/login',
    dashboard: '/dashboard',
    agents: '/agents',
    design: '/agents/design',
    dataAgent: '/agents/data',
    changeAgent: '/agents/change',
    askAgent: '/agents/ask',
    customerAgent: '/agents/customer',
    bidAgent: '/agents/bid',
    commAgent: '/agents/comm',
    qualityAgent: '/agents/quality',
    knowledge: '/knowledge',
    data: '/data',
    tasks: '/tasks',
    permissions: '/permissions',
    mailbox: '/mailbox',
    settings: '/settings',
  }
  return map[v] ?? '/dashboard'
}

/* Shared context passed from Layout to every page via <Outlet context>. */
type LayoutCtxType = { nav: (v: View) => void; openMessages: () => void }

const STORY_STAGES = ['图纸检索', '方案对比', '设计数据解析', 'PLM 回写', '工程变更预警']

function StoryProgress({ current }: { current: number }) {
  return (
    <div className="flex flex-wrap items-center gap-md rounded-corner-lg border border-border-primary bg-surface-bg p-lg">
      <span className="mr-sm flex items-center gap-md text-label-sm text-text-secondary">
        <Workflow size={16} className="text-brand-primary" /> 研发设计智能闭环
      </span>
      {STORY_STAGES.map((label, i) => {
        const done = i < current
        const active = i === current
        return (
          <span key={label} className="flex items-center gap-md">
            <span
              className={`flex items-center gap-sm rounded-corner-full px-lg py-sm text-label-sm leading-none ${
                active
                  ? 'bg-brand-primary text-on-brand'
                  : done
                    ? 'bg-brand-secondary text-brand-primary'
                    : 'bg-bg-faint text-text-tertiary'
              }`}
            >
              {done ? <CheckCircle2 size={14} /> : <span className="text-video-title">{i + 1}</span>}
              {label}
            </span>
            {i < STORY_STAGES.length - 1 && <ArrowRight size={14} className="text-text-tertiary" />}
          </span>
        )
      })}
    </div>
  )
}

/* Drives the sequential "AI 正在处理" animations shared by all three agents. */
function useProcessing(total: number, interval = 650) {
  const [idx, setIdx] = useState(-1)
  useEffect(() => {
    if (idx < 0 || idx >= total) return
    const t = setTimeout(() => setIdx((i) => i + 1), interval)
    return () => clearTimeout(t)
  }, [idx, total, interval])
  return {
    idx,
    running: idx >= 0 && idx < total,
    done: idx >= total,
    start: () => setIdx(0),
  }
}

function Stepper({ steps, idx }: { steps: string[]; idx: number }) {
  return (
    <ol className="flex flex-col">
      {steps.map((step, i) => {
        const done = i < idx
        const active = i === idx
        const last = i === steps.length - 1
        return (
          <li key={step} className="flex gap-lg">
            <div className="flex flex-col items-center">
              {done ? (
                <CheckCircle2 size={18} className="text-success" />
              ) : active ? (
                <Clock3 size={18} className="animate-pulse text-warning" />
              ) : (
                <Circle size={18} className="text-text-tertiary" />
              )}
              {!last && <span className="my-xs w-px flex-1 bg-border-primary" />}
            </div>
            <div className="pb-lg">
              <div className={`text-label-sm ${done || active ? 'text-text-primary' : 'text-text-tertiary'}`}>{step}</div>
              <div className="text-video-title text-text-tertiary">{done ? '已完成' : active ? '正在处理…' : '等待执行'}</div>
            </div>
          </li>
        )
      })}
    </ol>
  )
}

const COMPANY = '华盛装备制造集团'

/* 每次点击「查看图纸」随机生成一个唯一图纸号，形如 DWG-2024-GE-0342。 */
function randomDrawingCode(): string {
  const letters = 'ABCDEFGHJKLMNPRSTUVWXYZ'
  const a = letters[Math.floor(Math.random() * letters.length)]
  const b = letters[Math.floor(Math.random() * letters.length)]
  const num = String(Math.floor(Math.random() * 10000)).padStart(4, '0')
  return `DWG-2024-${a}${b}-${num}`
}

/* 跟随本机系统时间，格式 YYYY-MM-DD HH:mm */
function fmtNow(): string {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}

const agents = [
  ['图纸设计智能体', '基于历史 CAD 图纸与设计规范，检索并复用相似设计方案', '36', '研发中心', 'PLM'],
  ['设计数据智能体', '解析专业计算报告，提取参数并与技术协议一致性校验后回写 PLM', '28', '研发中心', 'PLM · 技术协议库'],
  ['工程变更智能体', '关联 BOM/库存/采购/在制品，预警工程变更的下游业务影响', '19', '研发中心', 'PLM · ERP · MES · WMS'],
  ['企业问数智能体', '自然语言查询经营数据，联动 ERP/MES/财务系统生成分析', '214', '经营管理部', 'ERP · MES · 财务'],
  ['客户经营智能体', '综合合同、毛利、回款、订单频次评估客户价值并预测机会', '17', '市场营销部', 'CRM · ERP'],
  ['招投标智能体', '识别资格、评分、技术参数与废标风险，辅助商务/技术标编制', '31', '市场营销部', '投标知识库'],
  ['客户沟通智能体', '基于 PLM 参数与订单进度生成专业客户回复', '22', '市场营销部', 'PLM · ERP · CRM'],
  ['质量追溯智能体', '贯通原料批次、工序、检验与出库，异常自动冻结', '11', '质量管理部', 'MES · WMS'],
]

const agentGroups: { group: string; accent: string; range: [number, number] }[] = [
  { group: '研发设计', accent: 'bg-brand-primary', range: [0, 3] },
  { group: '经营管理', accent: 'bg-success', range: [3, 5] },
  { group: '商务协同', accent: 'bg-warning', range: [5, 7] },
  { group: '质量管理', accent: 'bg-danger', range: [7, 8] },
]

/* Global route for each of the 8 agents (index-aligned with the `agents` array). */
const agentRoutes: View[] = [
  'design',
  'dataAgent',
  'changeAgent',
  'askAgent',
  'customerAgent',
  'bidAgent',
  'commAgent',
  'qualityAgent',
]

type FlowStep = { label: string; status: 'done' | 'active' | 'wait' }
type Message = {
  id: string
  title: string
  time: string
  tone: 'success' | 'warning' | 'danger'
  summary: string
  flow: FlowStep[]
}

const messages: Message[] = [
  {
    id: 'EC-20260821-003',
    title: '工程变更影响分析待确认',
    time: '今天 14:28',
    tone: 'warning',
    summary: '设计压力 1.6MPa → 2.5MPa，发现 7 项下游影响，其中 2 项高风险待人工确认。',
    flow: [
      { label: '读取工程变更单 EC-20260821-003', status: 'done' },
      { label: '解析变更对象与设计参数', status: 'done' },
      { label: '关联 BOM / 库存 / 采购 / 在制品', status: 'done' },
      { label: '生成影响分析（7 项影响）', status: 'done' },
      { label: '通知研发 / 采购 / 生产 / 项目经理', status: 'done' },
      { label: '2 项高风险任务待人工确认', status: 'active' },
    ],
  },
  {
    id: 'LOT-0819-07',
    title: '质量异常批次已自动冻结',
    time: '今天 13:42',
    tone: 'danger',
    summary: '批次 LOT-0819-07 检验不合格，系统已冻结并禁止领用/发货。',
    flow: [
      { label: '检测到检验数据异常', status: 'done' },
      { label: '关联批次 LOT-0819-07 与工序记录', status: 'done' },
      { label: '追溯原材料批次与入库记录', status: 'done' },
      { label: '系统自动冻结批次', status: 'done' },
      { label: '禁止生产领用 / 发货', status: 'done' },
      { label: '已通知质量工程师复核', status: 'active' },
    ],
  },
  {
    id: 'PLM-20260821-042',
    title: '设计数据已写入 PLM',
    time: '今天 11:20',
    tone: 'success',
    summary: 'HTRI 换热计算报告识别 42 项参数，经人工确认后同步至 PLM 产品属性。',
    flow: [
      { label: '上传 设备换热计算报告_HTRI.pdf', status: 'done' },
      { label: 'AI 解析报告，识别 42 项参数', status: 'done' },
      { label: '与技术协议一致性校验', status: 'done' },
      { label: '王工人工确认写入', status: 'done' },
      { label: 'PLM 同步成功 · 15:42', status: 'done' },
    ],
  },
  {
    id: 'SYNC-ERP-1415',
    title: 'ERP 数据同步完成',
    time: '今天 14:15',
    tone: 'success',
    summary: '经营数据实时同步完成，企业问数智能体数据源已更新。',
    flow: [
      { label: '触发定时同步任务', status: 'done' },
      { label: '抽取 ERP 订单 / 财务数据', status: 'done' },
      { label: '数据校验与去重', status: 'done' },
      { label: '写入数据中心', status: 'done' },
      { label: '同步完成', status: 'done' },
    ],
  },
]

const compliance: { title: string; desc: string }[] = [
  {
    title: 'TSG 特种设备安全技术规范',
    desc: '承压类设备的设计、制造须持有相应许可，设计文件按 TSG 21 等规范审查与存档。',
  },
  {
    title: 'GB 150 / GB/T 151 设计规范符合性',
    desc: '钢制压力容器与换热器的壁厚、许用应力、法兰等级须通过规则校验后方可放行。',
  },
  {
    title: '网络安全等级保护 2.0（等保三级）',
    desc: '生产环境系统与业务数据须满足等保三级要求，访问留痕、加密传输、定期测评。',
  },
  {
    title: 'ISO 9001 质量管理体系',
    desc: '全过程质量追溯：原料批次、工序、检验、出库可追可查，异常批次自动冻结。',
  },
  {
    title: '设计数据变更留痕与电子签审',
    desc: '图纸、技术协议、PLM 参数的每次变更均需电子签审并保留可审计的执行记录。',
  },
  {
    title: '数据分级授权与最小权限原则',
    desc: '研发、质量、经营数据按角色隔离授权，AI 仅在授权范围内检索，杜绝越权访问。',
  },
]

/* Outlined / ghost status pill — colored border + text on a barely-tinted dark surface.
   Matches the enterprise design system accent-color reference. */
const STATUS_CFG = {
  success: { color: '#3ec97a', border: 'rgba(62,201,122,0.40)', bg: 'rgba(62,201,122,0.10)' },
  warning: { color: '#e8c547', border: 'rgba(232,197,71,0.40)', bg: 'rgba(232,197,71,0.10)' },
  danger:  { color: '#f06060', border: 'rgba(240,96,96,0.40)',  bg: 'rgba(240,96,96,0.10)'  },
  default: { color: '#4a8eff', border: 'rgba(74,142,255,0.40)', bg: 'rgba(74,142,255,0.10)' },
} as const

function Status({ label, tone = 'success' }: { label: string; tone?: keyof typeof STATUS_CFG }) {
  const { color, border, bg } = STATUS_CFG[tone]
  return (
    <span
      className="inline-flex items-center rounded-corner-md border px-lg py-sm font-data text-video-title leading-none"
      style={{ color, borderColor: border, backgroundColor: bg }}
    >
      {label}
    </span>
  )
}

/* Plain accent-color text label — for review/approval status columns.
   Each branch covers the exact values used in taskRows + similar strings. */
function StatusText({ label }: { label: string }) {
  const color =
    // Green — completed / confirmed / sent
    /已确认|已通过|已完成|已发送|合格/.test(label)
      ? STATUS_CFG.success.color
    // Red — rejected / frozen / error
    : /驳回|失败|异常|已冻结|冻结/.test(label)
      ? STATUS_CFG.danger.color
    // Amber — any pending confirmation or review
    : /待.*确认|待审核|待审批|待处理/.test(label)
      ? STATUS_CFG.warning.color
    // Blue — in-progress states
    : /运行中|处理中|审核中/.test(label)
      ? STATUS_CFG.default.color
    // Muted — dash / N/A
    : /^[—\-]+$|无需/.test(label)
      ? 'var(--text-tertiary)'
    : undefined
  return (
    <span className="font-data text-label-sm" style={color ? { color } : undefined}>
      {label}
    </span>
  )
}

/* Custom nav row: SidebarNavigation is a fixed 60px icon-only rail and cannot render the
   text labels + GPU footer this enterprise layout requires, so the labeled rail is built
   from kit tokens instead. */
function NavItem({ icon: Icon, label, active, onClick }: { icon: typeof Home; label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`relative flex w-full items-center gap-lg rounded-corner-md px-lg py-lg text-label-sm transition-colors ${
        active
          ? 'bg-brand-secondary text-brand-primary'
          : 'text-text-secondary hover:bg-bg-hover hover:text-text-primary'
      }`}
    >
      {active && <span className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-corner-full bg-brand-primary" />}
      <Icon size={20} strokeWidth={1.75} />
      {label}
    </button>
  )
}

function StatusPill({ label, value, tone }: { label: string; value: string; tone: string }) {
  return (
    <div className="flex items-center gap-md">
      <span className={`size-1.5 rounded-corner-full ${tone}`} />
      <div className="flex flex-col leading-tight">
        <span className="text-video-title text-text-tertiary">{label}</span>
        <span className="text-label-sm text-text-primary">{value}</span>
      </div>
    </div>
  )
}

/* Sectioned surface: a card whose header sits on a faint tinted band so each
   content zone reads as its own region (the "淡淡的分区底色" the brief asks for). */
function Panel({
  title,
  subtitle,
  icon: Icon,
  action,
  children,
  className = '',
}: {
  title: string
  subtitle?: string
  icon?: typeof Home
  action?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <section className={`overflow-hidden rounded-corner-lg border border-border-primary bg-surface-bg ${className}`}>
      <div className="flex items-center justify-between gap-lg border-b border-border-primary bg-bg-faint px-xl py-lg">
        <div className="flex items-center gap-lg">
          {Icon && (
            <span className="flex size-9 shrink-0 items-center justify-center rounded-corner-md bg-brand-secondary text-brand-primary">
              <Icon size={18} />
            </span>
          )}
          <div className="min-w-0">
            <div className="text-label text-text-primary">{title}</div>
            {subtitle && <div className="text-video-title text-text-tertiary">{subtitle}</div>}
          </div>
        </div>
        {action}
      </div>
      <div className="p-xl">{children}</div>
    </section>
  )
}

/* Underlined tab strip shared by the 权限管理 and 设置 pages. */
function Tabs({
  tabs,
  active,
  onChange,
}: {
  tabs: { id: string; label: string; icon?: typeof Home; locked?: boolean }[]
  active: string
  onChange: (id: string) => void
}) {
  return (
    <div className="flex flex-wrap items-center gap-2xl border-b border-border-primary">
      {tabs.map((t) => {
        const on = t.id === active
        return (
          <button
            key={t.id}
            disabled={t.locked}
            onClick={() => !t.locked && onChange(t.id)}
            className={`-mb-px flex items-center gap-md border-b-2 pb-md text-label-sm transition-colors ${
              on
                ? 'border-brand-primary text-text-primary'
                : t.locked
                  ? 'cursor-not-allowed border-transparent text-text-tertiary'
                  : 'border-transparent text-text-secondary hover:text-text-primary'
            }`}
          >
            {t.icon && <t.icon size={16} />}
            {t.label}
            {t.locked && <Lock size={12} />}
          </button>
        )
      })}
    </div>
  )
}

/* Global bottom-right action feedback — every button routes through here so the
   demo visibly reacts to interaction (总体要求：点击后右下角出现动作提示). */
type Toast = { id: number; title: string; desc?: string; tone: 'success' | 'info' | 'warning' }
const ToastCtx = createContext<(t: Omit<Toast, 'id'>) => void>(() => {})
const useToast = () => useContext(ToastCtx)

function ToastStack({ toasts, onDismiss }: { toasts: Toast[]; onDismiss: (id: number) => void }) {
  const tone = (t: Toast['tone']) =>
    t === 'success' ? 'text-success' : t === 'warning' ? 'text-warning' : 'text-brand-primary'
  return (
    <div className="pointer-events-none fixed bottom-[var(--space-xl)] right-[var(--space-xl)] z-50 flex w-80 flex-col gap-md">
      {toasts.map((t) => (
        <div
          key={t.id}
          className="toast-in pointer-events-auto flex items-start gap-md rounded-corner-lg border border-border-primary bg-surface-bg p-lg shadow-elevation-3"
        >
          <span className={`mt-px ${tone(t.tone)}`}>
            {t.tone === 'warning' ? <AlertTriangle size={18} /> : <CheckCircle2 size={18} />}
          </span>
          <div className="min-w-0 flex-1">
            <div className="text-label-sm text-text-primary">{t.title}</div>
            {t.desc && <div className="mt-xs text-video-title text-text-secondary">{t.desc}</div>}
          </div>
          <button onClick={() => onDismiss(t.id)} className="text-text-tertiary hover:text-text-primary">
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  )
}

/* Header quick-search: pick 智能体 or 任务, then live-match. Agents autocomplete + jump;
   tasks match 所属智能体/发起人 and list inline (no navigation). */
function HeaderSearch({ onNavigate }: { onNavigate: (v: View) => void }) {
  const [q, setQ] = useState('')
  const [cat, setCat] = useState<'agent' | 'task'>('agent')
  const [open, setOpen] = useState(false)
  const query = q.trim()

  const agentHits = query
    ? agents
        .map((a, i) => ({ name: a[0], dept: a[3], route: agentRoutes[i] }))
        .filter((a) => a.name.includes(query) || a.dept.includes(query))
    : []
  const taskHits = query
    ? taskRows.filter((t) => t.agent.includes(query) || t.owner.includes(query) || t.name.includes(query))
    : []

  const go = (route: View) => {
    setOpen(false)
    setQ('')
    onNavigate(route)
  }

  return (
    <div className="relative w-72">
      <InputField
        value={q}
        onChange={(v: string) => {
          setQ(v)
          setOpen(true)
        }}
        placeholder="搜索智能体 / 任务"
        prefix={<Search size={16} />}
        suffix={<span className="text-video-title text-text-tertiary">⌘K</span>}
      />
      {open && (
        <>
          <button aria-label="关闭搜索" className="fixed inset-0 z-40 cursor-default" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-[calc(100%+var(--space-sm))] z-50 w-96 overflow-hidden rounded-corner-lg border border-border-primary bg-surface-bg shadow-elevation-3">
            {/* Category chooser (智能体 / 任务) */}
            <div className="flex gap-sm border-b border-border-primary p-md">
              {(['agent', 'task'] as const).map((c) => (
                <button
                  key={c}
                  onClick={() => setCat(c)}
                  className={`flex-1 rounded-corner-md px-md py-sm text-label-sm transition-colors ${
                    cat === c ? 'bg-brand-primary text-on-brand' : 'bg-bg-faint text-text-secondary hover:bg-bg-hover'
                  }`}
                >
                  {c === 'agent' ? '检索智能体' : '检索任务'}
                </button>
              ))}
            </div>

            <div className="max-h-80 overflow-auto p-md">
              {!query && (
                <div className="px-md py-lg text-center text-label-sm text-text-tertiary">
                  {cat === 'agent' ? '输入关键词，如「图纸」自动补全智能体' : '按「所属智能体 / 发起人」检索任务'}
                </div>
              )}

              {query && cat === 'agent' && (
                agentHits.length ? (
                  <div className="flex flex-col gap-xs">
                    {agentHits.map((a) => (
                      <button
                        key={a.name}
                        onClick={() => go(a.route)}
                        className="flex items-center justify-between gap-md rounded-corner-md px-md py-sm text-left transition-colors hover:bg-bg-hover"
                      >
                        <span className="flex items-center gap-md">
                          <Bot size={16} className="shrink-0 text-brand-primary" />
                          <span className="text-label-sm text-text-primary">{a.name}</span>
                        </span>
                        <span className="flex shrink-0 items-center gap-md">
                          <span className="text-video-title text-text-tertiary">{a.dept}</span>
                          <ArrowRight size={14} className="text-text-tertiary" />
                        </span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="px-md py-lg text-center text-label-sm text-text-tertiary">未匹配到智能体</div>
                )
              )}

              {query && cat === 'task' && (
                taskHits.length ? (
                  <div className="flex flex-col gap-xs">
                    <div className="px-md pb-xs text-video-title text-text-tertiary">共 {taskHits.length} 条相关任务</div>
                    {taskHits.map((t) => (
                      <div key={t.id} className="rounded-corner-md bg-bg-faint px-md py-sm">
                        <div className="flex items-center justify-between gap-md">
                          <span className="truncate text-label-sm text-text-primary">{t.name}</span>
                          <span className="shrink-0 font-data text-video-title text-text-tertiary">{t.id}</span>
                        </div>
                        <div className="mt-xs flex flex-wrap items-center gap-md text-video-title text-text-secondary">
                          <span className="flex items-center gap-xs">
                            <Bot size={12} /> {t.agent}
                          </span>
                          <span className="flex items-center gap-xs">
                            <Users size={12} /> {t.owner}
                          </span>
                          <span className="text-text-tertiary">{t.time}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="px-md py-lg text-center text-label-sm text-text-tertiary">未匹配到任务</div>
                )
              )}
            </div>
          </div>
        </>
      )}
    </div>
  )
}

/* ── Page title map ── */
const pageTitles: Record<string, readonly [string, string]> = {
  '/dashboard': ['企业AI智能化工作台', '让 AI 进入研发、生产、质量、客户与经营管理全过程'],
  '/agents': ['智能体中心', '基于企业知识、业务数据和业务规则，为不同岗位提供 AI 工作能力'],
  '/agents/design': ['图纸设计智能体', '连接历史 CAD 图纸、技术协议、设计规范与 PLM 数据'],
  '/agents/data': ['设计数据智能体', '解析专业计算报告，提取参数并与技术协议一致性校验后回写 PLM'],
  '/agents/change': ['工程变更智能体', '关联 BOM/库存/采购/在制品，预警工程变更下游业务影响'],
  '/agents/ask': ['企业问数智能体', '自然语言查询经营数据，联动 ERP / MES / 财务系统生成分析'],
  '/agents/customer': ['客户经营智能体', '综合合同、毛利、回款、订单频次评估客户价值并预测机会'],
  '/agents/bid': ['招投标智能体', '识别资格、评分、技术参数与废标风险，辅助商务/技术标编制'],
  '/agents/comm': ['客户沟通智能体', '基于 PLM 参数与订单进度自动生成专业客户回复'],
  '/agents/quality': ['质量追溯智能体', '贯通原料批次、工序、检验与出库，异常自动冻结'],
  '/knowledge': ['企业知识库', '统一管理企业知识资产，为智能体提供检索与推理依据'],
  '/data': ['数据中心', '统一接入 ERP / PLM / MES / WMS / CRM 业务数据'],
  '/tasks': ['我的任务', '所有由智能体执行的 AI 任务与人工审核记录'],
  '/permissions': ['权限管理', '贯穿用户、智能体、知识库、数据与操作五个层面的授权'],
  '/mailbox': ['邮箱管理', '归档客户沟通智能体收发的往来邮件'],
  '/settings': ['设置', '平台应用与智能体的注册、发布、版本与系统服务管理'],
}

/* Shared Layout — fixed sidebar + header, renders page via <Outlet>. */
function Layout() {
  const { setTheme } = useTheme()
  const navigate = useNavigate()
  const location = useLocation()
  const nav = useCallback((v: View) => navigate(viewToPath(v)), [navigate])

  const [msgOpen, setMsgOpen] = useState(false)
  const [helpOpen, setHelpOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [logOpen, setLogOpen] = useState(false)
  const [guideOpen, setGuideOpen] = useState(false)
  const [activeMsg, setActiveMsg] = useState(messages[0].id)
  const [toasts, setToasts] = useState<Toast[]>([])
  const guideShownRef = useRef(false)

  const dismissToast = useCallback((id: number) => setToasts((ts) => ts.filter((t) => t.id !== id)), [])
  const pushToast = useCallback((t: Omit<Toast, 'id'>) => {
    const id = Date.now() + Math.random()
    setToasts((ts) => [...ts, { ...t, id }])
    setTimeout(() => setToasts((ts) => ts.filter((x) => x.id !== id)), 4000)
  }, [])

  useEffect(() => { setTheme('dark') }, [setTheme])

  /* Trigger onboarding guide once after login redirect. */
  useEffect(() => {
    if ((location.state as { showGuide?: boolean } | null)?.showGuide && !guideShownRef.current) {
      guideShownRef.current = true
      setGuideOpen(true)
    }
  }, [location.state])

  const pathname = location.pathname

  const navItems: { path: string; icon: typeof Home; label: string }[] = [
    { path: '/dashboard', icon: Home, label: '首页工作台' },
    { path: '/agents', icon: LayoutGrid, label: '智能体中心' },
    { path: '/tasks', icon: FolderKanban, label: '我的任务' },
    { path: '/knowledge', icon: BookOpen, label: '企业知识库' },
    { path: '/data', icon: Database, label: '数据中心' },
    { path: '/permissions', icon: ShieldCheck, label: '权限管理' },
    { path: '/mailbox', icon: Mail, label: '邮箱管理' },
    { path: '/settings', icon: Settings, label: '设置' },
  ]

  const pageTitle = pageTitles[pathname] ?? ['企业AI智能化平台', '']

  return (
    <ToastCtx.Provider value={pushToast}>
    <div className="flex h-screen flex-col overflow-hidden bg-brand-tertiary font-sans">
      {/* Top bar — custom app chrome; kit has no full-width product header component */}
      <header className="flex shrink-0 items-center gap-xl border-b border-border-primary bg-surface-bg px-xl py-md">
        <div className="flex w-72 shrink-0 items-center gap-lg">
          <div className="flex size-10 items-center justify-center rounded-corner-md bg-brand-primary text-on-brand">
            <Bot size={22} />
          </div>
          <div className="leading-tight">
            <div className="text-label text-text-primary">企业AI智能化平台</div>
            <div className="text-video-title text-text-tertiary">ENTERPRISE AI · v3.4.2</div>
          </div>
        </div>
        <div className="hidden items-center gap-2xl lg:flex">
          <span className="text-label-sm text-text-primary">{COMPANY}</span>
          <StatusPill label="ENV" value="生产环境" tone="bg-success" />
          <StatusPill label="DATA" value="数据实时同步" tone="bg-brand-primary" />
          <StatusPill label="AI SVC" value="运行正常" tone="bg-success" />
        </div>
        <div className="ml-auto flex items-center gap-lg">
          <div className="hidden xl:block">
            <HeaderSearch onNavigate={nav} />
          </div>
          <Tooltip content="消息中心" position="bottom">
            <span className="relative inline-flex">
              <IconButton aria-label="消息中心" variant="subtle" icon={<Bell size={18} />} onClick={() => setMsgOpen(true)} />
              <span className="pointer-events-none absolute right-1 top-1 size-2 rounded-corner-full bg-danger" />
            </span>
          </Tooltip>
          <Tooltip content="帮助与合规" position="bottom">
            <IconButton aria-label="帮助" variant="subtle" icon={<CircleHelp size={18} />} onClick={() => setHelpOpen(true)} />
          </Tooltip>
          {/* Custom user menu — kit provides no account/profile dropdown component */}
          <div className="relative">
            <button
              onClick={() => setMenuOpen((v) => !v)}
              className="flex items-center gap-md rounded-corner-full py-xs pl-xs pr-md hover:bg-bg-hover"
            >
              <Avatar type="initial" initials="王" size="medium" shape="circle" />
              <div className="hidden text-left leading-tight sm:block">
                <div className="text-label-sm text-text-primary">王工</div>
                <div className="text-video-title text-text-tertiary">研发工程师</div>
              </div>
              <ChevronDown size={16} className={`text-text-tertiary transition-transform ${menuOpen ? 'rotate-180' : ''}`} />
            </button>
            {menuOpen && (
              <>
                <button aria-label="关闭菜单" className="fixed inset-0 z-40 cursor-default" onClick={() => setMenuOpen(false)} />
                <div className="absolute right-0 top-[calc(100%+var(--space-sm))] z-50 w-64 overflow-hidden rounded-corner-lg border border-border-primary bg-surface-bg shadow-elevation-3">
                  <div className="border-b border-border-primary bg-bg-faint px-lg py-lg">
                    <div className="text-label text-text-primary">王工 · 研发工程师</div>
                    <div className="mt-xs text-video-title text-text-tertiary">研发中心 · 工艺设备室</div>
                  </div>
                  <div className="flex flex-col p-sm">
                    {([
                      ['个人设置', UserCircle, () => setProfileOpen(true)],
                      ['我的权限', ShieldCheck, () => navigate('/permissions', { state: { focusRole: '研发工程师' } })],
                      ['操作日志', ScrollText, () => setLogOpen(true)],
                    ] as const).map(([label, Icon, action]) => (
                      <button
                        key={label}
                        onClick={() => { setMenuOpen(false); (action as () => void)() }}
                        className="flex items-center gap-lg rounded-corner-md px-lg py-md text-label-sm text-text-secondary transition-colors hover:bg-bg-hover hover:text-text-primary"
                      >
                        <Icon size={16} />
                        {label}
                      </button>
                    ))}
                  </div>
                  <div className="border-t border-border-primary p-sm">
                    <button
                      onClick={() => { setMenuOpen(false); navigate('/login') }}
                      className="flex w-full items-center gap-lg rounded-corner-md px-lg py-md text-label-sm text-danger transition-colors hover:bg-bg-hover"
                    >
                      <LogOut size={16} /> 退出登录
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        {/* Fixed sidebar — labeled nav rail */}
        <aside className="flex w-72 shrink-0 flex-col justify-between border-r border-border-primary bg-surface-bg p-lg">
          <nav className="flex flex-col gap-md">
            {navItems.map((item) => (
              <NavItem
                key={item.path}
                icon={item.icon}
                label={item.label}
                active={item.path === '/agents' ? pathname.startsWith('/agents') : pathname === item.path}
                onClick={() => navigate(item.path)}
              />
            ))}
          </nav>
          <div className="rounded-corner-md bg-bg-faint p-lg">
            <div className="flex items-center gap-md text-label-sm text-text-secondary">
              <span className="size-1.5 rounded-corner-full bg-success" />
              <Cpu size={14} /> AI 服务节点
            </div>
            <div className="mt-md flex items-center justify-between text-video-title text-text-tertiary">
              <span>GPU 集群负载</span>
              <span className="text-success">42%</span>
            </div>
            <div className="mt-sm h-1.5 overflow-hidden rounded-corner-full bg-bg-subtle">
              <div className="h-full rounded-corner-full bg-success" style={{ width: '42%' }} />
            </div>
          </div>
        </aside>

        <main className="min-w-0 flex-1 overflow-y-auto p-2xl">
          <div className="mx-auto flex max-w-7xl flex-col gap-2xl">
            {pathname.startsWith('/agents/') && (
              <button
                onClick={() => navigate('/agents')}
                className="-mb-lg flex w-fit items-center gap-xs text-label-sm text-text-tertiary transition-colors hover:text-text-primary"
              >
                <ChevronLeft size={16} /> 智能体中心
              </button>
            )}
            <header className="flex flex-wrap items-end justify-between gap-lg">
              <div>
                <div className="text-title text-text-primary">{pageTitle[0]}</div>
                <div className="mt-xs text-label-sm text-text-secondary">{pageTitle[1]}</div>
              </div>
              {pathname === '/dashboard' && (
                <Button variant="primary" iconStart={<Sparkles size={16} />} onClick={() => navigate('/agents/design')}>
                  开始设计任务
                </Button>
              )}
              {pathname === '/permissions' && (
                <span className="flex items-center gap-md rounded-corner-full bg-brand-secondary px-lg py-sm text-label-sm text-brand-primary">
                  <ShieldCheck size={16} /> RBAC · 五级权限
                </span>
              )}
              {pathname === '/settings' && <Status label="运行正常" />}
            </header>

            {/* Page content rendered by the router */}
            <Outlet context={{ nav, openMessages: () => setMsgOpen(true) } satisfies LayoutCtxType} />
          </div>
        </main>
      </div>

      <MessageCenter isOpen={msgOpen} onClose={() => setMsgOpen(false)} active={activeMsg} setActive={setActiveMsg} />
      <HelpCenter isOpen={helpOpen} onClose={() => setHelpOpen(false)} />

      {/* 个人设置 */}
      <Modal isOpen={profileOpen} onClose={() => setProfileOpen(false)} title="个人设置" size="small">
        <div className="flex flex-col gap-lg">
          <div className="flex items-center gap-lg">
            <Avatar type="initial" initials="王" size="large" shape="circle" />
            <div>
              <div className="text-label text-text-primary">王工</div>
              <div className="text-video-title text-text-tertiary">研发中心 · 工艺设备室</div>
            </div>
          </div>
          <div className="flex flex-col gap-sm">
            {[['账号', 'wanggong', true], ['密码', '12345678', true], ['性别', '男', false], ['部门', '研发', false]].map(
              ([k, v, mono]) => (
                <div key={k as string} className="flex items-center justify-between rounded-corner-md bg-bg-faint px-lg py-md">
                  <span className="text-label-sm text-text-tertiary">{k as string}</span>
                  <span className={`text-label-sm text-text-primary ${mono ? 'font-data' : ''}`}>{v as string}</span>
                </div>
              ),
            )}
          </div>
        </div>
      </Modal>

      {/* 操作日志 */}
      <Modal isOpen={logOpen} onClose={() => setLogOpen(false)} title="操作日志" size="small">
        <div className="flex flex-col gap-sm">
          {[
            ['登录企业AI智能化平台', '09:12'],
            ['新建设计任务 DT-20260918-042', '09:35'],
            ['检索历史图纸相似方案', '10:20'],
            ['上传设备换热计算报告', '11:05'],
            ['确认写入 PLM 参数', '11:20'],
            ['发起工程变更 EC-20260821-003', '14:28'],
          ].map(([action, time]) => (
            <div key={action} className="flex items-center justify-between gap-lg rounded-corner-md bg-bg-faint px-lg py-md">
              <span className="flex items-center gap-md text-label-sm text-text-primary">
                <span className="size-1.5 shrink-0 rounded-corner-full bg-brand-primary" />
                {action}
              </span>
              <span className="shrink-0 font-data text-video-title text-text-tertiary">{time}</span>
            </div>
          ))}
        </div>
      </Modal>

      <OnboardingGuide isOpen={guideOpen} onClose={() => setGuideOpen(false)} />
      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </div>
    </ToastCtx.Provider>
  )
}

function MessageCenter({
  isOpen,
  onClose,
  active,
  setActive,
}: {
  isOpen: boolean
  onClose: () => void
  active: string
  setActive: (id: string) => void
}) {
  const current = messages.find((m) => m.id === active) ?? messages[0]
  return (
    <Modal isOpen={isOpen} onClose={onClose} title="消息中心" size="large">
      <div className="grid gap-lg md:grid-cols-[240px_1fr]">
        <div className="flex flex-col gap-sm">
          {messages.map((m) => (
            <button
              key={m.id}
              onClick={() => setActive(m.id)}
              className={`rounded-corner-md p-lg text-left transition-colors ${
                m.id === active ? 'bg-brand-secondary' : 'bg-bg-faint hover:bg-bg-hover'
              }`}
            >
              <div className="flex items-center gap-md">
                <span className={`size-2 shrink-0 rounded-corner-full bg-${m.tone}`} />
                <span className="truncate text-label-sm text-text-primary">{m.title}</span>
              </div>
              <div className="mt-xs pl-lg text-video-title text-text-tertiary">{m.time}</div>
            </button>
          ))}
        </div>
        <div className="rounded-corner-md bg-bg-faint p-xl">
          <div className="flex items-center justify-between gap-lg">
            <div className="text-label text-text-primary">{current.title}</div>
            <Status label={current.id} tone="default" />
          </div>
          <div className="mt-sm text-label-sm text-text-secondary">{current.summary}</div>
          <div className="mt-lg flex items-center gap-md text-video-title text-text-tertiary">
            <Workflow size={14} /> 处理流程
          </div>
          <ol className="mt-lg flex flex-col">
            {current.flow.map((step, i) => {
              const last = i === current.flow.length - 1
              return (
                <li key={step.label} className="flex gap-lg">
                  <div className="flex flex-col items-center">
                    {step.status === 'done' ? (
                      <CheckCircle2 size={18} className="text-success" />
                    ) : step.status === 'active' ? (
                      <Clock3 size={18} className="text-warning" />
                    ) : (
                      <Circle size={18} className="text-text-tertiary" />
                    )}
                    {!last && <span className="my-xs w-px flex-1 bg-border-primary" />}
                  </div>
                  <div className={`pb-lg ${last ? '' : ''}`}>
                    <div className={`text-label-sm ${step.status === 'wait' ? 'text-text-tertiary' : 'text-text-primary'}`}>
                      {step.label}
                    </div>
                    <div className="text-video-title text-text-tertiary">
                      {step.status === 'done' ? '已完成' : step.status === 'active' ? '待人工确认' : '等待执行'}
                    </div>
                  </div>
                </li>
              )
            })}
          </ol>
        </div>
      </div>
    </Modal>
  )
}

function HelpCenter({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title="帮助与行业合规要求" size="large">
      <div className="flex flex-col gap-lg">
        <div className="text-label-sm text-text-secondary">
          本平台服务于装备制造与承压设备行业，运行须遵循以下合规要求：
        </div>
        <div className="grid gap-lg md:grid-cols-2">
          {compliance.map((c, i) => (
            <div key={c.title} className="rounded-corner-md bg-bg-faint p-lg">
              <div className="flex items-center gap-md">
                <span className="flex size-6 items-center justify-center rounded-corner-full bg-brand-secondary text-video-title text-brand-primary">
                  {i + 1}
                </span>
                <ShieldCheck size={16} className="text-brand-primary" />
                <span className="text-label-sm text-text-primary">{c.title}</span>
              </div>
              <div className="mt-sm text-label-sm text-text-secondary">{c.desc}</div>
            </div>
          ))}
        </div>
      </div>
    </Modal>
  )
}

const GUIDE_LINE_1: { agent: string; step: string }[] = [
  { agent: '首页工作台', step: '点击「开始设计任务」进入图纸设计智能体' },
  { agent: '图纸设计智能体', step: '输入设计需求 → 开始检索 → 提交设计任务' },
  { agent: '设计数据智能体', step: '上传计算报告 → 解析参数 → 发起工程变更' },
  { agent: '工程变更智能体', step: '开始影响分析 → 查看任务记录' },
  { agent: '我的任务', step: '在任务中心查看全流程 AI 执行与审核记录' },
]

const GUIDE_LINE_2: { agent: string; step: string }[] = [
  { agent: '客户经营智能体', step: '生成客户维护计划 → 发起客户沟通' },
  { agent: '客户沟通智能体', step: '基于订单与参数自动生成专业客户回复' },
]

function GuideFlow({ steps }: { steps: { agent: string; step: string }[] }) {
  return (
    <div className="flex flex-col gap-sm">
      {steps.map((s, i) => (
        <div key={s.agent} className="flex items-start gap-md rounded-corner-md border border-border-primary bg-bg-faint p-md">
          <span className="mt-px flex size-6 shrink-0 items-center justify-center rounded-corner-full bg-brand-secondary text-video-title text-brand-primary font-data">
            {i + 1}
          </span>
          <div className="min-w-0 flex-1 leading-snug">
            <div className="text-label-sm text-text-primary">{s.agent}</div>
            <div className="mt-xs text-video-title text-text-secondary">{s.step}</div>
          </div>
        </div>
      ))}
    </div>
  )
}

function OnboardingGuide({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const [ack, setAck] = useState(false)
  const toast = useToast()

  const handleClose = () => {
    if (!ack) {
      toast({ title: '请先阅读指引', desc: '勾选「我已知晓上述功能」后即可关闭', tone: 'warning' })
      return
    }
    onClose()
    toast({ title: '您可以开始使用', desc: '祝您使用愉快，可随时在帮助中心重新查看指引', tone: 'success' })
  }

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="新手指引" size="large">
      <div className="flex flex-col gap-xl">
        <div className="rounded-corner-md border border-brand-primary bg-brand-secondary p-lg">
          <div className="flex items-center gap-md">
            <Sparkles size={18} className="text-brand-primary" />
            <span className="text-label text-text-primary">欢迎使用企业AI智能化平台</span>
          </div>
          <div className="mt-sm text-label-sm text-text-secondary">
            平台以智能体贯通研发设计、工程变更与客户经营等日常工作。以下为两条常用工作流程，帮助您快速上手。
          </div>
        </div>

        <div className="grid gap-xl md:grid-cols-2">
          <div className="flex flex-col gap-md">
            <div className="flex items-center gap-sm text-label-sm text-text-primary">
              <span className="flex size-5 items-center justify-center rounded-corner-full bg-brand-primary text-video-title text-on-brand font-data">
                1
              </span>
              流程一 · 研发设计闭环
            </div>
            <GuideFlow steps={GUIDE_LINE_1} />
          </div>
          <div className="flex flex-col gap-md">
            <div className="flex items-center gap-sm text-label-sm text-text-primary">
              <span className="flex size-5 items-center justify-center rounded-corner-full bg-brand-primary text-video-title text-on-brand font-data">
                2
              </span>
              流程二 · 客户经营闭环
            </div>
            <GuideFlow steps={GUIDE_LINE_2} />
          </div>
        </div>

        <div className="rounded-corner-md border border-border-primary bg-bg-faint p-md text-video-title text-text-tertiary">
          其余未提及的智能体（企业问数、招投标、质量追溯等）均可单独使用，按需进入即可。
        </div>

        <div className="flex flex-col gap-md border-t border-border-primary pt-lg sm:flex-row sm:items-center sm:justify-between">
          <Checkbox label="我已知晓上述功能" defaultChecked={ack} onChange={setAck} />
          <Button variant="primary" size="small" disabled={!ack} onClick={handleClose} iconEnd={<ArrowRight size={16} />}>
            开始使用
          </Button>
        </div>
      </div>
    </Modal>
  )
}

function Login() {
  const navigate = useNavigate()
  const [mode, setMode] = useState<'account' | 'phone'>('account')
  const [account, setAccount] = useState('wanggong')
  const [password, setPassword] = useState('12345678')
  const [showPw, setShowPw] = useState(false)
  const [error, setError] = useState('')
  const [phone, setPhone] = useState('')
  const [sentCode, setSentCode] = useState('')
  const [code, setCode] = useState('')
  const [loading, setLoading] = useState(false)

  const phoneValid = /^\d{11}$/.test(phone)
  const codeValid = /^\d{6}$/.test(code)
  // 账号只要识别到是英文即可；研发工程师密码统一为 12345678
  const accountValid = /^[A-Za-z]+$/.test(account.trim())
  const canLogin = mode === 'account' ? accountValid && password.length > 0 : codeValid

  const sendCode = () => {
    if (!phoneValid) return
    setSentCode(String(Math.floor(100000 + Math.random() * 900000)))
  }
  const submit = () => {
    if (!canLogin || loading) return
    if (mode === 'account') {
      if (!accountValid) {
        setError('企业账号需为英文字母')
        return
      }
      if (password !== '12345678') {
        setError('密码错误，研发工程师登录密码为 12345678')
        return
      }
    }
    setError('')
    setLoading(true)
    // 模拟服务端权限识别后再进入平台
    setTimeout(() => navigate('/dashboard', { state: { showGuide: true } }), 1800)
  }

  return (
    <div className="min-h-screen bg-surface-dark font-sans text-on-brand lg:grid lg:grid-cols-2">
      <div className="relative hidden overflow-hidden border-r border-border-primary p-2xl lg:flex lg:flex-col lg:justify-between">
        <div
          className="absolute inset-0 opacity-50"
          style={{
            backgroundImage:
              'linear-gradient(var(--border-primary) 1px, transparent 1px), linear-gradient(90deg, var(--border-primary) 1px, transparent 1px)',
            backgroundSize: 'var(--space-2xl) var(--space-2xl)',
          }}
        />
        <div className="relative flex items-center gap-lg">
          <div className="flex size-12 items-center justify-center rounded-corner-lg bg-brand-primary">
            <Bot size={24} />
          </div>
          <div>
            <div className="text-heading">{COMPANY}</div>
            <div className="text-label-sm text-text-secondary">ENTERPRISE AI PLATFORM</div>
          </div>
        </div>
        <div className="relative max-w-xl">
          <div className="text-title">
            1 个企业AI智能化平台
            <br />
            <span className="text-brand-primary">8 大业务智能体</span>
          </div>
          <div className="mt-xl text-label text-text-secondary">
            统一接入企业知识库、ERP、PLM、MES、WMS、CRM 等业务系统，让 AI 成为企业流程中的智能执行入口。
          </div>
          <div className="mt-2xl grid grid-cols-3 gap-xl">
            {[
              ['6', '接入业务系统'],
              ['8', '在线智能体'],
              ['1,284', '今日AI任务'],
            ].map(([value, label]) => (
              <div key={label} className="rounded-corner-lg border border-border-primary bg-bg-faint p-xl">
                <div className="text-heading">{value}</div>
                <div className="mt-xs text-video-title text-text-secondary">{label}</div>
              </div>
            ))}
          </div>
        </div>
        <div className="relative flex items-center gap-md text-label-sm text-text-secondary">
          <span className="size-2 rounded-corner-full bg-success" />
          生产环境运行正常 <span>·</span> 数据实时同步 <span>·</span> 等保三级
        </div>
      </div>
      <div className="flex items-center justify-center p-2xl">
        <div className="w-full max-w-md">
          <div className="mb-2xl lg:hidden">
            <div className="text-heading">{COMPANY}</div>
            <div className="text-label-sm text-text-secondary">ENTERPRISE AI PLATFORM</div>
          </div>
          <div className="text-title">{mode === 'account' ? '账号登录' : '手机验证码登录'}</div>
          <div className="mt-xs text-label-sm text-text-secondary">
            {mode === 'account' ? '请使用企业统一身份认证账号登录' : '请输入手机号获取验证码后登录'}
          </div>
          <div className="mt-2xl flex flex-col gap-xl">
            {mode === 'account' ? (
              <>
                <InputField
                  label="企业账号"
                  value={account}
                  onChange={(v) => {
                    setAccount(v)
                    setError('')
                  }}
                  prefix={<Bot size={16} />}
                />
                <InputField
                  label="登录密码"
                  type={showPw ? 'text' : 'password'}
                  value={password}
                  onChange={(v) => {
                    setPassword(v)
                    setError('')
                  }}
                  placeholder="请输入登录密码"
                  prefix={<ShieldCheck size={16} />}
                  suffix={
                    <button
                      type="button"
                      onClick={() => setShowPw((s) => !s)}
                      aria-label={showPw ? '隐藏密码' : '显示密码'}
                      className="flex items-center text-text-tertiary transition-colors hover:text-text-primary"
                    >
                      {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  }
                />
                {error && (
                  <div className="flex items-center gap-sm text-label-sm text-danger">
                    <AlertTriangle size={14} /> {error}
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <Checkbox label="记住本机" defaultChecked />
                  <Button variant="subtle" size="small" onClick={() => setMode('phone')}>
                    忘记密码
                  </Button>
                </div>
              </>
            ) : (
              <>
                <InputField
                  label="手机号"
                  value={phone}
                  onChange={(v) => setPhone(v.replace(/\D/g, '').slice(0, 11))}
                  placeholder="请输入 11 位手机号"
                  prefix={<Phone size={16} />}
                />
                <div className="flex items-end gap-md">
                  <div className="flex-1">
                    <InputField
                      label="验证码"
                      value={code}
                      onChange={(v) => setCode(v.replace(/\D/g, '').slice(0, 6))}
                      placeholder="6 位验证码"
                      prefix={<KeyRound size={16} />}
                    />
                  </div>
                  <Button variant="neutral" disabled={!phoneValid} onClick={sendCode}>
                    发送验证码
                  </Button>
                </div>
                {sentCode && (
                  <div className="flex items-center gap-md rounded-corner-md bg-bg-faint px-lg py-md text-label-sm text-text-secondary">
                    <ShieldCheck size={16} className="text-success" /> 验证码已发送：
                    <span className="font-data text-text-primary">{sentCode}</span>
                    <span className="text-text-tertiary">（演示环境自动填入）</span>
                  </div>
                )}
                <Button variant="subtle" size="small" onClick={() => setMode('account')}>
                  ← 返回账号登录
                </Button>
              </>
            )}
            <Button variant="primary" onClick={submit} disabled={!canLogin || loading} iconEnd={loading ? undefined : <ArrowRight size={16} />}>
              {loading ? (
                <span className="flex items-center gap-md">
                  <Loader2 size={16} className="animate-spin" /> 正在权限识别…
                </span>
              ) : (
                '登录平台'
              )}
            </Button>
          </div>
          <div className="mt-xl rounded-corner-lg border border-border-primary bg-bg-faint p-xl">
            <div className="flex items-center gap-md text-label text-text-primary">
              <ShieldCheck size={16} /> 单点登录 SSO 已启用
            </div>
            <div className="mt-sm text-label-sm text-text-secondary">
              登录后系统将按角色（研发工程师）自动识别可用智能体与数据权限。
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

/* 本周任务趋势 — SVG 折线图，不依赖外部图表库。 */
const weekDays = ['一', '二', '三', '四', '五', '六', '日']
const weekTasks = [18, 24, 31, 27, 28, 12, 8]

function WeeklyTrendChart() {
  const W = 320
  const H = 96
  const pad = { l: 28, r: 12, t: 8, b: 24 }
  const iw = W - pad.l - pad.r
  const ih = H - pad.t - pad.b
  const max = Math.max(...weekTasks)
  const min = 0
  const xs = weekTasks.map((_, i) => pad.l + (i / (weekTasks.length - 1)) * iw)
  const ys = weekTasks.map((v) => pad.t + ih - ((v - min) / (max - min || 1)) * ih)
  const polyline = xs.map((x, i) => `${x},${ys[i]}`).join(' ')
  const area = `${xs[0]},${pad.t + ih} ${polyline} ${xs[xs.length - 1]},${pad.t + ih}`
  // today is index 4 (Friday in demo)
  const todayIdx = 4

  return (
    <div className="flex flex-col gap-md">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ height: 96 }} preserveAspectRatio="none">
        {/* grid lines */}
        {[0.25, 0.5, 0.75, 1].map((g) => (
          <line
            key={g}
            x1={pad.l} y1={pad.t + ih * (1 - g)}
            x2={pad.l + iw} y2={pad.t + ih * (1 - g)}
            stroke="var(--border-primary)" strokeWidth="0.5"
          />
        ))}
        {/* y-axis labels */}
        {[0, Math.round(max / 2), max].map((v, i) => (
          <text
            key={i}
            x={pad.l - 4} y={pad.t + ih - (v / (max || 1)) * ih + 4}
            textAnchor="end"
            style={{ fontSize: 8, fill: 'var(--text-tertiary)', fontFamily: 'var(--font-sans)' }}
          >
            {v}
          </text>
        ))}
        {/* area fill */}
        <polygon points={area} fill="var(--brand-primary)" opacity="0.08" />
        {/* line */}
        <polyline points={polyline} fill="none" stroke="var(--brand-primary)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        {/* dots */}
        {xs.map((x, i) => (
          <circle
            key={i}
            cx={x} cy={ys[i]} r={todayIdx === i ? 4 : 2.5}
            fill={todayIdx === i ? 'var(--brand-primary)' : 'var(--surface-bg)'}
            stroke="var(--brand-primary)"
            strokeWidth={todayIdx === i ? 2 : 1.5}
          />
        ))}
        {/* x-axis day labels */}
        {xs.map((x, i) => (
          <text
            key={i}
            x={x} y={H - 4}
            textAnchor="middle"
            style={{
              fontSize: 9,
              fill: todayIdx === i ? 'var(--brand-primary)' : 'var(--text-tertiary)',
              fontFamily: 'var(--font-sans)',
              fontWeight: todayIdx === i ? 600 : 400,
            }}
          >
            {`周${weekDays[i]}`}
          </text>
        ))}
      </svg>
      {/* summary row */}
      <div className="flex items-center justify-between text-video-title text-text-tertiary">
        <span>本周累计 <span className="font-data text-text-primary">{weekTasks.reduce((a, b) => a + b, 0)}</span> 次任务</span>
        <span>今日 <span className="font-data text-brand-primary">{weekTasks[todayIdx]}</span> 次</span>
      </div>
    </div>
  )
}

/* 各智能体本日调用占比 — 横向进度条。 */
const agentUsageData: [string, number, string][] = [
  ['企业问数智能体', 214, 'bg-brand-primary'],
  ['图纸设计智能体', 36, 'bg-success'],
  ['招投标智能体', 31, 'bg-warning'],
  ['设计数据智能体', 28, 'bg-brand-primary'],
  ['客户沟通智能体', 22, 'bg-success'],
  ['质量追溯智能体', 11, 'bg-danger'],
  ['工程变更智能体', 19, 'bg-warning'],
  ['客户经营智能体', 17, 'bg-brand-primary'],
]
const agentUsageTotal = agentUsageData.reduce((s, [, v]) => s + v, 0)

function AgentUsageBar() {
  const top5 = [...agentUsageData].sort((a, b) => b[1] - a[1]).slice(0, 5)
  const othersTotal = agentUsageTotal - top5.reduce((s, [, v]) => s + v, 0)
  const rows: [string, number, string][] = othersTotal > 0
    ? [...top5, ['其他智能体', othersTotal, 'bg-text-tertiary']]
    : top5

  return (
    <div className="flex flex-col gap-lg">
      {rows.map(([name, calls, colorCls]) => {
        const pct = Math.round((calls / agentUsageTotal) * 100)
        return (
          <div key={name} className="flex flex-col gap-sm">
            <div className="flex items-center justify-between text-label-sm">
              <span className="truncate text-text-primary">{name}</span>
              <span className="ml-lg flex shrink-0 items-center gap-md text-text-tertiary">
                <span className="font-data">{calls}</span>
                <span className="font-data text-text-secondary">{pct}%</span>
              </span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-corner-full bg-bg-subtle">
              <div
                className={`h-full rounded-corner-full transition-all ${colorCls}`}
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        )
      })}
    </div>
  )
}

function Dashboard() {
  const { nav: onNav, openMessages: onMessages } = useOutletContext<LayoutCtxType>()
  const onAgents = () => onNav('agents')
  const stats: [string, string, string, string, typeof Activity][] = [
    ['今日AI任务', '28', '+6', 'text-brand-primary', Activity],
    ['已完成', '24', '85.7%', 'text-success', CheckCircle2],
    ['待人工审核', '3', '需处理', 'text-warning', Clock3],
    ['异常预警', '1', '高风险', 'text-danger', AlertTriangle],
  ]
  // [标题, 状态, 色调, 描述, 进度, 跳转目标智能体]
  const tasks: [string, string, 'success' | 'warning' | 'default', string, number, View][] = [
    ['图纸智能检索', '已完成', 'success', 'TK-20260821-1042 · 图纸设计智能体 · 已找到 5 个相似历史方案', 100, 'design'],
    ['技术协议参数提取', '处理中', 'warning', 'TK-20260821-1039 · 设计数据智能体 · 正在解析技术协议，共识别 42 项参数', 62, 'dataAgent'],
    ['工程变更影响分析', '待确认', 'default', 'TK-20260821-1036 · 工程变更智能体 · 发现 7 项下游影响，2 项高风险', 100, 'changeAgent'],
    ['客户邮件回复', '已完成', 'success', 'TK-20260821-1031 · 客户沟通智能体 · 英文邮件草稿已生成', 100, 'mailbox'],
  ]
  const live: [string, string, string][] = [
    ['已完成技术协议解析', '今天 14:32', 'bg-success'],
    ['发现工程变更影响 EC-20260821-003', '今天 14:28', 'bg-warning'],
    ['ERP 数据同步完成', '今天 14:15', 'bg-brand-primary'],
    ['新增历史图纸 128 份', '今天 13:56', 'bg-brand-primary'],
    ['质量异常批次 LOT-0819-07 已冻结', '今天 13:42', 'bg-danger'],
    ['招投标文件解析完成', '今天 13:20', 'bg-success'],
  ]
  return (
    <>
      <div className="grid grid-cols-2 gap-xl xl:grid-cols-4">
        {stats.map(([label, value, delta, tone, Icon]) => (
          <div key={label} className="rounded-corner-lg border border-border-primary bg-surface-bg p-xl">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-md text-label-sm text-text-secondary">
                <span className={`size-1.5 rounded-corner-full ${tone.replace('text-', 'bg-')}`} />
                {label}
              </span>
              <Icon size={16} className={tone} />
            </div>
            <div className="mt-lg flex items-end justify-between">
              <div className={`font-data text-title ${tone}`}>{value}</div>
              <Badge label={delta} variant={label === '异常预警' ? 'danger' : label === '待人工审核' ? 'warning' : 'secondary'} />
            </div>
          </div>
        ))}
      </div>

      <div className="grid gap-xl xl:grid-cols-[1fr_340px]">
        <div className="rounded-corner-lg border border-border-primary bg-surface-bg p-xl">
          <div className="mb-lg flex items-center justify-between">
            <div>
              <div className="text-heading text-text-primary">我的智能工作</div>
              <div className="mt-xs text-label-sm text-text-secondary">近期由智能体执行的任务</div>
            </div>
            <Button variant="subtle" size="small" onClick={() => onNav('tasks')} iconEnd={<ArrowRight size={16} />}>
              全部任务
            </Button>
          </div>
          <div className="flex flex-col gap-md">
            {tasks.map(([title, status, tone, desc, progress, target]) => (
              <div key={title} className="rounded-corner-md bg-bg-faint p-lg">
                <div className="flex items-center justify-between gap-lg">
                  <div className="flex min-w-0 items-center gap-lg">
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-corner-md bg-brand-secondary text-brand-primary">
                      <Sparkles size={16} />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-md">
                        <span className="text-label text-text-primary">{title}</span>
                        <Status label={status} tone={tone} />
                      </div>
                      <div className="mt-xs truncate text-label-sm text-text-secondary">{desc}</div>
                    </div>
                  </div>
                  <Button variant={status === '处理中' ? 'primary' : 'neutral'} size="small" onClick={() => onNav(target)}>
                    {status === '已完成' ? '查看详情' : '继续处理'}
                  </Button>
                </div>
                {status === '处理中' && (
                  <div className="mt-md h-1.5 overflow-hidden rounded-corner-full bg-bg-subtle">
                    <div className="h-full rounded-corner-full bg-brand-primary" style={{ width: `${progress}%` }} />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-corner-lg border border-border-primary bg-surface-bg p-xl">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-md text-heading text-text-primary">
              <Sparkles size={18} className="text-brand-primary" /> AI 实时动态
            </div>
            <span className="flex items-center gap-sm text-video-title text-success">
              <span className="size-1.5 rounded-corner-full bg-success" /> LIVE
            </span>
          </div>
          <div className="mt-lg flex flex-col gap-lg">
            {live.map(([item, time, tone]) => (
              <button key={item} onClick={onMessages} className="flex gap-md text-left hover:opacity-80">
                <span className={`mt-xs size-2 shrink-0 rounded-corner-full ${tone}`} />
                <span>
                  <span className="block text-label-sm text-text-primary">{item}</span>
                  <span className="text-video-title text-text-tertiary">{time}</span>
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ── 本周任务趋势 + 各智能体本日调用占比 ── */}
      <div className="grid gap-xl xl:grid-cols-2">
        {/* 本周任务趋势折线图 */}
        <div className="rounded-corner-lg border border-border-primary bg-surface-bg p-xl">
          <div className="mb-lg flex items-center justify-between">
            <div>
              <div className="text-heading text-text-primary">本周任务趋势</div>
              <div className="mt-xs text-label-sm text-text-secondary">周一 → 周日 · 每日 AI 任务数量</div>
            </div>
            <span className="flex items-center gap-sm rounded-corner-full bg-brand-secondary px-lg py-sm text-video-title text-brand-primary">
              <Activity size={13} /> 本周
            </span>
          </div>
          <WeeklyTrendChart />
        </div>

        {/* 各智能体本日调用占比 */}
        <div className="rounded-corner-lg border border-border-primary bg-surface-bg p-xl">
          <div className="mb-lg flex items-center justify-between">
            <div>
              <div className="text-heading text-text-primary">各智能体本日调用占比</div>
              <div className="mt-xs text-label-sm text-text-secondary">今日总调用 420 次</div>
            </div>
            <span className="flex items-center gap-sm text-video-title text-success">
              <span className="size-1.5 rounded-corner-full bg-success" /> 今日
            </span>
          </div>
          <AgentUsageBar />
        </div>
      </div>

      <div className="rounded-corner-lg border border-border-primary bg-surface-bg p-xl">
        <div className="mb-lg flex items-center justify-between">
          <div className="text-heading text-text-primary">我的常用智能体</div>
          <Button variant="subtle" size="small" onClick={onAgents}>
            查看全部
          </Button>
        </div>
        <div className="grid gap-xl md:grid-cols-2 xl:grid-cols-4">
          {agents.map(([name, desc, calls], i) => {
            const route: View = agentRoutes[i]
            return (
              <div key={name} className="rounded-corner-md bg-bg-faint p-lg">
                <div className="flex items-center justify-between">
                  <div className="flex size-8 items-center justify-center rounded-corner-md bg-brand-secondary text-brand-primary">
                    <Bot size={16} />
                  </div>
                  <Status label="运行中" />
                </div>
                <div className="mt-lg text-label text-text-primary">{name}</div>
                <div className="mt-xs min-h-10 text-label-sm text-text-secondary">{desc}</div>
                <div className="mt-lg flex items-center justify-between">
                  <span className="text-video-title text-text-secondary">今日调用 {calls} 次</span>
                  <Button variant="subtle" size="small" onClick={() => onNav(route)}>
                    进入
                  </Button>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </>
  )
}

function Agents() {
  const { nav: onEnter } = useOutletContext<LayoutCtxType>()
  return (
    <div className="flex flex-col gap-2xl">
      <div className="flex items-center gap-lg">
        <Status label="8 个智能体运行中" />
        <span className="text-label-sm text-text-secondary">今日调用 420 次</span>
      </div>
      {agentGroups.map(({ group, accent, range }) => (
        <div key={group} className="flex flex-col gap-lg">
          <div className="flex items-center gap-md">
            <span className={`h-4 w-1 rounded-corner-full ${accent}`} />
            <span className="text-label text-text-primary">{group}</span>
          </div>
          <div className="grid gap-xl md:grid-cols-2 xl:grid-cols-3">
            {agents.slice(range[0], range[1]).map(([name, desc, calls, dept, source], i) => (
              <div key={name} className="flex flex-col rounded-corner-lg border border-border-primary bg-surface-bg p-xl">
                <div className="flex items-center justify-between">
                  <div className="flex size-10 items-center justify-center rounded-corner-md bg-brand-secondary text-brand-primary">
                    <Bot size={20} />
                  </div>
                  <Status label="运行中" />
                </div>
                <div className="mt-lg text-heading text-text-primary">{name}</div>
                <div className="mt-xs min-h-10 text-label-sm text-text-secondary">{desc}</div>
                <div className="mt-lg grid grid-cols-3 gap-lg rounded-corner-md bg-bg-faint p-lg">
                  <div>
                    <div className="font-data text-label text-brand-primary">{calls}</div>
                    <div className="text-video-title text-text-tertiary">今日调用</div>
                  </div>
                  <div>
                    <div className="font-data text-label text-text-primary">{18 + i * 6}</div>
                    <div className="text-video-title text-text-tertiary">服务人数</div>
                  </div>
                  <div>
                    <div className="font-data text-label text-text-primary">14:32</div>
                    <div className="text-video-title text-text-tertiary">最近运行</div>
                  </div>
                </div>
                <div className="mt-lg flex flex-col gap-sm text-label-sm">
                  <div className="flex justify-between">
                    <span className="text-text-tertiary">所属部门</span>
                    <span className="text-text-primary">{dept}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-text-tertiary">数据源</span>
                    <span className="text-text-primary">{source}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-text-tertiary">权限范围</span>
                    <span className="text-text-primary">{group === '研发设计' ? '研发人员' : '授权岗位'}</span>
                  </div>
                </div>
                <Button
                  className="mt-lg"
                  variant="neutral"
                  iconStart={<ArrowRight size={16} />}
                  onClick={() => onEnter(agentRoutes[range[0] + i])}
                >
                  进入智能体
                </Button>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

type HistoryPlan = {
  id: string
  name: string
  sim: number
  pressure: string
  dn: string
  mat: string
  year: string
  ver: string
}

const historyPlans: HistoryPlan[] = [
  { id: 'GD-2024-118', name: '城西燃气调压站设备', sim: 96, pressure: '1.6MPa', dn: 'DN200', mat: '304不锈钢', year: '2024', ver: 'V3.2' },
  { id: 'GD-2023-087', name: '华北 LNG 气化装置', sim: 94, pressure: '2.5MPa', dn: 'DN200', mat: '304不锈钢', year: '2023', ver: 'V2.1' },
  { id: 'GD-2022-063', name: '临港天然气门站设备', sim: 91, pressure: '1.6MPa', dn: 'DN250', mat: '304不锈钢', year: '2022', ver: 'V4.0' },
  { id: 'GD-2022-041', name: '东部储配站调压橇', sim: 88, pressure: '2.5MPa', dn: 'DN150', mat: '316L', year: '2022', ver: 'V1.4' },
  { id: 'GD-2021-115', name: '西北输气首站设备', sim: 85, pressure: '1.6MPa', dn: 'DN200', mat: '304不锈钢', year: '2021', ver: 'V3.0' },
]

function DesignAgent() {
  const toast = useToast()
  const { nav } = useOutletContext<LayoutCtxType>()
  const [confirmOpen, setConfirmOpen] = useState(false)
  const onApply = () => setConfirmOpen(true)
  const onSubmitTask = () => nav('dataAgent')
  const searchSteps = ['解析设计需求', '检索企业历史图纸知识库', '参数规则过滤', '相似度匹配', '生成推荐结果']
  const [query, setQuery] = useState('查找设计压力2.5MPa、DN200、天然气介质、304材质的历史相似设备图纸。')
  const [phase, setPhase] = useState<'input' | 'results' | 'compare'>('input')
  const [plan, setPlan] = useState<HistoryPlan | null>(null)
  const [advice, setAdvice] = useState(false)
  const proc = useProcessing(searchSteps.length)

  useEffect(() => {
    if (proc.done && phase === 'input') setPhase('results')
  }, [proc.done, phase])

  // [参数项, 历史方案值, 当前需求值, 是否变化]
  const diffs: [string, string, string, boolean][] = [
    ['设计压力', plan?.pressure ?? '1.6MPa', '2.5MPa', true],
    ['公称管径', plan?.dn ?? 'DN200', 'DN200', false],
    ['材质', plan?.mat ?? '304不锈钢', '304不锈钢', false],
    ['输送介质', '天然气', '天然气', false],
    ['设计温度', '150℃', '180℃', true],
    ['法兰标准', 'HG/T 20592', 'HG/T 20615', true],
  ]

  return (
    <div className="flex flex-col gap-xl">
      <StoryProgress current={phase === 'compare' ? 1 : 0} />

      {phase !== 'compare' && (
        <div className="grid gap-xl xl:grid-cols-[1fr_320px]">
          <div className="flex flex-col gap-xl">
            <div className="rounded-corner-lg border border-border-primary bg-surface-bg p-xl">
              <div className="flex items-center gap-lg">
                <div className="flex size-10 items-center justify-center rounded-corner-md bg-brand-secondary text-brand-primary">
                  <FileSearch size={20} />
                </div>
                <div>
                  <div className="text-heading text-text-primary">您好，王工，需要查找什么设计方案？</div>
                  <div className="text-label-sm text-text-secondary">
                    请输入设计需求，例如：DN200、设计压力2.5MPa、介质天然气、材质304不锈钢
                  </div>
                </div>
              </div>
              <div className="mt-xl">
                <InputField label="设计需求" value={query} onChange={setQuery} prefix={<Search size={16} />} />
                <div className="mt-xl flex justify-end">
                  <Button
                    variant="primary"
                    onClick={() => {
                      setPhase('input')
                      proc.start()
                    }}
                    disabled={proc.running}
                    iconEnd={<ArrowRight size={16} />}
                  >
                    {proc.running ? '正在检索企业历史图纸库…' : '开始检索'}
                  </Button>
                </div>
              </div>
            </div>

            {phase === 'results' && (
              <div className="rounded-corner-lg border border-border-primary bg-surface-bg p-xl">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-heading text-text-primary">历史相似方案</div>
                    <div className="mt-xs text-label-sm text-text-secondary">需求解析 → 知识库检索 → 参数规则过滤 → 相似度匹配</div>
                  </div>
                  <Status label="已找到 5 项" />
                </div>
                <div className="mt-xl flex flex-col gap-md">
                  {historyPlans.map((p) => (
                    <div key={p.id} className="rounded-corner-md bg-bg-faint p-lg">
                      <div className="flex items-start justify-between gap-lg">
                        <div className="min-w-0">
                          <div className="flex items-center gap-md">
                            <span className="font-data text-label text-text-primary">{p.id}</span>
                            <span className="truncate text-label-sm text-text-secondary">{p.name}</span>
                          </div>
                          <div className="mt-md flex flex-wrap gap-x-xl gap-y-xs text-video-title text-text-secondary">
                            <span>设计压力 <span className="font-data text-text-primary">{p.pressure}</span></span>
                            <span>管径 <span className="font-data text-text-primary">{p.dn}</span></span>
                            <span>材质 <span className="text-text-primary">{p.mat}</span></span>
                            <span>年份 <span className="font-data text-text-primary">{p.year}</span></span>
                            <span>版本 <span className="font-data text-text-primary">{p.ver}</span></span>
                          </div>
                        </div>
                        <div className="flex shrink-0 flex-col items-end gap-sm">
                          <span className="font-data text-heading text-brand-primary">{p.sim}%</span>
                          <span className="text-video-title text-text-tertiary">相似度</span>
                        </div>
                      </div>
                      <div className="mt-lg flex items-center gap-md">
                        <Button
                          variant="subtle"
                          size="small"
                          onClick={() => toast({ title: `已打开图纸 ${randomDrawingCode()}`, tone: 'info' })}
                        >
                          查看图纸
                        </Button>
                        <Button
                          variant="neutral"
                          size="small"
                          onClick={() => {
                            setPlan(p)
                            setAdvice(false)
                            setPhase('compare')
                          }}
                        >
                          参数对比
                        </Button>
                        <Button
                          variant="primary"
                          size="small"
                          onClick={() => {
                            setPlan(p)
                            onApply()
                          }}
                        >
                          复用方案
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="rounded-corner-lg border border-border-primary bg-surface-bg p-xl">
            <div className="text-heading text-text-primary">AI 处理状态</div>
            <div className="mt-lg">
              <Stepper steps={searchSteps} idx={proc.idx < 0 ? 0 : proc.idx} />
            </div>
            {proc.running && <div className="text-label-sm text-warning">正在检索企业历史图纸库……</div>}
          </div>
        </div>
      )}

      {phase === 'compare' && plan && (
        <div className="flex flex-col gap-xl">
          <Panel
            title="历史方案智能对比"
            subtitle="AI 自动标记参数差异"
            icon={Layers}
            action={
              <Button variant="subtle" size="small" onClick={() => setPhase('results')}>
                返回结果
              </Button>
            }
          >
            {/* Reference-matched comparison table: tinted header row + row dividers,
                data values in the monospace face, changed rows highlighted. */}
            <div className="overflow-hidden rounded-corner-md border border-border-primary">
              <div className="grid grid-cols-[1.1fr_1fr_1fr_0.7fr] gap-lg bg-bg-faint px-lg py-md text-video-title text-text-tertiary">
                <span>参数项</span>
                <span>历史方案 · {plan.id}</span>
                <span>当前需求 · DT-20260918-042</span>
                <span className="text-right">差异</span>
              </div>
              {diffs.map(([k, from, to, changed], i) => (
                <div
                  key={k}
                  className={`grid grid-cols-[1.1fr_1fr_1fr_0.7fr] items-center gap-lg px-lg py-lg text-label-sm ${
                    i > 0 ? 'border-t border-border-primary' : ''
                  } ${changed ? 'bg-bg-subtle' : ''}`}
                >
                  <span className="text-text-secondary">{k}</span>
                  <span className="font-data text-text-tertiary">{from}</span>
                  <span className={`font-data ${changed ? 'text-warning' : 'text-text-primary'}`}>{to}</span>
                  <span className="flex justify-end">
                    {changed ? (
                      <Badge label="已变更" variant="warning" />
                    ) : (
                      <span className="text-success">
                        <CheckCircle2 size={16} />
                      </span>
                    )}
                  </span>
                </div>
              ))}
            </div>
          </Panel>

          <Panel title="AI 结论" subtitle="基于设计规范与历史方案的分析建议" icon={Sparkles}>
            <div className="text-label-sm text-text-secondary">
              当前需求与历史方案 {plan.id} 整体匹配度 {plan.sim}%，建议重点调整设计压力相关参数，并重新校核壁厚及相关设计计算。
            </div>
            {advice && (
              <div className="mt-lg rounded-corner-md bg-bg-faint p-lg">
                <div className="text-label-sm text-text-primary">设计建议</div>
                <ul className="mt-sm flex flex-col gap-xs text-label-sm text-text-secondary">
                  <li>· 设计压力升至 2.5MPa，筒体最小壁厚按 GB 150 重新校核（初算 +2.4mm）。</li>
                  <li>· 连接法兰由 PN16 升级为 PN25，复核密封面与螺栓等级。</li>
                  <li>· 保持 DN200 / 304 材质与介质天然气不变，可直接复用管路布置。</li>
                </ul>
                <div className="mt-lg flex flex-wrap gap-md">
                  <span className="text-video-title text-text-tertiary">依据来源</span>
                  {['GB 150 压力容器', `历史方案 ${plan.id}`, '技术协议库 v2', '设计规范知识库'].map((s) => (
                    <Badge key={s} label={s} variant="secondary" />
                  ))}
                </div>
              </div>
            )}
            <div className="mt-lg flex flex-wrap items-center gap-md">
              <Button variant="neutral" iconStart={<Sparkles size={16} />} onClick={() => setAdvice(true)}>
                生成设计建议
              </Button>
              <Button variant="neutral" onClick={onApply}>
                引用历史方案
              </Button>
              <Button variant="primary" iconEnd={<ArrowRight size={16} />} onClick={onSubmitTask}>
                提交设计任务
              </Button>
            </div>
          </Panel>
        </div>
      )}

      <Modal
        isOpen={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="引用历史方案"
        size="small"
        footer={
          <>
            <Button variant="neutral" onClick={() => setConfirmOpen(false)}>取消</Button>
            <Button
              variant="primary"
              onClick={() => {
                setConfirmOpen(false)
                toast({ title: '已创建设计任务 DT-20260918-042', desc: '状态：等待王工人工确认', tone: 'success' })
              }}
            >
              确认创建
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-lg">
          <div className="text-label text-text-primary">方案 GD-2024-118 将作为当前项目的参考基线。</div>
          <div className="text-label-sm text-text-secondary">AI 建议：重点重新校核设计压力相关壁厚及连接法兰等级。系统不会自动写入 PLM。</div>
          <Checkbox label="我已阅读 AI 建议与数据依据" defaultChecked />
        </div>
      </Modal>
    </div>
  )
}

function DataAgent() {
  const toast = useToast()
  const { nav } = useOutletContext<LayoutCtxType>()
  const onGoChange = () => nav('changeAgent')
  const statusSteps = ['正在解析报告', '已识别 42 项参数', '发现 3 项关键参数', '正在与技术协议进行一致性校验']
  const [phase, setPhase] = useState<'upload' | 'result' | 'done'>('upload')
  const [uploaded, setUploaded] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const proc = useProcessing(statusSteps.length)

  const handleUpload = () => {
    setUploaded(true)
    proc.start()
    toast({ title: '已上传计算报告', desc: '设备换热计算报告_HTRI_20260821.pdf · 2.4 MB', tone: 'success' })
  }

  useEffect(() => {
    if (proc.done && phase === 'upload') setPhase('result')
  }, [proc.done, phase])

  const params: [string, string][] = [
    ['设计压力', '2.5MPa'],
    ['许用应力', '137MPa'],
    ['换热效率', '86.4%'],
    ['设计温度', '180℃'],
    ['管程压降', '0.18MPa'],
  ]
  const checks: [string, boolean][] = [
    ['设计温度：一致', true],
    ['材质：一致', true],
    ['设计压力：一致', true],
    ['换热效率：与历史方案存在差异', false],
  ]

  return (
    <div className="flex flex-col gap-xl">
      <StoryProgress current={phase === 'done' ? 3 : 2} />

      {/* 智能体信息卡（模仿图3） */}
      <div className="rounded-corner-lg border border-border-primary bg-surface-bg p-xl">
        <div className="flex flex-wrap items-center justify-between gap-lg">
          <div className="flex items-center gap-lg">
            <div className="flex size-12 items-center justify-center rounded-corner-lg bg-brand-secondary text-brand-primary">
              <Sparkles size={24} />
            </div>
            <div>
              <div className="flex items-center gap-md">
                <span className="text-heading text-text-primary">设计数据智能体</span>
                <Status label="运行中" />
              </div>
              <div className="mt-xs text-label-sm text-text-secondary">
                服务部门：研发中心 · 数据源：PLM · 技术协议库 · 知识库：HTRI/Caesar II 报告、设计规范 · 权限：研发人员
              </div>
            </div>
          </div>
          <div className="flex gap-2xl">
            <div className="text-right">
              <div className="font-data text-title text-text-primary">28</div>
              <div className="text-video-title text-text-tertiary">今日调用</div>
            </div>
            <div className="text-right">
              <div className="font-data text-title text-brand-primary">38</div>
              <div className="text-video-title text-text-tertiary">服务人数</div>
            </div>
          </div>
        </div>
      </div>

      {!uploaded ? (
        <div className="grid gap-xl xl:grid-cols-2">
          <div className="rounded-corner-lg border border-border-primary bg-surface-bg p-xl">
            <div className="flex items-center gap-lg">
              <div className="flex size-10 items-center justify-center rounded-corner-md bg-brand-secondary text-brand-primary">
                <FileUp size={20} />
              </div>
              <div>
                <div className="text-label text-text-primary">上传专业计算报告</div>
                <div className="text-video-title text-text-tertiary">支持 HTRI / Caesar II / ANSYS</div>
              </div>
            </div>
            <button
              onClick={handleUpload}
              className="mt-lg flex w-full flex-col items-center gap-md rounded-corner-lg border border-dashed border-border-primary bg-bg-faint py-2xl transition-colors hover:bg-bg-hover"
            >
              <span className="flex size-12 items-center justify-center rounded-corner-full bg-brand-secondary text-brand-primary">
                <FileUp size={22} />
              </span>
              <span className="text-label text-text-primary">点击上传计算报告</span>
              <span className="text-video-title text-text-tertiary">PDF · 最大 50MB</span>
            </button>
          </div>
          <div className="flex items-center justify-center rounded-corner-lg border border-border-primary bg-surface-bg p-xl text-center text-label-sm text-text-tertiary">
            上传报告后，AI 将自动提取并校验设计参数
          </div>
        </div>
      ) : (
      <div className="grid gap-xl xl:grid-cols-[1fr_320px]">
        <div className="flex flex-col gap-xl">
          <div className="rounded-corner-lg border border-border-primary bg-surface-bg p-xl">
            <div className="text-heading text-text-primary">上传专业计算报告</div>
            <div className="mt-lg flex items-center justify-between gap-lg rounded-corner-md border border-border-primary bg-bg-faint p-lg">
              <div className="flex items-center gap-lg">
                <div className="flex size-10 items-center justify-center rounded-corner-md bg-brand-secondary text-brand-primary">
                  <FileUp size={20} />
                </div>
                <div>
                  <div className="text-label-sm text-text-primary">设备换热计算报告_HTRI_20260821.pdf</div>
                  <div className="text-video-title text-text-tertiary">2.4 MB · HTRI 换热计算</div>
                </div>
              </div>
              {proc.running ? (
                <span className="flex items-center gap-md text-label-sm text-warning">
                  <Loader2 size={16} className="animate-spin" /> 正在解析…
                </span>
              ) : (
                <Status label="解析完成" />
              )}
            </div>
          </div>

          {phase !== 'upload' && (
            <>
              <div className="rounded-corner-lg border border-border-primary bg-surface-bg p-xl">
                <div className="text-heading text-text-primary">自动识别参数</div>
                <div className="mt-lg grid grid-cols-2 gap-lg md:grid-cols-3">
                  {params.map(([k, v]) => (
                    <div key={k} className="rounded-corner-md bg-bg-faint p-lg">
                      <div className="text-video-title text-text-tertiary">{k}</div>
                      <div className="mt-xs font-data text-label text-text-primary">{v}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-corner-lg border border-border-primary bg-surface-bg p-xl">
                <div className="flex items-center justify-between">
                  <div className="text-heading text-text-primary">参数校验结果</div>
                  <Status label="与技术协议校验" tone="default" />
                </div>
                <div className="mt-lg flex flex-col gap-md">
                  {checks.map(([label, ok]) => (
                    <div
                      key={label}
                      className={`flex items-center gap-md rounded-corner-md p-lg text-label-sm ${ok ? 'bg-bg-faint' : 'bg-bg-subtle'}`}
                    >
                      {ok ? (
                        <CheckCircle2 size={16} className="text-success" />
                      ) : (
                        <AlertTriangle size={16} className="text-warning" />
                      )}
                      <span className={ok ? 'text-text-primary' : 'text-warning'}>{label}</span>
                    </div>
                  ))}
                </div>
                {phase === 'result' && (
                  <div className="mt-xl flex flex-wrap items-center gap-md border-t border-border-primary pt-xl">
                    <Button
                      variant="neutral"
                      onClick={() => toast({ title: '换热效率差异：历史 88.2% vs 当前 86.4%，需人工确认', tone: 'warning' })}
                    >
                      查看差异
                    </Button>
                    <Button variant="primary" iconStart={<ShieldCheck size={16} />} onClick={() => setConfirmOpen(true)}>
                      确认写入 PLM
                    </Button>
                  </div>
                )}
                {phase === 'done' && (
                  <div className="mt-lg flex flex-col gap-lg rounded-corner-md bg-bg-faint p-lg">
                    <div className="flex items-center gap-md text-label text-success">
                      <CheckCircle2 size={18} /> PLM 同步成功
                    </div>
                    <div className="flex flex-col gap-xs text-label-sm text-text-secondary">
                      <span>同步时间：2026-08-21 15:42</span>
                      <span>操作人：王工</span>
                      <span>闭环：专业软件 → AI 解析 → 参数校验 → 人工确认 → PLM 回写</span>
                    </div>
                    <div>
                      <Button variant="primary" iconEnd={<ArrowRight size={16} />} onClick={onGoChange}>
                        发起工程变更
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        <div className="rounded-corner-lg border border-border-primary bg-surface-bg p-xl">
          <div className="text-heading text-text-primary">AI 处理状态</div>
          <div className="mt-lg">
            <Stepper steps={statusSteps} idx={proc.idx < 0 ? 0 : proc.done ? statusSteps.length : proc.idx} />
          </div>
        </div>
      </div>
      )}

      <Modal
        isOpen={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="写入 PLM 确认"
        size="small"
        footer={
          <>
            <Button variant="neutral" onClick={() => setConfirmOpen(false)}>
              取消
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                setConfirmOpen(false)
                setPhase('done')
              }}
            >
              确认写入
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-lg">
          <div className="text-label text-text-primary">以下参数将写入 PLM 产品属性，是否确认？</div>
          <div className="flex flex-col gap-sm">
            {params.map(([k, v]) => (
              <div key={k} className="flex justify-between text-label-sm">
                <span className="text-text-tertiary">{k}</span>
                <span className="font-data text-text-primary">{v}</span>
              </div>
            ))}
          </div>
          <Checkbox label="我已确认参数校验结果与技术协议一致" defaultChecked />
        </div>
      </Modal>
    </div>
  )
}

type ImpactNode = {
  key: string
  label: string
  icon: typeof Package
  x: number
  y: number
  risk: 'high' | 'mid' | 'low'
  detail: string
}

function ChangeAgent() {
  const toast = useToast()
  const { nav } = useOutletContext<LayoutCtxType>()
  const onDone = () => nav('tasks')
  const analysisSteps = ['读取工程变更单 EC-20260821-003', '解析变更对象', '关联 BOM', '分析库存', '分析在制品', '分析采购订单', '分析生产计划']
  const [phase, setPhase] = useState<'trigger' | 'result' | 'done'>('trigger')
  const [node, setNode] = useState<string | null>(null)
  const proc = useProcessing(analysisSteps.length)

  useEffect(() => {
    if (proc.done && phase === 'trigger') setPhase('result')
  }, [proc.done, phase])

  const nodes: ImpactNode[] = [
    { key: 'draw', label: '图纸', icon: FileText, x: 50, y: 14, risk: 'low', detail: '图纸 GD-2024-118 版本需由 V3.2 升级并重新签审。' },
    { key: 'bom', label: 'BOM', icon: Layers, x: 84, y: 33, risk: 'mid', detail: 'BOM 中法兰、壁厚相关物料需同步更新（3 项）。' },
    { key: 'stock', label: '库存', icon: Boxes, x: 84, y: 67, risk: 'mid', detail: '库存物料 3 项受影响，建议复核可用量。' },
    { key: 'buy', label: '采购', icon: Package, x: 50, y: 86, risk: 'high', detail: '采购订单 PO20260818021｜压力容器法兰｜状态：已采购｜建议：暂停后续入库/使用。' },
    { key: 'wip', label: '在制品', icon: Factory, x: 16, y: 67, risk: 'high', detail: '在制品 WO20260821008｜加工中｜建议：暂停生产并重新确认图纸版本。' },
    { key: 'plan', label: '生产任务', icon: Truck, x: 16, y: 33, risk: 'mid', detail: '生产任务 2 项需重新排程，等待新图纸版本。' },
    { key: 'pm', label: '项目经理', icon: Users, x: 50, y: 50, risk: 'low', detail: '项目经理需知悉变更并确认交期影响。' },
  ]
  const riskTone = (r: string) => (r === 'high' ? 'text-danger' : r === 'mid' ? 'text-warning' : 'text-text-secondary')
  const riskBg = (r: string) => (r === 'high' ? 'bg-danger' : r === 'mid' ? 'bg-warning' : 'bg-brand-primary')
  const selected = nodes.find((n) => n.key === node)

  return (
    <div className="flex flex-col gap-xl">
      <StoryProgress current={4} />

      <div className="rounded-corner-lg border border-border-primary bg-surface-bg p-xl">
        <div className="flex flex-wrap items-center justify-between gap-lg">
          <div>
            <div className="text-heading text-text-primary">工程变更单 EC-20260821-003</div>
            <div className="mt-xs text-label-sm text-text-secondary">设备设计压力由 1.6MPa 调整为 2.5MPa</div>
          </div>
          <Button
            variant="primary"
            onClick={() => {
              setPhase('trigger')
              proc.start()
            }}
            disabled={proc.running}
            iconStart={<Workflow size={16} />}
          >
            {proc.running ? '正在分析业务数据…' : '开始影响分析'}
          </Button>
        </div>
        {proc.running && (
          <div className="mt-lg flex flex-wrap items-center gap-md">
            {analysisSteps.map((s, i) => (
              <span key={s} className="flex items-center gap-md">
                <span
                  className={`flex items-center gap-sm rounded-corner-full px-lg py-sm text-video-title leading-none ${
                    i < proc.idx ? 'bg-brand-secondary text-brand-primary' : i === proc.idx ? 'bg-brand-primary text-on-brand' : 'bg-bg-faint text-text-tertiary'
                  }`}
                >
                  {i < proc.idx ? <CheckCircle2 size={12} /> : null}
                  {s.replace('分析', '').replace('关联', '').replace('读取', '').replace('解析', '')}
                </span>
                {i < analysisSteps.length - 1 && <ArrowDown size={12} className="rotate-[-90deg] text-text-tertiary" />}
              </span>
            ))}
          </div>
        )}
      </div>

      {phase !== 'trigger' && (
        <>
          <div className="grid grid-cols-2 gap-xl md:grid-cols-4">
            {[
              ['潜在影响', '7', 'text-text-primary'],
              ['高风险', '2', 'text-danger'],
              ['中风险', '3', 'text-warning'],
              ['低风险', '2', 'text-success'],
            ].map(([label, value, tone]) => (
              <div key={label} className="rounded-corner-lg border border-border-primary bg-surface-bg p-xl">
                <div className="text-label-sm text-text-secondary">{label}</div>
                <div className={`mt-md font-data text-title ${tone}`}>{value}</div>
              </div>
            ))}
          </div>

          <div className="grid gap-xl xl:grid-cols-[1fr_380px]">
            <div className="flex flex-col gap-lg">
              {[
                ['high', '采购订单 PO20260818021', '物料：压力容器法兰 · 状态：已采购', '建议：暂停后续入库 / 使用'],
                ['high', '在制品 WO20260821008', '生产状态：加工中', '建议：暂停生产并重新确认图纸版本'],
                ['mid', '库存物料（3 项）', '受影响物料需复核可用量', '建议：冻结相关批次待确认'],
                ['mid', '生产任务（2 项）', '排程受图纸版本影响', '建议：等待新版本后重新排程'],
              ].map(([risk, title, meta, tip]) => (
                <div key={title} className="rounded-corner-lg border border-border-primary bg-surface-bg p-xl">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-md">
                      <span className={`size-2 rounded-corner-full ${riskBg(risk)}`} />
                      <span className="text-label text-text-primary">{title}</span>
                    </div>
                    <Status label={risk === 'high' ? '高风险' : '中风险'} tone={risk === 'high' ? 'danger' : 'warning'} />
                  </div>
                  <div className="mt-sm text-label-sm text-text-secondary">{meta}</div>
                  <div className={`mt-xs text-label-sm ${riskTone(risk)}`}>{tip}</div>
                </div>
              ))}
            </div>

            <div className="rounded-corner-lg border border-border-primary bg-surface-bg p-xl">
              <div className="text-heading text-text-primary">影响关系图</div>
              <div className="mt-xs text-label-sm text-text-secondary">点击任意节点查看详细影响</div>
              {/* Custom radial impact map — kit has no graph/diagram component */}
              <div className="relative mt-lg h-80">
                <svg className="absolute inset-0 size-full" viewBox="0 0 100 100" preserveAspectRatio="none">
                  {nodes.filter((n) => n.key !== 'pm').map((n) => (
                    <line key={n.key} x1="50" y1="50" x2={n.x} y2={n.y} stroke="var(--border-primary)" strokeWidth="0.5" />
                  ))}
                </svg>
                {nodes.map((n) => {
                  const center = n.key === 'pm'
                  return (
                    <button
                      key={n.key}
                      onClick={() => setNode(n.key)}
                      style={{ left: `${n.x}%`, top: `${n.y}%` }}
                      className="absolute -translate-x-1/2 -translate-y-1/2"
                    >
                      <span
                        className={`flex flex-col items-center gap-xs rounded-corner-md px-md py-sm text-video-title transition-colors ${
                          center
                            ? 'bg-brand-primary text-on-brand'
                            : node === n.key
                              ? 'bg-brand-secondary text-brand-primary'
                              : 'bg-bg-faint text-text-secondary hover:bg-bg-hover'
                        }`}
                      >
                        <n.icon size={16} />
                        {center ? 'EC-...003' : n.label}
                        {!center && <span className={`size-1.5 rounded-corner-full ${riskBg(n.risk)}`} />}
                      </span>
                    </button>
                  )
                })}
              </div>
              <div className="mt-lg rounded-corner-md bg-bg-faint p-lg text-label-sm text-text-secondary">
                {selected ? selected.detail : '中心节点：工程变更单 EC-20260821-003。'}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-md">
            <Button
              variant="primary"
              iconStart={<Send size={16} />}
              onClick={() => {
                setPhase('done')
                toast({ title: '已通知相关人员', desc: '研发 · 采购 · 生产 · 项目经理已收到变更提醒', tone: 'success' })
              }}
            >
              通知相关人员
            </Button>
            <Button
              variant="neutral"
              iconStart={<FileText size={16} />}
              onClick={() => toast({ title: '变更影响报告已生成', desc: 'EC-20260821-003 影响分析报告.pdf · 已归档知识库', tone: 'info' })}
            >
              生成变更影响报告
            </Button>
            <Button
              variant="neutral"
              iconStart={<ShieldCheck size={16} />}
              onClick={() => toast({ title: '风险处置已确认', desc: '2 项高风险任务已冻结，待人工复核', tone: 'warning' })}
            >
              确认风险处置
            </Button>
          </div>

          {phase === 'done' && (
            <div className="rounded-corner-lg border border-border-primary bg-surface-bg p-lg">
              <div className="flex items-center gap-md text-label text-success">
                <CheckCircle2 size={16} /> 工程变更已完成影响分析
              </div>
              <div className="mt-sm flex flex-col gap-xs text-label-sm text-text-secondary">
                <span>7 项影响已通知研发、采购、生产与项目经理</span>
                <span>2 项高风险任务待人工确认</span>
              </div>
              <div className="mt-md flex flex-wrap gap-sm">
                {['研发', '采购', '生产', '项目经理'].map((r) => (
                  <Badge key={r} label={`已通知 ${r}`} variant="success" />
                ))}
              </div>
              <Button className="mt-md" variant="neutral" size="small" iconEnd={<ArrowRight size={16} />} onClick={onDone}>
                查看任务记录
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  )
}

/* Shared agent header card (智能体信息卡) reused by the 5 quick-demo agents. */
function AgentHeader({
  icon: Icon,
  name,
  meta,
  calls,
  users,
}: {
  icon: typeof Home
  name: string
  meta: string
  calls: string
  users: string
}) {
  return (
    <div className="rounded-corner-lg border border-border-primary bg-surface-bg p-xl">
      <div className="flex flex-wrap items-center justify-between gap-lg">
        <div className="flex items-center gap-lg">
          <div className="flex size-12 items-center justify-center rounded-corner-lg bg-brand-secondary text-brand-primary">
            <Icon size={24} />
          </div>
          <div>
            <div className="flex items-center gap-md">
              <span className="text-heading text-text-primary">{name}</span>
              <Status label="运行中" />
            </div>
            <div className="mt-xs text-label-sm text-text-secondary">{meta}</div>
          </div>
        </div>
        <div className="flex gap-2xl">
          <div className="text-right">
            <div className="font-data text-title text-text-primary">{calls}</div>
            <div className="text-video-title text-text-tertiary">今日调用</div>
          </div>
          <div className="text-right">
            <div className="font-data text-title text-brand-primary">{users}</div>
            <div className="text-video-title text-text-tertiary">服务人数</div>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ── 企业问数智能体 ───────────────────────────────────────── */
const askMonths = ['01', '02', '03', '04', '05', '06', '07', '08']
const askOutput = [1120, 900, 1180, 1320, 1290, 1560, 1520, 1680] // 产量趋势
const askSales = [820, 640, 900, 1080, 1050, 1240, 1300, 1360] // 销售额趋势
const askBars = [1120, 900, 1420, 1580, 1480, 1780, 1700, 1960] // 各产品线销售额对比
const askLines: [string, string, string, string, string][] = [
  ['调压设备', '486', '¥ 6,842 万', '27.4%', '99%'],
  ['计量橇装', '372', '¥ 5,120 万', '24.8%', '96%'],
  ['换热设备', '298', '¥ 4,336 万', '25.6%', '91%'],
  ['储配设备', '204', '¥ 2,902 万', '26.0%', '88%'],
]

function LineTrend() {
  const w = 320
  const h = 150
  const max = 2000
  const pts = (arr: number[]) =>
    arr
      .map((v, i) => `${(i / (arr.length - 1)) * w},${h - (v / max) * h}`)
      .join(' ')
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-40 w-full" preserveAspectRatio="none">
      {[0.25, 0.5, 0.75].map((g) => (
        <line key={g} x1="0" y1={h * g} x2={w} y2={h * g} stroke="var(--border-primary)" strokeWidth="0.5" />
      ))}
      <polyline points={pts(askOutput)} fill="none" stroke="var(--brand-primary)" strokeWidth="2.5" />
      <polyline points={pts(askSales)} fill="none" stroke="var(--success)" strokeWidth="2.5" />
    </svg>
  )
}

function BarCompare() {
  const max = 2000
  return (
    <div className="flex h-40 items-end gap-md">
      {askBars.map((v, i) => (
        <div key={i} className="flex h-full flex-1 flex-col justify-end gap-sm">
          <div
            className="w-full rounded-corner-sm bg-brand-primary"
            style={{ height: `${(v / max) * 100}%` }}
          />
          <span className="text-center font-data text-video-title text-text-tertiary">{askMonths[i]}</span>
        </div>
      ))}
    </div>
  )
}

function AskAgent() {
  const toast = useToast()
  const [query, setQuery] = useState('查询 2026 年 8 月各产品线产量、销售额、毛利率和预算完成情况。')
  const [phase, setPhase] = useState<'input' | 'loading' | 'result'>('input')
  const chips = ['各产品线毛利率', '预算完成率排名', '同比增长', '库存周转']
  const stats: [string, string, string, 'success' | 'brand'][] = [
    ['总产量', '1,360 台', '+15.3%', 'success'],
    ['销售额', '¥ 1.92 亿', '+13.6%', 'success'],
    ['综合毛利率', '26.1%', '+1.4pp', 'success'],
    ['预算完成率', '96.4%', '达标', 'brand'],
  ]

  const run = () => {
    setPhase('loading')
    toast({ title: '正在联动业务系统…', desc: 'ERP · MES · 财务系统', tone: 'info' })
    setTimeout(() => {
      setPhase('result')
      toast({ title: '经营分析已生成', desc: '已联动 ERP / MES / 财务系统', tone: 'success' })
    }, 1400)
  }

  return (
    <div className="flex flex-col gap-xl">
      <AgentHeader
        icon={BarChart3}
        name="企业问数智能体"
        meta="服务部门：经营管理部 · 数据源：ERP·MES·财务 · 知识库：经营指标口径、财务科目 · 权限：管理人员"
        calls="214"
        users="96"
      />

      <div className="rounded-corner-lg border border-border-primary bg-surface-bg p-xl">
        <div className="flex flex-col gap-lg md:flex-row md:items-end">
          <div className="flex-1">
            <InputField label="自然语言问题" value={query} onChange={setQuery} prefix={<Search size={16} />} />
          </div>
          <Button variant="primary" iconStart={<Sparkles size={16} />} disabled={phase === 'loading'} onClick={run}>
            {phase === 'loading' ? '正在问数…' : '问数'}
          </Button>
        </div>
        <div className="mt-xl flex flex-wrap gap-md">
          {chips.map((c) => (
            <button
              key={c}
              onClick={() => setQuery(`查询 2026 年 8 月${c}情况。`)}
              className="rounded-corner-full bg-bg-faint px-lg py-sm text-label-sm text-text-secondary transition-colors hover:bg-bg-hover hover:text-text-primary"
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {phase !== 'result' ? (
        <div className="flex min-h-64 items-center justify-center rounded-corner-lg border border-border-primary bg-surface-bg p-2xl text-center text-label-sm text-text-tertiary">
          {phase === 'loading' ? (
            <span className="flex items-center gap-md text-warning">
              <Loader2 size={18} className="animate-spin" /> AI 正在联动 ERP / MES / 财务系统…
            </span>
          ) : (
            '输入自然语言问题，AI 将自动联动业务系统生成分析'
          )}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-xl xl:grid-cols-4">
            {stats.map(([label, value, delta, tone]) => (
              <div key={label} className="rounded-corner-lg border border-border-primary bg-surface-bg p-xl">
                <div className="text-label-sm text-text-secondary">{label}</div>
                <div className="mt-md font-data text-title text-text-primary">{value}</div>
                <div className="mt-md">
                  <Badge label={delta} variant={tone === 'brand' ? 'brand' : 'success'} />
                </div>
              </div>
            ))}
          </div>

          <div className="grid gap-xl xl:grid-cols-2">
            <Panel title="月度产量 / 销售额趋势" icon={LineChart}>
              <LineTrend />
              <div className="mt-lg flex items-center gap-xl text-video-title text-text-secondary">
                <span className="flex items-center gap-sm">
                  <span className="size-2 rounded-corner-full bg-brand-primary" /> 产量（台）
                </span>
                <span className="flex items-center gap-sm">
                  <span className="size-2 rounded-corner-full bg-success" /> 销售额（万元）
                </span>
              </div>
            </Panel>
            <Panel title="各产品线销售额对比" icon={BarChart3}>
              <BarCompare />
            </Panel>
          </div>

          <Panel
            title="产品线明细"
            icon={Database}
            action={<span className="text-video-title text-text-tertiary">数据来源：ERP · MES · 财务系统</span>}
          >
            <div className="overflow-x-auto">
              <div className="min-w-[560px]">
                <div className="grid grid-cols-[1.4fr_1fr_1.2fr_1fr_1.2fr] gap-lg border-b border-border-primary pb-md text-video-title text-text-tertiary">
                  <span>产品线</span>
                  <span>产量(台)</span>
                  <span>销售额</span>
                  <span>毛利率</span>
                  <span>预算完成率</span>
                </div>
                {askLines.map(([name, qty, sales, gross, budget]) => {
                  const pct = Math.min(parseInt(budget), 100)
                  return (
                    <div
                      key={name}
                      className="grid grid-cols-[1.4fr_1fr_1.2fr_1fr_1.2fr] items-center gap-lg border-t border-border-primary py-lg text-label-sm"
                    >
                      <span className="text-text-primary">{name}</span>
                      <span className="font-data text-text-secondary">{qty}</span>
                      <span className="font-data text-text-primary">{sales}</span>
                      <span className="font-data text-success">{gross}</span>
                      <span className="flex items-center gap-md">
                        <span className="h-1.5 flex-1 overflow-hidden rounded-corner-full bg-bg-subtle">
                          <span className="block h-full rounded-corner-full bg-brand-primary" style={{ width: `${pct}%` }} />
                        </span>
                        <span className="font-data text-text-secondary">{budget}</span>
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>
            <div className="mt-lg rounded-corner-md bg-bg-faint p-lg text-label-sm text-text-secondary">
              <span className="text-text-primary">数据解释：</span>8 月总产量 1,360 台，同比 +15.3%；销售额 ¥1.92 亿，同比 +13.6%；综合毛利率 26.1%，环比 +1.4pp；预算完成率 96.4%，已达标。调压设备毛利率最高（27.4%）且预算接近完成（99%）。
            </div>
          </Panel>
        </>
      )}
    </div>
  )
}

/* ── 客户经营智能体 ───────────────────────────────────────── */
function CustomerAgent() {
  const toast = useToast()
  const { nav } = useOutletContext<LayoutCtxType>()
  const onComm = () => nav('commAgent')
  const [name, setName] = useState('华东燃气集团有限公司')
  const [phase, setPhase] = useState<'input' | 'result'>('input')
  const [saveOpen, setSaveOpen] = useState(false)
  const [folder, setFolder] = useState('桌面/客户维护')
  const metrics: [string, string][] = [
    ['历史合同额', '¥ 2.86 亿'],
    ['累计毛利', '¥ 6,240 万'],
    ['合作年限', '9 年'],
    ['回款率', '98.2%'],
    ['近 12 月订单', '34 单'],
    ['售后工单', '2 起 · 已闭环'],
  ]
  const analysis = [
    '客户综合价值评定为 A 级，属核心战略客户',
    '回款稳定、复购率高，建议列入重点维护名单',
    '预测未来 3 个月存在新增采购机会（LNG 二期扩建）',
  ]

  return (
    <div className="flex flex-col gap-xl">
      <AgentHeader
        icon={Target}
        name="客户经营智能体"
        meta="服务部门：市场营销部 · 数据源：CRM·ERP · 知识库：客户档案、合同库 · 权限：销售/管理"
        calls="17"
        users="22"
      />

      <div className="rounded-corner-lg border border-border-primary bg-surface-bg p-xl">
        <div className="flex flex-col gap-lg md:flex-row md:items-end">
          <div className="flex-1">
            <InputField label="客户名称" value={name} onChange={setName} prefix={<Target size={16} />} />
          </div>
          <Button variant="primary" iconStart={<BarChart3 size={16} />} onClick={() => { setPhase('result'); toast({ title: '客户价值评估完成', desc: `${name} · 综合价值 A 级`, tone: 'success' }) }}>
            评估价值
          </Button>
        </div>
      </div>

      {phase === 'result' && (
        <>
          <div className="rounded-corner-lg border border-border-primary bg-surface-bg p-xl">
            <div className="flex flex-wrap items-center justify-between gap-lg">
              <div className="flex items-center gap-lg">
                <Avatar type="initial" initials="A" size="large" shape="square" />
                <div>
                  <div className="text-heading text-text-primary">{name}</div>
                  <div className="mt-xs text-label-sm text-text-secondary">客户综合价值评级 · 核心战略客户</div>
                </div>
              </div>
              <span className="flex items-center gap-md rounded-corner-full bg-brand-secondary px-lg py-sm text-label-sm text-success">
                <CheckCircle2 size={16} /> 建议重点维护
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-xl xl:grid-cols-3">
            {metrics.map(([label, value]) => (
              <div key={label} className="rounded-corner-lg border border-border-primary bg-surface-bg p-xl">
                <div className="text-label-sm text-text-secondary">{label}</div>
                <div className="mt-md font-data text-heading text-text-primary">{value}</div>
              </div>
            ))}
          </div>

          <Panel
            title="AI 综合分析"
            icon={Sparkles}
            action={<span className="text-video-title text-text-tertiary">数据来源：CRM · ERP</span>}
          >
            <ol className="flex flex-col gap-md">
              {analysis.map((a, i) => (
                <li key={a} className="flex items-center gap-lg rounded-corner-md bg-bg-faint p-lg">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-corner-full bg-brand-secondary font-data text-video-title text-brand-primary">
                    {i + 1}
                  </span>
                  <span className="text-label-sm text-text-primary">{a}</span>
                </li>
              ))}
            </ol>
            <div className="mt-lg flex flex-wrap items-center gap-md">
              <Button variant="primary" iconStart={<Target size={16} />} onClick={() => setSaveOpen(true)}>
                生成维护计划
              </Button>
              <Button variant="neutral" iconStart={<Mail size={16} />} onClick={onComm}>
                发起客户沟通
              </Button>
            </div>
          </Panel>
        </>
      )}

      {/* 模拟下载：弹出存储路径选择 */}
      <Modal
        isOpen={saveOpen}
        onClose={() => setSaveOpen(false)}
        title="保存客户维护计划"
        size="small"
        footer={
          <>
            <Button variant="neutral" onClick={() => setSaveOpen(false)}>
              取消
            </Button>
            <Button
              variant="primary"
              iconStart={<Download size={16} />}
              onClick={() => {
                setSaveOpen(false)
                toast({ title: '客户维护计划.pdf 已保存', desc: `存储位置：${folder}`, tone: 'success' })
              }}
            >
              保存
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-lg">
          <div className="flex items-center gap-md rounded-corner-md bg-bg-faint p-lg">
            <span className="flex size-9 items-center justify-center rounded-corner-md bg-bg-faint text-danger">
              <FileText size={18} />
            </span>
            <div>
              <div className="text-label-sm text-text-primary">客户维护计划.pdf</div>
              <div className="font-data text-video-title text-text-tertiary">1.2 MB · PDF</div>
            </div>
          </div>
          <div>
            <div className="text-video-title text-text-tertiary">选择存储位置</div>
            <div className="mt-md flex flex-col gap-sm">
              {['桌面/客户维护', '文档/客户资料', '下载'].map((f) => (
                <button
                  key={f}
                  onClick={() => setFolder(f)}
                  className={`flex items-center justify-between rounded-corner-md p-lg text-label-sm transition-colors ${
                    folder === f ? 'bg-brand-secondary text-brand-primary' : 'bg-bg-faint text-text-secondary hover:bg-bg-hover'
                  }`}
                >
                  <span className="flex items-center gap-md">
                    <FolderOpen size={16} /> {f}
                  </span>
                  {folder === f && <CheckCircle2 size={16} />}
                </button>
              ))}
            </div>
          </div>
        </div>
      </Modal>
    </div>
  )
}

/* ── 招投标智能体 ───────────────────────────────────────── */
function BidAgent() {
  const toast = useToast()
  const [phase, setPhase] = useState<'empty' | 'uploaded' | 'parsing' | 'result'>('empty')
  const stats: [string, string, 'brand' | 'danger'][] = [
    ['12', '资格要求', 'brand'],
    ['18', '评分标准', 'brand'],
    ['36', '技术参数', 'brand'],
    ['5', '废标风险', 'danger'],
  ]
  const aiSteps = ['解析招标文件结构', '提取资格/评分/技术条款', '商务标生成', '技术标生成', '合规检查', '生成响应风险提示']
  const gen: [string, string][] = [
    ['商务标生成', '已生成 · 12 个章节'],
    ['技术标生成', '已生成 · 36 项技术参数逐条响应'],
    ['合规检查', '12 项资格要求全部满足'],
  ]

  const parse = () => {
    setPhase('parsing')
    setTimeout(() => {
      setPhase('result')
      toast({ title: '招标文件解析完成', desc: '识别资格 12 / 评分 18 / 技术参数 36 · 废标风险 5', tone: 'success' })
    }, 1400)
  }

  return (
    <div className="flex flex-col gap-xl">
      <AgentHeader
        icon={FileText}
        name="招投标智能体"
        meta="服务部门：市场营销部 · 数据源：投标知识库 · 知识库：投标模板、资质证照、案例库 · 权限：商务/研发"
        calls="12"
        users="18"
      />

      <div className="grid gap-xl xl:grid-cols-[380px_1fr]">
        <div className="flex flex-col gap-xl">
          <Panel title="上传招标文件" icon={Upload}>
            {phase === 'empty' ? (
              <button
                onClick={() => {
                  setPhase('uploaded')
                  toast({ title: '已上传招标文件', desc: '某燃气设备采购项目招标文件.pdf · 4.1 MB', tone: 'success' })
                }}
                className="flex w-full flex-col items-center gap-md rounded-corner-lg border border-dashed border-border-primary bg-bg-faint py-2xl transition-colors hover:bg-bg-hover"
              >
                <span className="flex size-12 items-center justify-center rounded-corner-full bg-brand-secondary text-brand-primary">
                  <Upload size={22} />
                </span>
                <span className="text-label text-text-primary">上传招标文件</span>
                <span className="text-video-title text-text-tertiary">PDF / DOCX</span>
              </button>
            ) : (
              <div className="flex flex-col gap-lg">
                <div className="flex items-center gap-lg rounded-corner-md border border-border-primary bg-bg-faint p-lg">
                  <span className="flex size-10 items-center justify-center rounded-corner-md bg-bg-faint text-danger">
                    <FileText size={20} />
                  </span>
                  <div>
                    <div className="text-label-sm text-text-primary">某燃气设备采购项目招标文件.pdf</div>
                    <div className="font-data text-video-title text-text-tertiary">4.1 MB</div>
                  </div>
                </div>
                {phase === 'uploaded' && (
                  <Button variant="primary" iconStart={<Sparkles size={16} />} onClick={parse}>
                    解析条款
                  </Button>
                )}
                {phase === 'parsing' && (
                  <span className="flex items-center gap-md text-label-sm text-warning">
                    <Loader2 size={16} className="animate-spin" /> 正在解析招标文件…
                  </span>
                )}
              </div>
            )}
          </Panel>

          {phase === 'result' && (
            <Panel title="AI 处理状态" icon={Sparkles}>
              <div className="flex flex-col gap-md">
                {aiSteps.map((s) => (
                  <div key={s} className="flex items-center gap-md text-label-sm text-text-primary">
                    <CheckCircle2 size={16} className="text-success" /> {s}
                  </div>
                ))}
              </div>
            </Panel>
          )}
        </div>

        {phase === 'result' ? (
          <div className="flex flex-col gap-xl">
            <div className="grid grid-cols-2 gap-xl xl:grid-cols-4">
              {stats.map(([value, label, tone]) => (
                <div key={label} className="rounded-corner-lg border border-border-primary bg-surface-bg p-xl">
                  <div className={`font-data text-title ${tone === 'danger' ? 'text-danger' : 'text-brand-primary'}`}>{value}</div>
                  <div className="mt-xs text-label-sm text-text-secondary">{label}</div>
                </div>
              ))}
            </div>

            <Panel title="标书自动生成" icon={FileText}>
              <div className="flex flex-col">
                {gen.map(([title, meta], i) => (
                  <div
                    key={title}
                    className={`flex items-center justify-between gap-lg py-lg ${i > 0 ? 'border-t border-border-primary' : ''}`}
                  >
                    <div className="flex items-center gap-lg">
                      <span className="size-2 shrink-0 rounded-corner-full bg-success" />
                      <div>
                        <div className="text-label-sm text-text-primary">{title}</div>
                        <div className="text-video-title text-text-tertiary">{meta}</div>
                      </div>
                    </div>
                    <Button variant="neutral" size="small" onClick={() => toast({ title: `已打开「${title}」`, tone: 'info' })}>
                      查看
                    </Button>
                  </div>
                ))}
              </div>

              <div className="mt-lg rounded-corner-md border border-border-primary bg-bg-faint p-lg">
                <div className="flex items-center gap-md text-label-sm text-warning">
                  <AlertTriangle size={16} /> 发现 2 项技术响应风险，请人工确认
                </div>
                <ul className="mt-md flex flex-col gap-xs text-label-sm text-text-secondary">
                  <li>· 第 4.3 条「设计压力 ≥ 2.5MPa」我方标准型号为 1.6MPa，需选用加强型</li>
                  <li>· 第 6.2 条「交货期 ≤ 45 天」当前产能测算为 52 天，存在偏差</li>
                </ul>
              </div>

              <div className="mt-xl flex flex-wrap items-center gap-md">
                <Button variant="primary" iconStart={<ShieldCheck size={16} />} onClick={() => toast({ title: '已将风险转发至产研组', tone: 'success' })}>
                  确认并处理风险
                </Button>
                <Button variant="neutral" iconStart={<Download size={16} />} onClick={() => toast({ title: '投标文件已导出', desc: '某燃气设备采购项目投标文件.docx', tone: 'success' })}>
                  导出投标文件
                </Button>
              </div>
            </Panel>
          </div>
        ) : (
          <div className="flex min-h-64 items-center justify-center rounded-corner-lg border border-border-primary bg-surface-bg p-2xl text-center text-label-sm text-text-tertiary">
            上传招标文件后自动解析条款
          </div>
        )}
      </div>
    </div>
  )
}

/* ── 客户沟通智能体 ───────────────────────────────────────── */
const commReplyFormal = `Dear Mr. Chen,

Thank you for your inquiry regarding the DN200 gas regulating skid.

We are pleased to confirm the following:
• Design pressure: 2.5 MPa (working pressure 2.0 MPa)
• Material: S30408 (304) stainless steel, fully compliant with your specification
• Delivery date: within 42 working days after contract confirmation (Order No. SO-20260821-014, currently in production planning)

Please feel free to contact us should you require the technical datasheet or inspection plan.

Best regards,
Li Min — Overseas Sales, Huasheng Equipment Group`
const commReplyBrief = `Dear Mr. Chen,

Confirmed for the DN200 gas regulating skid:
• Design pressure 2.5 MPa (working 2.0 MPa)
• Material S30408 (304) stainless steel — compliant
• Delivery: 42 working days after contract (Order SO-20260821-014)

Datasheet available on request.

Best regards,
Li Min — Huasheng Equipment Group`

function CommAgent() {
  const toast = useToast()
  const [tone, setTone] = useState<'正式' | '简洁'>('正式')
  const [sendOpen, setSendOpen] = useState(false)
  const [email, setEmail] = useState('')
  const canSend = /\d/.test(email) && email.includes('@')

  return (
    <div className="flex flex-col gap-xl">
      <AgentHeader
        icon={Mail}
        name="客户沟通智能体"
        meta="服务部门：海外事业部 · 数据源：PLM·ERP · 知识库：历史客户邮件、产品参数 · 权限：销售人员"
        calls="41"
        users="24"
      />

      <div className="grid gap-xl xl:grid-cols-2">
        <Panel
          title="客户来信"
          subtitle="East China Gas Group · Michael Chen"
          icon={Mail}
          action={<Badge label="英文" variant="secondary" />}
        >
          <div className="whitespace-pre-line text-label-sm leading-relaxed text-text-secondary">
{`Dear supplier,

We are reviewing the DN200 gas regulating skid for our LNG project. Please confirm the delivery date and the design/working pressure of the equipment, and whether the material complies with 304 stainless steel.

Best regards,
Michael Chen — East China Gas Group`}
          </div>
          <div className="mt-lg border-t border-border-primary pt-lg text-video-title text-text-tertiary">
            收到时间：今天 14:12 · 关联订单 <span className="font-data">SO-20260821-014</span>
          </div>
        </Panel>

        <Panel
          title="AI 生成回复"
          subtitle={`语气：${tone}`}
          icon={Sparkles}
          action={
            <div className="flex items-center gap-sm">
              {(['正式', '简洁'] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setTone(t)}
                  className={`rounded-corner-md px-md py-sm text-label-sm transition-colors ${
                    tone === t ? 'bg-brand-secondary text-brand-primary' : 'text-text-tertiary hover:text-text-primary'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          }
        >
          <div className="whitespace-pre-line text-label-sm leading-relaxed text-text-primary">
            {tone === '正式' ? commReplyFormal : commReplyBrief}
          </div>
          <div className="mt-lg flex flex-wrap items-center gap-md border-t border-border-primary pt-lg">
            <span className="text-video-title text-text-tertiary">数据来源：</span>
            {['PLM 产品参数', 'ERP 订单进度', '历史客户邮件'].map((s) => (
              <Badge key={s} label={s} variant="secondary" />
            ))}
          </div>
          <div className="mt-lg flex flex-wrap items-center gap-md">
            <Button variant="neutral" iconStart={<GitCompareArrows size={16} />} onClick={() => toast({ title: '已重新生成回复', tone: 'info' })}>
              重新生成
            </Button>
            <Button
              variant="neutral"
              iconStart={<Pencil size={16} />}
              onClick={() => {
                const next = tone === '正式' ? '简洁' : '正式'
                setTone(next)
                toast({ title: `语气已调整为「${next}」`, tone: 'info' })
              }}
            >
              修改语气
            </Button>
            <Button variant="primary" iconStart={<Send size={16} />} onClick={() => setSendOpen(true)}>
              人工确认并发送
            </Button>
          </div>
        </Panel>
      </div>

      <Modal
        isOpen={sendOpen}
        onClose={() => setSendOpen(false)}
        title="请输入对方邮箱"
        size="small"
        footer={
          <>
            <Button variant="neutral" onClick={() => setSendOpen(false)}>
              取消
            </Button>
            <Button
              variant="primary"
              iconStart={<Send size={16} />}
              disabled={!canSend}
              onClick={() => {
                setSendOpen(false)
                toast({ title: '已发送至对方邮箱', desc: email, tone: 'success' })
                setEmail('')
              }}
            >
              发送
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-lg">
          <InputField label="对方邮箱" value={email} onChange={setEmail} placeholder="name@company.com" prefix={<Mail size={16} />} />
          <div className="text-video-title text-text-tertiary">识别到数字与 @ 后即可发送。</div>
        </div>
      </Modal>
    </div>
  )
}

/* ── 邮箱管理 ───────────────────────────────────────── */
type MailItem = {
  id: string
  subject: string
  party: string
  address: string
  time: string
  order: string
  lang: string
  body: string
}

const sentMails: MailItem[] = [
  {
    id: 'M-OUT-0821-014',
    subject: 'RE: DN200 gas regulating skid — delivery & specification',
    party: 'Michael Chen · East China Gas Group',
    address: 'michael.chen@ecgg.com',
    time: '今天 15:02',
    order: 'SO-20260821-014',
    lang: '英文',
    body: commReplyFormal,
  },
  {
    id: 'M-OUT-0818-009',
    subject: 'Quotation & lead time for LNG pressure vessel package',
    party: 'Sarah Lin · Pacific Energy Ltd.',
    address: 'sarah.lin@pacific-energy.com',
    time: '昨天 17:40',
    order: 'SO-20260818-009',
    lang: '英文',
    body: `Dear Ms. Lin,

Thank you for your interest in our LNG pressure vessel package.

• Design pressure: 3.0 MPa, material S30408 (304)
• Inspection: third-party witnessed, EN 10204 3.1 certificates provided
• Delivery: within 55 working days after contract confirmation

We look forward to supporting your project.

Best regards,
Li Min — Overseas Sales, Huasheng Equipment Group`,
  },
  {
    id: 'M-OUT-0815-006',
    subject: '关于 DN150 调压撬技术参数确认的回复',
    party: '赵工 · 华北天然气工程公司',
    address: 'zhao.gong@ncgas.cn',
    time: '08-15 11:20',
    order: 'SO-20260815-006',
    lang: '中文',
    body: `赵工，您好：

关于 DN150 调压撬的技术参数，现确认如下：
• 设计压力：2.5 MPa（工作压力 2.0 MPa）
• 材质：S30408（304）不锈钢，符合贵司规范
• 交货期：合同确认后 40 个工作日内

如需检验计划或技术数据表，请随时联系。

顺颂商祺
华盛装备制造集团 · 海外事业部 李敏`,
  },
]

const receivedMails: MailItem[] = [
  {
    id: 'M-IN-0821-014',
    subject: 'DN200 gas regulating skid — delivery & specification',
    party: 'Michael Chen · East China Gas Group',
    address: 'michael.chen@ecgg.com',
    time: '今天 14:12',
    order: 'SO-20260821-014',
    lang: '英文',
    body: `Dear supplier,

We are reviewing the DN200 gas regulating skid for our LNG project. Please confirm the delivery date and the design/working pressure of the equipment, and whether the material complies with 304 stainless steel.

Best regards,
Michael Chen — East China Gas Group`,
  },
  {
    id: 'M-IN-0818-009',
    subject: 'Inquiry: LNG pressure vessel package for offshore project',
    party: 'Sarah Lin · Pacific Energy Ltd.',
    address: 'sarah.lin@pacific-energy.com',
    time: '昨天 16:05',
    order: 'SO-20260818-009',
    lang: '英文',
    body: `Hello,

We are planning an offshore LNG project and would like a quotation for a pressure vessel package. Could you share the design pressure options, material certificates and the expected lead time?

Thank you,
Sarah Lin — Pacific Energy Ltd.`,
  },
  {
    id: 'M-IN-0815-006',
    subject: '咨询 DN150 调压撬技术参数与交期',
    party: '赵工 · 华北天然气工程公司',
    address: 'zhao.gong@ncgas.cn',
    time: '08-15 09:48',
    order: 'SO-20260815-006',
    lang: '中文',
    body: `您好：

我司拟采购一批 DN150 调压撬，请确认设计压力、材质是否为 304 不锈钢，以及合同确认后的交货周期。

谢谢
华北天然气工程公司 赵工`,
  },
]

function Mailbox() {
  const toast = useToast()
  const [box, setBox] = useState<'sent' | 'received'>('sent')
  const list = box === 'sent' ? sentMails : receivedMails
  const [activeId, setActiveId] = useState(list[0].id)
  const active = list.find((m) => m.id === activeId) ?? list[0]

  const switchBox = (b: 'sent' | 'received') => {
    setBox(b)
    setActiveId((b === 'sent' ? sentMails : receivedMails)[0].id)
  }

  return (
    <div className="flex flex-col gap-xl">
      <Tabs
        tabs={[
          { id: 'sent', label: `已发送 · ${sentMails.length}`, icon: Send },
          { id: 'received', label: `已接收 · ${receivedMails.length}`, icon: Mail },
        ]}
        active={box}
        onChange={(id) => switchBox(id as 'sent' | 'received')}
      />

      <div className="grid gap-xl lg:grid-cols-[minmax(0,22rem)_1fr]">
        <Panel
          title={box === 'sent' ? '已发送邮件' : '已接收邮件'}
          subtitle={box === 'sent' ? '客户沟通智能体发送给客户的邮件' : '客户沟通智能体收到的客户来信'}
          icon={box === 'sent' ? Send : Mail}
        >
          <div className="flex flex-col gap-md">
            {list.map((m) => {
              const on = m.id === active.id
              return (
                <button
                  key={m.id}
                  onClick={() => setActiveId(m.id)}
                  className={`rounded-corner-md border p-lg text-left transition-colors ${
                    on
                      ? 'border-brand-primary bg-brand-secondary'
                      : 'border-border-primary bg-bg-faint hover:bg-bg-hover'
                  }`}
                >
                  <div className="flex items-center justify-between gap-md">
                    <span className={`truncate text-label-sm ${on ? 'text-brand-primary' : 'text-text-primary'}`}>
                      {m.party}
                    </span>
                    <span className="shrink-0 font-data text-video-title text-text-tertiary">{m.time}</span>
                  </div>
                  <div className="mt-xs truncate text-video-title text-text-secondary">{m.subject}</div>
                </button>
              )
            })}
          </div>
        </Panel>

        <Panel
          title={active.subject}
          subtitle={`${box === 'sent' ? '发送给' : '来自'}：${active.party}`}
          icon={box === 'sent' ? Send : Mail}
          action={<Badge label={active.lang} variant="secondary" />}
        >
          <div className="flex flex-wrap items-center gap-lg border-b border-border-primary pb-lg text-video-title text-text-tertiary">
            <span className="flex items-center gap-sm">
              <Mail size={14} /> <span className="font-data">{active.address}</span>
            </span>
            <span>关联订单 <span className="font-data text-text-secondary">{active.order}</span></span>
            <span className="font-data">{active.time}</span>
          </div>
          <div className="mt-lg whitespace-pre-line text-label-sm leading-relaxed text-text-primary">{active.body}</div>
          <div className="mt-xl flex flex-wrap items-center gap-md border-t border-border-primary pt-xl">
            <span className="text-video-title text-text-tertiary">来源：客户沟通智能体</span>
            <div className="ml-auto flex flex-wrap gap-md">
              {box === 'received' ? (
                <Button variant="primary" iconStart={<Sparkles size={16} />} onClick={() => toast({ title: 'AI 已生成回复草稿，请前往客户沟通智能体确认', tone: 'info' })}>
                  AI 回复
                </Button>
              ) : (
                <Button variant="neutral" iconStart={<Send size={16} />} onClick={() => toast({ title: '已重新发送邮件', desc: active.address, tone: 'success' })}>
                  重新发送
                </Button>
              )}
            </div>
          </div>
        </Panel>
      </div>
    </div>
  )
}

/* ── 质量追溯智能体 ───────────────────────────────────────── */
type TraceStep = { title: string; meta: string; code: string; err?: boolean }
const traceChain: TraceStep[] = [
  { title: '原材料批次', meta: '304 板材 · 宝钢 · 复验合格', code: 'LOT-30408-2606-11' },
  { title: '入库', meta: 'WMS 入库 · 质检放行', code: 'IN-20260610-088' },
  { title: '生产工序', meta: '下料→成型→焊接→热处理', code: 'WO20260712006' },
  { title: '检验报告', meta: 'RT 100% · 合格', code: 'QC-20260805-231' },
  { title: '成品', meta: '调压设备 DN200 · 入库', code: 'SN202608210038' },
  { title: '出库', meta: '发往华东 LNG 项目', code: 'OUT-20260819-044' },
]
const NORMAL_SN = 'SN202608210038'
const ABNORMAL_SN = 'SN202608199999'

function QualityAgent() {
  const toast = useToast()
  const { nav } = useOutletContext<LayoutCtxType>()
  const onTasks = () => nav('tasks')
  const [sn, setSn] = useState(NORMAL_SN)
  const [phase, setPhase] = useState<'input' | 'loading' | 'result'>('input')
  const [abnormal, setAbnormal] = useState(false)
  const [notifyOpen, setNotifyOpen] = useState(false)

  const trace = () => {
    const isBad = sn.trim() === ABNORMAL_SN
    setPhase('loading')
    setTimeout(() => {
      setAbnormal(isBad)
      setPhase('result')
      toast(
        isBad
          ? { title: '检测到质量异常', desc: '异常批次已自动冻结', tone: 'warning' }
          : { title: '追溯完成 · 全链合格', desc: sn, tone: 'success' },
      )
    }, 1200)
  }

  const chain: TraceStep[] = abnormal
    ? traceChain.map((s, i) => (i === 0 ? { ...s, meta: '304 板材 · 复验硬度超标 · 不合格', err: true } : s))
    : traceChain

  return (
    <div className="flex flex-col gap-xl">
      <AgentHeader
        icon={Network}
        name="质量追溯智能体"
        meta="服务部门：质量管理部 · 数据源：MES·WMS · 知识库：质量标准、检验规范 · 权限：质量人员"
        calls="53"
        users="27"
      />

      <div className="rounded-corner-lg border border-border-primary bg-surface-bg p-xl">
        <div className="flex flex-col gap-lg md:flex-row md:items-end">
          <div className="flex-1">
            <InputField label="产品序列号" value={sn} onChange={setSn} prefix={<Search size={16} />} />
          </div>
          <Button variant="primary" iconStart={<Search size={16} />} disabled={phase === 'loading'} onClick={trace}>
            {phase === 'loading' ? '正在追溯…' : '追溯'}
          </Button>
        </div>
        <div className="mt-lg flex flex-wrap gap-xl text-label-sm">
          <button onClick={() => setSn(NORMAL_SN)} className="text-text-secondary hover:text-text-primary">
            正常样例 <span className="font-data text-text-primary">{NORMAL_SN}</span>
          </button>
          <button onClick={() => setSn(ABNORMAL_SN)} className="text-danger hover:opacity-80">
            异常样例 <span className="font-data">{ABNORMAL_SN}</span>
          </button>
        </div>
      </div>

      {phase === 'loading' && (
        <div className="flex min-h-40 items-center justify-center rounded-corner-lg border border-border-primary bg-surface-bg p-2xl text-warning">
          <span className="flex items-center gap-md">
            <Loader2 size={18} className="animate-spin" /> 正在贯通原料批次、工序、检验与出库记录…
          </span>
        </div>
      )}

      {phase === 'result' && (
        <Panel
          title="质量追溯链"
          subtitle={`产品序列号 ${sn}`}
          icon={Network}
          action={
            abnormal ? (
              <Badge label="发现异常" variant="danger" />
            ) : (
              <span className="flex items-center gap-md rounded-corner-full bg-brand-secondary px-lg py-sm text-label-sm text-success">
                <CheckCircle2 size={16} /> 全链合格
              </span>
            )
          }
        >
          <ol className="flex flex-col gap-md">
            {chain.map((s) => (
              <li
                key={s.title}
                className={`flex items-center justify-between gap-lg rounded-corner-md border p-lg ${
                  s.err ? 'border-danger bg-bg-faint' : 'border-border-primary bg-bg-faint'
                }`}
              >
                <div className="flex items-center gap-lg">
                  <span className={`flex size-7 shrink-0 items-center justify-center rounded-corner-full ${s.err ? 'bg-danger text-on-brand' : 'bg-success text-on-brand'}`}>
                    {s.err ? <X size={15} /> : <CheckCircle2 size={15} />}
                  </span>
                  <div>
                    <div className="text-label text-text-primary">{s.title}</div>
                    <div className={`text-video-title ${s.err ? 'text-danger' : 'text-text-tertiary'}`}>{s.meta}</div>
                  </div>
                </div>
                <span className="font-data text-label-sm text-brand-primary">{s.code}</span>
              </li>
            ))}
          </ol>

          {abnormal && (
            <div className="mt-xl rounded-corner-md border border-danger bg-bg-faint p-lg">
              <div className="flex items-center gap-md text-label text-danger">
                <AlertTriangle size={18} /> 检测到质量异常，系统已自动冻结
              </div>
              <ul className="mt-md flex flex-col gap-xs text-label-sm text-text-secondary">
                <li>· 异常批次 <span className="font-data text-text-primary">LOT-0819-07</span> 已在 WMS 自动冻结</li>
                <li>· 已禁止该批次生产领用 / 发货</li>
                <li>· 已关联 3 个在制品、1 个成品待复检</li>
              </ul>
              <div className="mt-lg flex flex-wrap items-center gap-md border-t border-border-primary pt-lg">
                <Button variant="primary" iconStart={<AlertTriangle size={16} />} onClick={() => setNotifyOpen(true)}>
                  通知质量处置
                </Button>
                <Button variant="neutral" iconStart={<ListChecks size={16} />} onClick={onTasks}>
                  查看关联任务
                </Button>
              </div>
            </div>
          )}
        </Panel>
      )}

      <Modal
        isOpen={notifyOpen}
        onClose={() => setNotifyOpen(false)}
        title="通知质量处置"
        size="small"
        footer={
          <>
            <Button variant="neutral" onClick={() => setNotifyOpen(false)}>
              取消
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                setNotifyOpen(false)
                toast({ title: '已通知质检组', desc: '异常批次 LOT-0819-07 处置流程已发起', tone: 'success' })
              }}
            >
              确认通知
            </Button>
          </>
        }
      >
        <div className="text-label-sm text-text-secondary">
          是否将异常批次 <span className="font-data text-text-primary">LOT-0819-07</span> 通知到质检组进行处置？通知后将发起质量处置流程并留痕。
        </div>
      </Modal>
    </div>
  )
}

type KnowledgeLib = {
  name: string
  count: string
  dept: '研发中心' | '全集团' | '市场营销部'
  svc: string
  points: string[]
}

const knowledgeLibs: KnowledgeLib[] = [
  {
    name: '图纸知识库',
    count: '126,832',
    dept: '研发中心',
    svc: '图纸设计 · 设计数据 · 工程变更',
    points: [
      'DN200 燃气调压撬标准装配图 DWG-2024-GE-0342',
      'S30408 不锈钢法兰选型规则与许用应力表',
      '换热器管板厚度校核计算模板（GB/T 151）',
      '调压撬管路布置典型方案与间距要求',
      '压力容器焊缝坡口型式与探伤等级对照',
      '历史 CAD 图纸版本命名与归档规范',
      'DN150 / DN200 / DN300 通用件复用清单',
      '低温 LNG 工况材料选用注意事项',
      '支撑与吊装节点标准图集',
      '设备铭牌与标识布置规范',
    ],
  },
  {
    name: '技术协议知识库',
    count: '8,412',
    dept: '研发中心',
    svc: '设计数据 · 招投标',
    points: [
      '华东 LNG 项目技术协议 v3（设计压力 2.5MPa）',
      '技术协议参数与 PLM 一致性校验清单',
      '客户特殊条款：第三方见证检验要求',
      'EN 10204 3.1 材质证书条款模板',
      '交货期与产能测算对照条款',
      '设计温度 / 工作压力偏差许可范围',
      '技术响应偏离表编制规范',
      '协议评审流程与会签节点',
    ],
  },
  {
    name: '设计规范知识库',
    count: '3,120',
    dept: '研发中心',
    svc: '图纸设计 · 设计数据',
    points: [
      'GB 150 钢制压力容器壁厚计算规则',
      'GB/T 151 管壳式换热器设计规范',
      'TSG 21 固定式压力容器安全技术监察规程',
      '法兰等级与密封面型式选用',
      '许用应力随温度取值表',
      '焊接接头系数取值规则',
      '腐蚀裕量与最小成形厚度要求',
      '开孔补强计算方法',
    ],
  },
  {
    name: '历史项目知识库',
    count: '12,904',
    dept: '全集团',
    svc: '图纸设计 · 客户经营',
    points: [
      '华东 LNG 一期调压撬交付方案回顾',
      '西北管网项目变更与索赔记录',
      '同类项目毛利与工期复盘',
      '典型客户投诉与处置案例',
      '历史报价与中标价对比',
      '关键供应商履约评价档案',
      '重大质量事件根因分析',
      '优秀设计方案评优归档',
    ],
  },
  {
    name: '投标知识库',
    count: '5,673',
    dept: '市场营销部',
    svc: '招投标',
    points: [
      '资格审查常见废标条款',
      '技术评分项与得分要点',
      '商务标编制模板与报价策略',
      '历史招标文件条款库',
      '技术参数响应偏离处理',
      '投标保证金与保函要求',
    ],
  },
  {
    name: '客户知识库',
    count: '21,058',
    dept: '市场营销部',
    svc: '客户沟通 · 客户经营',
    points: [
      'East China Gas Group 客户档案与联系人',
      '客户历史订单与回款记录',
      '重点客户维护计划模板',
      '客户来信与回复邮件归档',
      '客户价值分级与商机预测',
      '合同关键条款与毛利分析',
    ],
  },
]

/* Keyword → recommended agent for the 知识解析 Q&A. */
const parseIntents: { keys: string[]; name: string; route: View; answer: string }[] = [
  { keys: ['图纸', '装配', 'cad', '复用'], name: '图纸设计智能体', route: 'design', answer: '已在「图纸知识库」检索到 3 份相似历史图纸，可直接复用其管路布置与法兰选型。' },
  { keys: ['压力', '换热', '计算', '校核', '参数', '协议'], name: '设计数据智能体', route: 'dataAgent', answer: '根据「技术协议 / 设计规范知识库」，该参数需与 GB 150 校核并回写 PLM 后方可放行。' },
  { keys: ['变更', 'bom', '库存', '采购', '影响'], name: '工程变更智能体', route: 'changeAgent', answer: '该变更将影响下游 BOM 与在制品，建议由工程变更智能体做影响分析。' },
  { keys: ['库存', '毛利', '经营', '财务', '同比'], name: '企业问数智能体', route: 'askAgent', answer: '这属于经营数据查询，可联动 ERP/MES/财务系统生成分析。' },
  { keys: ['客户', '价值', '回款', '商机'], name: '客户经营智能体', route: 'customerAgent', answer: '结合合同与回款数据，可评估客户价值并预测机会。' },
  { keys: ['投标', '招标', '评分', '废标', '资格'], name: '招投标智能体', route: 'bidAgent', answer: '可识别资格与评分要点，并提示废标风险。' },
  { keys: ['邮件', '回复', '沟通', '来信'], name: '客户沟通智能体', route: 'commAgent', answer: '可基于 PLM 参数与订单进度自动生成专业客户回复。' },
  { keys: ['质量', '批次', '追溯', '冻结', '检验'], name: '质量追溯智能体', route: 'qualityAgent', answer: '可贯通批次 / 工序 / 检验记录进行质量追溯。' },
]

function Knowledge() {
  const toast = useToast()
  const { nav: onNav } = useOutletContext<LayoutCtxType>()
  const [uploadOpen, setUploadOpen] = useState(false)
  const [parseOpen, setParseOpen] = useState(false)
  const [viewLib, setViewLib] = useState<KnowledgeLib | null>(null)
  const [uploadTarget, setUploadTarget] = useState<string | null>(null)
  const [uploadFile, setUploadFile] = useState<string | null>(null)
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState<(typeof parseIntents)[number] | null>(null)

  // Current user is a 研发工程师 → only 研发中心 / 全集团 libraries are editable.
  const canManage = (dept: KnowledgeLib['dept']) => dept === '研发中心' || dept === '全集团'

  const stats: [string, string][] = [
    ['知识库总数', '7'],
    ['文档总量', '187,245'],
    ['今日新增', '128'],
    ['服务智能体', '8'],
  ]

  const sampleDocs = [
    'DN200调压撬设计说明书.pdf',
    'GB150-2024压力容器校核报告.docx',
    '华东LNG项目技术协议v3.pdf',
    '换热器管板强度计算书.docx',
    'S30408材质检验报告.pdf',
    '工程变更影响分析.docx',
  ]
  const pickDoc = () => setUploadFile(sampleDocs[Math.floor(Math.random() * sampleDocs.length)])

  const [parseLoading, setParseLoading] = useState(false)

  const ask = () => {
    const q = question.trim()
    if (!q) {
      toast({ title: '请先输入问题', desc: '在搜索框中输入您的问题后再点击解析', tone: 'warning' })
      return
    }
    setAnswer(null)
    setParseLoading(true)
    setTimeout(() => {
      const hit = parseIntents.find((it) => it.keys.some((k) => q.toLowerCase().includes(k))) ?? parseIntents[0]
      setAnswer(hit)
      setParseLoading(false)
    }, 900)
  }

  return (
    <div className="flex flex-col gap-xl">
      <div className="flex flex-wrap justify-end gap-md">
        <Button variant="neutral" iconStart={<RefreshCw size={16} />} onClick={() => toast({ title: '已更新知识库', tone: 'success' })}>
          知识更新
        </Button>
        <Button variant="neutral" iconStart={<Upload size={16} />} onClick={() => { setUploadTarget(null); setUploadFile(null); setUploadOpen(true) }}>
          知识上传
        </Button>
        <Button variant="primary" iconStart={<Sparkles size={16} />} onClick={() => { setQuestion(''); setAnswer(null); setParseOpen(true) }}>
          知识解析
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-xl xl:grid-cols-4">
        {stats.map(([label, value]) => (
          <div key={label} className="rounded-corner-lg border border-border-primary bg-surface-bg p-xl">
            <div className="text-label-sm text-text-secondary">{label}</div>
            <div className="mt-md font-data text-title text-text-primary">{value}</div>
          </div>
        ))}
      </div>

      <div className="grid gap-xl md:grid-cols-2 xl:grid-cols-3">
        {knowledgeLibs.map((lib) => {
          const manage = canManage(lib.dept)
          return (
            <div key={lib.name} className="rounded-corner-lg border border-border-primary bg-surface-bg p-xl">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-lg">
                  <div className="flex size-9 items-center justify-center rounded-corner-md bg-brand-secondary text-brand-primary">
                    <Database size={18} />
                  </div>
                  <div>
                    <div className="text-label text-text-primary">{lib.name}</div>
                    <div className="text-video-title text-text-tertiary">{lib.dept}</div>
                  </div>
                </div>
                <Status label="正常" />
              </div>
              <div className="mt-lg">
                <span className="font-data text-title text-text-primary">{lib.count}</span>
                <span className="ml-sm text-label-sm text-text-secondary">份文档</span>
              </div>
              <div className="mt-lg flex flex-col gap-sm text-label-sm">
                <div className="flex justify-between">
                  <span className="text-text-tertiary">最近更新</span>
                  <span className="text-text-primary">今天 15:30</span>
                </div>
                <div className="flex justify-between gap-lg">
                  <span className="shrink-0 text-text-tertiary">服务智能体</span>
                  <span className="truncate text-text-primary">{lib.svc}</span>
                </div>
              </div>
              <div className="mt-lg flex items-center gap-md">
                <Button variant="neutral" size="small" className="flex-1" iconStart={<BookOpen size={16} />} onClick={() => setViewLib(lib)}>
                  查看知识库
                </Button>
                <Tooltip content={manage ? '权限设置' : '仅市场营销部可管理'} position="top">
                  {manage ? (
                    <IconButton
                      aria-label="权限设置"
                      variant="subtle"
                      size="small"
                      icon={<ShieldCheck size={16} />}
                      onClick={() => toast({ title: `已进入「${lib.name}」权限设置`, tone: 'info' })}
                    />
                  ) : (
                    <span className="flex size-8 cursor-not-allowed items-center justify-center rounded-corner-md text-text-tertiary opacity-40">
                      <ShieldCheck size={16} />
                    </span>
                  )}
                </Tooltip>
              </div>
            </div>
          )
        })}
      </div>

      {/* 知识上传 */}
      <Modal
        isOpen={uploadOpen}
        onClose={() => setUploadOpen(false)}
        title="知识上传"
        size="medium"
        footer={
          <>
            <Button variant="neutral" onClick={() => setUploadOpen(false)}>
              取消
            </Button>
            <Button
              variant="primary"
              iconStart={<Upload size={16} />}
              disabled={!uploadTarget || !uploadFile}
              onClick={() => {
                setUploadOpen(false)
                toast({ title: `已存入${uploadTarget}`, desc: `${uploadFile} 已加入解析队列`, tone: 'success' })
              }}
            >
              确认上传
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-lg">
          {uploadFile ? (
            <div className="flex items-center gap-md rounded-corner-md border border-border-primary bg-bg-faint p-lg">
              <FileText size={18} className="text-brand-primary" />
              <span className="flex-1 truncate font-data text-label-sm text-text-primary">{uploadFile}</span>
              <Badge label="已选择" variant="secondary" />
              <button
                onClick={() => setUploadFile(null)}
                aria-label="移除文件"
                className="flex items-center text-text-tertiary transition-colors hover:text-text-primary"
              >
                <X size={16} />
              </button>
            </div>
          ) : (
            <button
              onClick={pickDoc}
              className="flex w-full items-center gap-md rounded-corner-md border border-dashed border-border-primary bg-bg-faint p-lg text-left text-label-sm text-text-secondary transition-colors hover:border-brand-primary hover:bg-bg-hover"
            >
              <span className="flex size-8 shrink-0 items-center justify-center rounded-corner-full bg-brand-secondary text-brand-primary">
                <Plus size={18} />
              </span>
              <span>点击加号选择 <span className="font-data text-text-primary">.pdf / .docx</span> 文件，选择目标知识库后上传</span>
            </button>
          )}
          <div className="text-label-sm text-text-secondary">上传到哪一个知识库？</div>
          <div className="grid gap-md sm:grid-cols-2">
            {knowledgeLibs.map((lib) => {
              const on = uploadTarget === lib.name
              return (
                <button
                  key={lib.name}
                  onClick={() => setUploadTarget(lib.name)}
                  className={`flex items-center gap-md rounded-corner-md border p-lg text-left transition-colors ${
                    on ? 'border-brand-primary bg-brand-secondary' : 'border-border-primary bg-bg-faint hover:bg-bg-hover'
                  }`}
                >
                  <Database size={16} className={on ? 'text-brand-primary' : 'text-text-tertiary'} />
                  <div className="min-w-0">
                    <div className={`truncate text-label-sm ${on ? 'text-brand-primary' : 'text-text-primary'}`}>{lib.name}</div>
                    <div className="text-video-title text-text-tertiary">{lib.dept}</div>
                  </div>
                  {on && <CheckCircle2 size={16} className="ml-auto text-brand-primary" />}
                </button>
              )
            })}
          </div>
        </div>
      </Modal>

      {/* 知识解析 · AI 问答 */}
      <Modal isOpen={parseOpen} onClose={() => setParseOpen(false)} title="知识解析 · AI 问答" size="medium">
        <div className="flex flex-col gap-lg">
          <div className="flex flex-col gap-md sm:flex-row sm:items-end">
            <div className="flex-1">
              <InputField
                label="向知识库提问"
                value={question}
                onChange={setQuestion}
                placeholder="例如：DN200 调压撬的设计压力是多少？"
                prefix={<Search size={16} />}
                onKeyDown={(e: React.KeyboardEvent) => { if (e.key === 'Enter') ask() }}
              />
            </div>
            <Button variant="primary" iconStart={parseLoading ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />} onClick={ask}>
              {parseLoading ? '解析中…' : '解析'}
            </Button>
          </div>

          {answer ? (
            <div className="flex flex-col gap-lg rounded-corner-md border border-border-primary bg-bg-faint p-lg">
              <div className="flex items-start gap-md">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-corner-full bg-brand-secondary text-brand-primary">
                  <Bot size={16} />
                </span>
                <div className="text-label-sm leading-relaxed text-text-primary">{answer.answer}</div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-md border-t border-border-primary pt-lg">
                <span className="text-video-title text-text-tertiary">
                  推荐智能体：<span className="text-text-secondary">{answer.name}</span>
                </span>
                <Button
                  variant="primary"
                  size="small"
                  iconEnd={<ArrowRight size={16} />}
                  onClick={() => {
                    setParseOpen(false)
                    onNav(answer.route)
                    toast({ title: `已进入${answer.name}`, tone: 'info' })
                  }}
                >
                  进入{answer.name}
                </Button>
              </div>
            </div>
          ) : parseLoading ? (
            <div className="flex items-center gap-md rounded-corner-md border border-border-primary bg-bg-faint p-lg text-label-sm text-text-secondary">
              <Loader2 size={16} className="animate-spin text-brand-primary" />
              AI 正在检索企业知识库，请稍候…
            </div>
          ) : (
            <div className="rounded-corner-md border border-dashed border-border-primary bg-bg-faint p-lg text-label-sm text-text-tertiary">
              输入问题后，AI 将基于企业知识库给出解答，并推荐进入对应的智能体。
            </div>
          )}
        </div>
      </Modal>

      {/* 查看知识库 · 知识点列表 */}
      <Modal isOpen={!!viewLib} onClose={() => setViewLib(null)} title={viewLib ? `${viewLib.name} · 知识点` : ''} size="large">
        {viewLib && (
          <div className="flex flex-col gap-lg">
            <div className="flex flex-wrap items-center gap-lg text-video-title text-text-tertiary">
              <span>归属：<span className="text-text-secondary">{viewLib.dept}</span></span>
              <span>文档量：<span className="font-data text-text-secondary">{viewLib.count}</span></span>
              <span>服务智能体：<span className="text-text-secondary">{viewLib.svc}</span></span>
            </div>
            <div className="flex flex-col gap-md">
              {viewLib.points.map((p, i) => (
                <div key={p} className="flex items-center gap-md rounded-corner-md border border-border-primary bg-bg-faint p-lg">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-corner-full bg-brand-secondary font-data text-video-title text-brand-primary">
                    {i + 1}
                  </span>
                  <span className="flex-1 text-label-sm text-text-primary">{p}</span>
                  <FileText size={15} className="shrink-0 text-text-tertiary" />
                </div>
              ))}
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}

type DataSource = {
  name: string
  desc: string
  tone: 'success' | 'warning'
  columns: string[]
  row: () => string[]
}

const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)]
const randInt = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min
const money = (min: number, max: number) => `¥${(randInt(min, max) * 1000).toLocaleString()}`

const dataSources: DataSource[] = [
  {
    name: 'ERP 企业资源计划',
    desc: '订单 · 财务 · 采购',
    tone: 'success',
    columns: ['单据号', '类型', '金额', '状态'],
    row: () => [
      `${pick(['SO', 'PO'])}-2026${String(randInt(1, 12)).padStart(2, '0')}${String(randInt(10, 28))}-${randInt(100, 999)}`,
      pick(['销售订单', '采购订单', '生产订单']),
      money(80, 1200),
      pick(['已确认', '执行中', '待审批', '已完成']),
    ],
  },
  {
    name: 'PLM 产品生命周期',
    desc: '图纸 · 参数 · BOM',
    tone: 'success',
    columns: ['物料号', '名称', '版本', 'BOM 层级'],
    row: () => [
      `MAT-${randInt(10000, 99999)}`,
      pick(['DN200 调压撬', '换热器管束', '法兰组件', '安全阀', '调压器本体']),
      `V${randInt(1, 5)}.${randInt(0, 9)}`,
      `第 ${randInt(1, 4)} 层`,
    ],
  },
  {
    name: 'MES 制造执行系统',
    desc: '工序 · 在制品 · 质量',
    tone: 'success',
    columns: ['工单号', '工序', '在制数量', '状态'],
    row: () => [
      `WO-2026${String(randInt(10, 28))}-${randInt(100, 999)}`,
      pick(['下料', '焊接', '组装', '探伤', '打压试验']),
      `${randInt(1, 60)} 件`,
      pick(['进行中', '待检', '合格', '返工']),
    ],
  },
  {
    name: 'WMS 仓储管理系统',
    desc: '库存 · 批次 · 出入库',
    tone: 'success',
    columns: ['批次号', '物料', '库存量', '库位'],
    row: () => [
      `LOT-${String(randInt(1, 12)).padStart(2, '0')}${randInt(10, 28)}-${String(randInt(1, 20)).padStart(2, '0')}`,
      pick(['S30408 板材', '碳钢管', '法兰毛坯', '密封件', '标准件']),
      `${randInt(5, 800)} ${pick(['件', 'kg', 'm'])}`,
      `${pick(['A', 'B', 'C', 'D'])}-${randInt(1, 12)}-${randInt(1, 6)}`,
    ],
  },
  {
    name: 'CRM 客户关系管理',
    desc: '客户 · 合同 · 回款',
    tone: 'warning',
    columns: ['客户编号', '客户名称', '合同额', '回款率'],
    row: () => [
      `CUST-${randInt(1000, 9999)}`,
      pick(['East China Gas', '华北天然气', 'Pacific Energy', '西北管网', '华东燃气集团']),
      money(200, 3000),
      `${randInt(35, 100)}%`,
    ],
  },
  {
    name: '财务系统',
    desc: '毛利 · 预算 · 成本',
    tone: 'success',
    columns: ['科目', '期间', '金额', '预算完成率'],
    row: () => [
      pick(['主营业务收入', '主营业务成本', '销售费用', '管理费用', '研发投入']),
      `2026-${String(randInt(1, 9)).padStart(2, '0')}`,
      money(50, 2000),
      `${randInt(40, 98)}%`,
    ],
  },
]

function DataCenter() {
  const [active, setActive] = useState<DataSource | null>(null)
  const [rows, setRows] = useState<string[][]>([])

  const open = (src: DataSource) => {
    setActive(src)
    setRows(Array.from({ length: randInt(8, 12) }, () => src.row()))
  }

  return (
    <>
      <div className="grid gap-xl md:grid-cols-2 xl:grid-cols-3">
        {dataSources.map((src) => (
          <div key={src.name} className="flex flex-col rounded-corner-lg border border-border-primary bg-surface-bg p-xl">
            <div className="flex items-center justify-between">
              <Network size={20} className="text-brand-primary" />
              <Status label={src.tone === 'success' ? '实时同步' : '同步延迟'} tone={src.tone} />
            </div>
            <div className="mt-lg text-label text-text-primary">{src.name}</div>
            <div className="mt-xs text-label-sm text-text-secondary">{src.desc}</div>
            <div className="mt-md text-video-title text-text-tertiary">最近同步 今天 14:15</div>
            <div className="mt-lg border-t border-border-primary pt-lg">
              <Button variant="neutral" size="small" className="w-full" iconEnd={<ArrowRight size={16} />} onClick={() => open(src)}>
                进入
              </Button>
            </div>
          </div>
        ))}
      </div>

      <Modal isOpen={!!active} onClose={() => setActive(null)} title={active ? `${active.name} · 数据明细` : ''} size="large">
        {active && (
          <div className="flex flex-col gap-lg">
            <div className="flex flex-wrap items-center justify-between gap-md">
              <div className="flex items-center gap-md text-video-title text-text-tertiary">
                <Status label={active.tone === 'success' ? '实时同步' : '同步延迟'} tone={active.tone} />
                <span>共 <span className="font-data text-text-secondary">{rows.length}</span> 条记录 · 最近同步 今天 14:15</span>
              </div>
              <Button variant="neutral" size="small" iconStart={<RefreshCw size={16} />} onClick={() => open(active)}>
                刷新数据
              </Button>
            </div>
            <div className="overflow-hidden rounded-corner-md border border-border-primary">
              <div className="grid gap-md bg-bg-faint px-lg py-md text-video-title text-text-tertiary" style={{ gridTemplateColumns: `repeat(${active.columns.length}, minmax(0, 1fr))` }}>
                {active.columns.map((c) => (
                  <span key={c}>{c}</span>
                ))}
              </div>
              {rows.map((r, i) => (
                <div
                  key={i}
                  className="grid gap-md border-t border-border-primary px-lg py-md text-label-sm text-text-primary"
                  style={{ gridTemplateColumns: `repeat(${active.columns.length}, minmax(0, 1fr))` }}
                >
                  {r.map((cell, j) => (
                    <span key={j} className={`truncate ${j === 0 ? 'font-data text-brand-primary' : ''}`}>{cell}</span>
                  ))}
                </div>
              ))}
            </div>
          </div>
        )}
      </Modal>
    </>
  )
}

type TaskTone = 'success' | 'warning' | 'danger' | 'default'
type TaskRow = {
  id: string
  name: string
  agent: string
  owner: string
  time: string
  tone: TaskTone
  result: string
  review: string
  timeline: [string, string, 'start' | 'proc' | 'ok' | 'wait' | 'err'][]
}

const taskRows: TaskRow[] = [
  {
    id: 'TK-20260821-1042', name: '查找 DN200/2.5MPa 天然气历史相似图纸', agent: '图纸设计智能体', owner: '王工', time: '15:31', tone: 'success', result: '5 个相似方案 · 最高匹配 96%', review: '已确认',
    timeline: [
      ['15:31', '用户提交任务', 'start'],
      ['15:31', 'AI 识别设计需求（DN200 / 2.5MPa / 天然气 / 304）', 'proc'],
      ['15:32', '检索企业历史图纸知识库（126,832 份）', 'proc'],
      ['15:32', '查询 PLM 产品结构数据', 'proc'],
      ['15:33', '参数规则过滤 + 相似度匹配', 'proc'],
      ['15:34', '生成 Top5 推荐结果', 'ok'],
      ['15:34', '等待人工审核', 'wait'],
      ['15:35', '人工确认（王工）', 'ok'],
      ['15:35', '任务完成', 'ok'],
    ],
  },
  {
    id: 'TK-20260821-1039', name: '换热计算报告参数提取', agent: '设计数据智能体', owner: '王工', time: '15:22', tone: 'default', result: '已识别 42 项参数', review: '—',
    timeline: [
      ['15:22', '用户上传换热计算报告', 'start'],
      ['15:22', 'AI 解析 HTRI 报告', 'proc'],
      ['15:23', '已识别 42 项参数', 'proc'],
      ['15:24', '与技术协议进行一致性校验中…', 'wait'],
    ],
  },
  {
    id: 'TK-20260821-1036', name: '设计压力 1.6→2.5MPa 变更影响分析', agent: '工程变更智能体', owner: '王工', time: '15:08', tone: 'warning', result: '7 项影响 · 2 项高风险', review: '待王工确认',
    timeline: [
      ['15:08', '读取工程变更单 EC-20260821-003', 'start'],
      ['15:08', '关联 BOM / 库存 / 采购 / 在制品', 'proc'],
      ['15:09', '生成影响分析（7 项影响）', 'ok'],
      ['15:10', '发现 2 项高风险', 'err'],
      ['15:10', '等待王工确认', 'wait'],
    ],
  },
  {
    id: 'TK-20260821-1031', name: '华东燃气交期确认邮件生成', agent: '客户沟通智能体', owner: '李敏', time: '14:56', tone: 'success', result: '英文邮件草稿已生成', review: '已发送',
    timeline: [
      ['14:56', '接收交期确认需求', 'start'],
      ['14:56', '读取 PLM 参数与订单进度', 'proc'],
      ['14:57', '生成英文邮件草稿', 'ok'],
      ['14:58', '人工确认发送', 'ok'],
      ['14:58', '邮件已发送', 'ok'],
    ],
  },
  {
    id: 'TK-20260821-1028', name: '8 月产品线经营数据分析', agent: '企业问数智能体', owner: '赵总', time: '14:30', tone: 'success', result: '含 4 产品线毛利/预算完成率', review: '已确认',
    timeline: [
      ['14:30', '用户提交经营分析请求', 'start'],
      ['14:30', '联动 ERP / MES / 财务数据', 'proc'],
      ['14:31', '计算 4 产品线毛利 / 预算完成率', 'proc'],
      ['14:32', '生成分析报告', 'ok'],
      ['14:32', '人工确认', 'ok'],
    ],
  },
  {
    id: 'TK-20260821-1024', name: 'SN202608210038 质量追溯', agent: '质量追溯智能体', owner: '陈工', time: '13:42', tone: 'danger', result: '关联异常批次 LOT-0819-07', review: '已冻结',
    timeline: [
      ['13:42', '检测到检验数据异常', 'start'],
      ['13:42', '追溯批次 LOT-0819-07', 'proc'],
      ['13:43', '关联工序与原料批次', 'proc'],
      ['13:43', '系统自动冻结批次', 'err'],
      ['13:44', '通知质量工程师复核', 'wait'],
    ],
  },
  {
    id: 'TK-20260821-1019', name: '燃气设备采购项目招标文件解析', agent: '招投标智能体', owner: '孙经理', time: '13:20', tone: 'warning', result: '2 项技术响应风险待确认', review: '待人工确认',
    timeline: [
      ['13:20', '上传招标文件', 'start'],
      ['13:20', '解析资格 / 评分 / 技术参数', 'proc'],
      ['13:21', '识别 2 项技术响应风险', 'err'],
      ['13:21', '等待人工确认', 'wait'],
    ],
  },
  {
    id: 'TK-20260821-1005', name: '客户价值评估 - 华东燃气集团', agent: '客户经营智能体', owner: '赵总', time: '11:48', tone: 'success', result: '综合价值 A 级', review: '已确认',
    timeline: [
      ['11:48', '提交客户价值评估', 'start'],
      ['11:48', '综合合同 / 毛利 / 回款 / 订单频次', 'proc'],
      ['11:49', '评估综合价值 A 级', 'ok'],
      ['11:49', '人工确认', 'ok'],
    ],
  },
  {
    id: 'TK-20260820-0987', name: '调压柜图纸复用方案生成', agent: '图纸设计智能体', owner: '周工', time: '昨天 16:20', tone: 'danger', result: '壁厚校核不通过', review: '已驳回 · 需重算',
    timeline: [
      ['16:20', '提交图纸复用方案', 'start'],
      ['16:21', 'AI 生成复用方案', 'proc'],
      ['16:22', '壁厚校核不通过', 'err'],
      ['16:23', '人工驳回 · 需重算', 'err'],
    ],
  },
]

function Tasks() {
  const statusText: Record<TaskTone, string> = { success: '已完成', warning: '待审核', danger: '异常', default: '运行中' }
  const filters: [string, number][] = [
    ['全部', 9],
    ['运行中', 1],
    ['待审核', 2],
    ['已完成', 4],
    ['异常', 1],
    ['已驳回', 1],
  ]
  const [active, setActive] = useState('全部')
  const [detail, setDetail] = useState<TaskRow | null>(null)
  // 「异常」筛选含被系统冻结的异常，「已驳回」为人工驳回的方案。
  const matches = (r: TaskRow) => {
    if (active === '全部') return true
    if (active === '已驳回') return r.review.includes('驳回')
    if (active === '异常') return r.tone === 'danger' && !r.review.includes('驳回')
    return statusText[r.tone] === active
  }
  const filtered = taskRows.filter(matches)

  const dotBg: Record<string, string> = { start: 'bg-text-tertiary', proc: 'bg-brand-primary', ok: 'bg-success', wait: 'bg-warning', err: 'bg-danger' }
  const dotText: Record<string, string> = { start: 'text-text-secondary', proc: 'text-brand-primary', ok: 'text-success', wait: 'text-warning', err: 'text-danger' }

  const cols = 'grid grid-cols-[1.2fr_1.7fr_1.1fr_0.6fr_0.8fr_0.9fr_1.4fr_1fr_0.6fr]'

  return (
    <div className="flex flex-col gap-xl">
      <div className="flex flex-wrap gap-md">
        {filters.map(([label, count]) => (
          <button
            key={label}
            onClick={() => setActive(label)}
            className={`flex items-center gap-md rounded-corner-full px-lg py-sm text-label-sm transition-colors ${
              active === label ? 'bg-brand-primary text-on-brand' : 'bg-surface-bg text-text-secondary hover:bg-bg-hover'
            }`}
          >
            {label}
            <span className={active === label ? 'text-on-brand' : 'text-text-tertiary'}>{count}</span>
          </button>
        ))}
      </div>
      <div className="overflow-x-auto rounded-corner-lg bg-surface-bg">
        <div className="min-w-[960px]">
          <div className={`${cols} gap-lg border-b border-border-primary px-xl py-lg text-video-title text-text-tertiary`}>
            <span>任务编号</span>
            <span>任务名称</span>
            <span>所属智能体</span>
            <span>发起人</span>
            <span>开始时间</span>
            <span>状态</span>
            <span>AI 处理结果</span>
            <span>人工审核</span>
            <span className="text-right">操作</span>
          </div>
          {filtered.map((r) => (
            <div key={r.id} className={`${cols} items-center gap-lg px-xl py-lg text-label-sm hover:bg-bg-hover`}>
              <span className="font-data text-brand-primary">{r.id}</span>
              <span className="truncate text-text-primary">{r.name}</span>
              <span className="truncate text-text-secondary">{r.agent}</span>
              <span className="text-text-secondary">{r.owner}</span>
              <span className="text-text-tertiary">{r.time}</span>
              <span>
                <Status label={statusText[r.tone]} tone={r.tone} />
              </span>
              <span className="truncate text-text-secondary">{r.result}</span>
              <span className="truncate">
                <StatusText label={r.review} />
              </span>
              <span className="flex justify-end">
                <Button variant="subtle" size="small" onClick={() => setDetail(r)}>
                  详情
                </Button>
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* AI 执行记录时间线（模仿图2） */}
      <Modal
        isOpen={!!detail}
        onClose={() => setDetail(null)}
        title="AI 执行记录"
        size="medium"
        footer={
          <Button variant="neutral" onClick={() => setDetail(null)}>
            关闭
          </Button>
        }
      >
        {detail && (
          <div className="flex flex-col gap-xl">
            <div className="rounded-corner-md border border-border-primary bg-bg-faint p-lg">
              <div className="flex items-start justify-between gap-lg">
                <div className="text-heading text-text-primary">{detail.name}</div>
                <Status label={statusText[detail.tone]} tone={detail.tone} />
              </div>
              <div className="mt-md flex flex-wrap gap-x-xl gap-y-xs text-label-sm text-text-secondary">
                <span>编号 <span className="font-data text-text-primary">{detail.id}</span></span>
                <span>{detail.agent}</span>
                <span>发起人 {detail.owner}</span>
              </div>
            </div>
            <ol className="flex flex-col">
              {detail.timeline.map(([time, label, tone], i) => {
                const last = i === detail.timeline.length - 1
                return (
                  <li key={`${time}-${label}`} className="flex gap-lg">
                    <div className="flex flex-col items-center pt-1">
                      <span className={`size-2.5 shrink-0 rounded-corner-full ${dotBg[tone]}`} />
                      {!last && <span className="my-xs w-px flex-1 bg-border-primary" />}
                    </div>
                    <div className={`flex gap-lg pb-lg ${last ? 'pb-0' : ''}`}>
                      <span className="font-data text-label-sm text-text-tertiary">{time}</span>
                      <span className={`text-label-sm ${dotText[tone]}`}>{label}</span>
                    </div>
                  </li>
                )
              })}
            </ol>
          </div>
        )}
      </Modal>
    </div>
  )
}

type RoleDetail = { users: number; scope: string; use: string[]; access: string[]; deny: string[] }
const roleDetails: Record<string, RoleDetail> = {
  系统管理员: { users: 3, scope: '全部权限 · 数据范围：全集团数据', use: ['全部智能体'], access: ['全部知识库', '全部业务数据'], deny: [] },
  研发工程师: {
    users: 128,
    scope: '研发权限 · 数据范围：本人 / 项目数据',
    use: ['图纸设计智能体', '设计数据智能体', '工程变更智能体'],
    access: ['研发知识库', '本人项目数据', 'PLM 相关数据'],
    deny: ['财务数据', '客户经营数据'],
  },
  质量工程师: {
    users: 46,
    scope: '质量权限 · 数据范围：质量 / 批次数据',
    use: ['质量追溯智能体', '企业问数智能体'],
    access: ['质量知识库', 'MES 质量数据', 'WMS 批次数据'],
    deny: ['研发图纸数据', '财务数据'],
  },
  管理人员: {
    users: 22,
    scope: '经营权限 · 数据范围：经营 / 项目 / 利润',
    use: ['企业问数智能体', '客户经营智能体', '全部经营分析'],
    access: ['经营数据', '项目数据', '利润数据'],
    deny: ['直接修改研发业务数据'],
  },
}

const matrixAgents = ['图纸设计智能体', '企业问数智能体', '招投标智能体', '客户沟通智能体', '设计数据智能体', '工程变更智能体', '质量追溯智能体', '客户经营智能体']
const matrixInit: Record<string, boolean[]> = {
  图纸设计智能体: [true, false, false, true],
  企业问数智能体: [true, true, true, true],
  招投标智能体: [true, false, true, true],
  客户沟通智能体: [false, false, true, true],
  设计数据智能体: [true, false, false, true],
  工程变更智能体: [true, false, false, true],
  质量追溯智能体: [false, true, false, true],
  客户经营智能体: [false, false, true, true],
}

function Permissions() {
  const toast = useToast()
  const location = useLocation()
  const focusRole = (location.state as { focusRole?: string } | null)?.focusRole
  const permTabs = [
    { id: 'user', label: '用户管理', icon: Users, locked: true },
    { id: 'role', label: '角色管理', icon: UserCog },
    { id: 'dept', label: '部门管理', icon: Building2, locked: true },
    { id: 'agent', label: '智能体权限', icon: Bot },
    { id: 'kb', label: '知识库权限', icon: BookOpen, locked: true },
    { id: 'data', label: '数据权限', icon: Database },
    { id: 'audit', label: '操作审计', icon: ScrollText },
  ]
  const cols = ['研发', '质量', '销售', '管理']
  const [tab, setTab] = useState('role')
  const [role, setRole] = useState(focusRole && roleDetails[focusRole] ? focusRole : '系统管理员')
  const [matrix, setMatrix] = useState(matrixInit)
  const [lastChange, setLastChange] = useState(fmtNow)
  const detail = roleDetails[role]

  const toggleCell = (agent: string, ci: number) => {
    setMatrix((m) => ({ ...m, [agent]: m[agent].map((v, i) => (i === ci ? !v : v)) }))
    const now = fmtNow()
    setLastChange(now)
    toast({ title: '权限变更成功', desc: `操作人：系统管理员 · 时间：${now}`, tone: 'success' })
  }

  return (
    <div className="flex flex-col gap-xl">
      <Tabs tabs={permTabs} active={tab} onChange={setTab} />

      {tab === 'role' && (
        <div className="grid gap-xl xl:grid-cols-[320px_1fr]">
          <Panel title="典型角色" icon={Users}>
            <div className="flex flex-col gap-sm">
              {Object.keys(roleDetails).map((r) => (
                <button
                  key={r}
                  onClick={() => setRole(r)}
                  className={`flex items-center justify-between rounded-corner-md border p-lg text-left transition-colors ${
                    role === r ? 'border-brand-primary bg-brand-secondary' : 'border-border-primary bg-bg-faint hover:bg-bg-hover'
                  }`}
                >
                  <div>
                    <div className={`text-label-sm ${role === r ? 'text-brand-primary' : 'text-text-primary'}`}>{r}</div>
                    <div className="mt-xs font-data text-video-title text-text-tertiary">{roleDetails[r].users} 名用户</div>
                  </div>
                  <ChevronRight size={16} className={role === r ? 'text-brand-primary' : 'text-text-tertiary'} />
                </button>
              ))}
            </div>
          </Panel>

          <Panel
            title={role}
            subtitle={detail.scope}
            icon={UserCog}
            action={
              <Button
                variant="neutral"
                size="small"
                iconStart={<Pencil size={16} />}
                onClick={() => {
                  setTab('agent')
                  toast({ title: `已进入「${role}」权限编辑`, desc: '操作人：系统管理员 · 请在权限矩阵中调整', tone: 'info' })
                }}
              >
                编辑权限
              </Button>
            }
          >
            <div className="grid gap-lg md:grid-cols-2">
              <div className="rounded-corner-md border border-border-primary bg-bg-faint p-lg">
                <div className="text-video-title text-text-tertiary">可使用智能体</div>
                <div className="mt-md flex flex-wrap gap-md">
                  {detail.use.map((a) => (
                    <span key={a} className="flex items-center gap-sm rounded-corner-md bg-brand-secondary px-md py-sm text-label-sm text-brand-primary">
                      <CheckCircle2 size={14} /> {a}
                    </span>
                  ))}
                </div>
              </div>
              <div className="rounded-corner-md border border-border-primary bg-bg-faint p-lg">
                <div className="text-video-title text-text-tertiary">可访问数据</div>
                <div className="mt-md flex flex-wrap gap-md">
                  {detail.access.map((a) => (
                    <Badge key={a} label={a} variant="success" />
                  ))}
                </div>
              </div>
              {detail.deny.length > 0 && (
                <div className="rounded-corner-md border border-border-primary bg-bg-faint p-lg md:col-span-2">
                  <div className="text-video-title text-text-tertiary">不能访问</div>
                  <div className="mt-md flex flex-wrap gap-md">
                    {detail.deny.map((a) => (
                      <span key={a} className="flex items-center gap-sm rounded-corner-md bg-surface-bg px-md py-sm text-label-sm text-danger">
                        <Lock size={14} /> {a}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </Panel>
        </div>
      )}

      {tab === 'agent' && (
        <Panel
          title="权限矩阵 · 智能体 × 岗位"
          icon={ListChecks}
          action={<span className="text-video-title text-text-tertiary">点击单元格切换权限（管理员操作）</span>}
        >
          <div className="overflow-x-auto">
            <div className="min-w-[560px]">
              <div className="grid grid-cols-[1.8fr_repeat(4,1fr)] gap-md border-b border-border-primary pb-md text-video-title text-text-tertiary">
                <span>智能体 \ 岗位</span>
                {cols.map((c) => (
                  <span key={c} className="text-center">
                    {c}
                  </span>
                ))}
              </div>
              {matrixAgents.map((agent) => (
                <div key={agent} className="grid grid-cols-[1.8fr_repeat(4,1fr)] items-center gap-md border-t border-border-primary py-md text-label-sm">
                  <span className="text-text-primary">{agent}</span>
                  {matrix[agent].map((allowed, ci) => (
                    <span key={ci} className="flex justify-center">
                      <button
                        aria-label={`${agent} · ${cols[ci]}`}
                        onClick={() => toggleCell(agent, ci)}
                        className={`flex size-7 items-center justify-center rounded-corner-md transition-colors ${
                          allowed ? 'bg-success text-on-brand' : 'bg-bg-faint text-text-tertiary hover:bg-bg-hover'
                        }`}
                      >
                        {allowed ? <CheckCircle2 size={15} /> : <span>—</span>}
                      </button>
                    </span>
                  ))}
                </div>
              ))}
            </div>
          </div>
          {/* Dynamic confirmation bar — reflects the latest matrix change (图4). */}
          <div className="mt-xl flex items-center gap-md rounded-corner-md bg-bg-faint p-lg text-label-sm text-success">
            <CheckCircle2 size={16} /> 最近变更已生效 · 操作人：系统管理员 · 时间：
            <span className="font-data">{lastChange}</span>
          </div>
        </Panel>
      )}

      {tab === 'data' && (
        <div className="grid gap-xl xl:grid-cols-2">
          <Panel title="数据权限层级" subtitle="数据分级授权 · 最小权限原则（仅查看）" icon={Database}>
            <div className="flex flex-col gap-md">
              {[
                ['L1', '本人数据', '仅本人创建 / 负责的数据', '研发 / 质量'],
                ['L2', '部门数据', '本部门范围内数据', '部门主管'],
                ['L3', '项目数据', '所参与项目的数据', '项目成员'],
                ['L4', '全集团数据', '全集团经营与业务数据', '管理层'],
              ].map(([lvl, name, desc, who]) => (
                <div key={lvl} className="flex items-center gap-lg rounded-corner-md bg-bg-faint p-lg">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-corner-md bg-brand-secondary font-data text-label-sm text-brand-primary">
                    {lvl}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-label-sm text-text-primary">{name}</div>
                    <div className="text-video-title text-text-tertiary">{desc}</div>
                  </div>
                  <span className="shrink-0 rounded-corner-md bg-bg-subtle px-md py-sm text-video-title text-text-secondary">{who}</span>
                </div>
              ))}
            </div>
          </Panel>

          <Panel title="角色 × 数据范围" icon={ShieldCheck}>
            <div className="flex flex-col">
              {([
                ['系统管理员', '全集团数据', 'danger'],
                ['研发工程师', '本人 / 项目数据', 'brand'],
                ['质量工程师', '部门数据', 'brand'],
                ['管理人员', '全集团经营数据', 'danger'],
              ] as [string, string, 'danger' | 'brand'][]).map(([r, scope, tone], i) => (
                <div key={r} className={`flex items-center justify-between gap-lg py-lg ${i > 0 ? 'border-t border-border-primary' : ''}`}>
                  <span className="text-label-sm text-text-primary">{r}</span>
                  <Badge label={scope} variant={tone} />
                </div>
              ))}
            </div>
            {/* 王工（研发工程师）身份下数据权限只读，不能越权变更。 */}
            <div className="mt-lg flex items-center gap-md rounded-corner-md bg-bg-faint p-lg text-video-title text-text-tertiary">
              <Lock size={14} /> 当前身份：研发工程师（王工）· 数据范围授权由系统管理员统一管理，不可自助变更。
            </div>
          </Panel>
        </div>
      )}

      {tab === 'audit' && (
        <Panel title="操作审计" subtitle="所有权限与关键业务操作留痕可查" icon={ScrollText}>
          <div className="flex flex-col gap-sm">
            {[
              ['修改 研发工程师「图纸设计智能体」权限', '系统管理员', lastChange],
              ['王工 确认写入 PLM 参数', '王工', '2026-08-21 15:42'],
              ['冻结质量异常批次 LOT-0819-07', '质量追溯智能体', '2026-08-21 13:42'],
              ['ERP 数据同步任务完成', '系统', '2026-08-21 14:15'],
            ].map(([action, op, time]) => (
              <div key={action} className="flex items-center justify-between gap-lg rounded-corner-md bg-bg-faint p-lg text-label-sm">
                <span className="text-text-primary">{action}</span>
                <span className="shrink-0 text-video-title text-text-tertiary">
                  {op} · <span className="font-data">{time}</span>
                </span>
              </div>
            ))}
          </div>
        </Panel>
      )}

      {(tab === 'user' || tab === 'dept' || tab === 'kb') && (
        <Panel title={permTabs.find((t) => t.id === tab)?.label ?? ''} icon={Lock}>
          <div className="flex flex-col items-center gap-md py-2xl text-center">
            <span className="flex size-12 items-center justify-center rounded-corner-full bg-bg-faint text-text-tertiary">
              <Lock size={22} />
            </span>
            <div className="text-label text-text-primary">该模块由系统管理员统一管理</div>
            <div className="text-label-sm text-text-secondary">当前账号（研发工程师）无权访问此配置，请联系系统管理员。</div>
          </div>
        </Panel>
      )}
    </div>
  )
}

function SettingsPage() {
  const toast = useToast()
  const navigate = useNavigate()
  const onLogout = () => navigate('/login')
  const [tab, setTab] = useState('app')
  const appStats: [string, string][] = [
    ['已上线应用', '12'],
    ['智能体', '8'],
    ['API 接口', '146'],
    ['本月调用', '38.2k'],
  ]
  const sysStats: [string, string][] = [
    ['服务可用率', '99.98%'],
    ['GPU 集群', '8 节点'],
    ['模型服务', '4'],
    ['平均响应', '1.2s'],
  ]
  const apps: [string, string, string, 'success' | 'brand'][] = [
    ['图纸设计智能体', 'v2.4.1 · 研发中心', '运行中', 'success'],
    ['企业问数智能体', 'v3.1.0 · 经营管理部', '运行中', 'success'],
    ['质量追溯智能体', 'v1.8.2 · 质量管理部', '运行中', 'success'],
    ['招投标智能体', 'v1.5.0 · 市场营销部', '灰度发布', 'brand'],
  ]
  const services: [string, string][] = [
    ['推理集群 GPU-A', '8 × H800 · 负载 42%'],
    ['向量检索服务', 'Milvus · 126.8M 向量'],
    ['大模型服务', '企业私有化部署'],
    ['数据同步中间件', 'Kafka · 延迟 <200ms'],
  ]
  const stats = tab === 'app' ? appStats : sysStats

  return (
    <div className="flex flex-col gap-xl">
      <Tabs
        tabs={[
          { id: 'app', label: '应用管理', icon: LayoutGrid },
          { id: 'sys', label: '系统管理', icon: Settings },
        ]}
        active={tab}
        onChange={setTab}
      />

      <div className="grid grid-cols-2 gap-xl xl:grid-cols-4">
        {stats.map(([label, value]) => (
          <div key={label} className="rounded-corner-lg border border-border-primary bg-surface-bg p-xl">
            <div className="text-label-sm text-text-secondary">{label}</div>
            <div className="mt-md font-data text-title text-text-primary">{value}</div>
          </div>
        ))}
      </div>

      {tab === 'app' ? (
        <Panel title="应用管理明细" icon={LayoutGrid}>
          <div className="flex flex-col">
            {apps.map(([name, meta, status, tone], i) => (
              <div
                key={name}
                className={`flex items-center justify-between gap-lg py-lg ${i > 0 ? 'border-t border-border-primary' : ''}`}
              >
                <div className="flex items-center gap-lg">
                  <span className="size-2 shrink-0 rounded-corner-full bg-success" />
                  <div>
                    <div className="text-label-sm text-text-primary">{name}</div>
                    <div className="font-data text-video-title text-text-tertiary">{meta}</div>
                  </div>
                </div>
                <Badge label={status} variant={tone} />
              </div>
            ))}
          </div>
        </Panel>
      ) : (
        <Panel
          title="系统管理明细"
          icon={Settings}
          action={
            <Button variant="subtle" size="small" iconStart={<LogOut size={16} />} onClick={onLogout}>
              退出登录
            </Button>
          }
        >
          <div className="flex flex-col">
            {services.map(([name, meta], i) => (
              <div
                key={name}
                className={`flex items-center justify-between gap-lg py-lg ${i > 0 ? 'border-t border-border-primary' : ''}`}
              >
                <div className="flex items-center gap-lg">
                  <span className="size-2 shrink-0 rounded-corner-full bg-success" />
                  <div>
                    <div className="text-label-sm text-text-primary">{name}</div>
                    <div className="font-data text-video-title text-text-tertiary">{meta}</div>
                  </div>
                </div>
                <Status label="运行正常" />
              </div>
            ))}
          </div>
        </Panel>
      )}
    </div>
  )
}

/* ── Router configuration ── */
const router = createBrowserRouter([
  { path: '/login', element: <ThemeProvider><Login /></ThemeProvider> },
  {
    path: '/',
    element: <ThemeProvider><Layout /></ThemeProvider>,
    children: [
      { index: true, element: <Navigate to="/login" replace /> },
      { path: 'dashboard', element: <Dashboard /> },
      { path: 'agents', element: <Agents /> },
      { path: 'agents/design', element: <DesignAgent /> },
      { path: 'agents/data', element: <DataAgent /> },
      { path: 'agents/change', element: <ChangeAgent /> },
      { path: 'agents/ask', element: <AskAgent /> },
      { path: 'agents/customer', element: <CustomerAgent /> },
      { path: 'agents/bid', element: <BidAgent /> },
      { path: 'agents/comm', element: <CommAgent /> },
      { path: 'agents/quality', element: <QualityAgent /> },
      { path: 'knowledge', element: <Knowledge /> },
      { path: 'data', element: <DataCenter /> },
      { path: 'tasks', element: <Tasks /> },
      { path: 'permissions', element: <Permissions /> },
      { path: 'mailbox', element: <Mailbox /> },
      { path: 'settings', element: <SettingsPage /> },
      { path: '*', element: <Navigate to="/dashboard" replace /> },
    ],
  },
  { path: '*', element: <Navigate to="/login" replace /> },
])

export default function App() {
  return <RouterProvider router={router} />
}
