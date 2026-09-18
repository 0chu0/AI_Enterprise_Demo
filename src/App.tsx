import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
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
  Bell,
  BookOpen,
  Boxes,
  Bot,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Circle,
  CircleHelp,
  Clock3,
  Cpu,
  Database,
  Factory,
  FileSearch,
  FileText,
  FileUp,
  FolderKanban,
  GitCompareArrows,
  Home,
  KeyRound,
  Layers,
  Loader2,
  LayoutGrid,
  ListChecks,
  Lock,
  LogOut,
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
  Truck,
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
  | 'knowledge'
  | 'data'
  | 'tasks'
  | 'permissions'
  | 'settings'

const STORY_STAGES = ['图纸检索', '方案对比', '设计数据解析', 'PLM 回写', '工程变更预警']

function StoryProgress({ current }: { current: number }) {
  return (
    <div className="flex flex-wrap items-center gap-md rounded-corner-lg bg-surface-bg p-lg">
      <span className="mr-sm flex items-center gap-md text-label-sm text-text-secondary">
        <Workflow size={16} className="text-brand-primary" /> 研发设计智能闭环
      </span>
      {STORY_STAGES.map((label, i) => {
        const done = i < current
        const active = i === current
        return (
          <span key={label} className="flex items-center gap-md">
            <span
              className={`flex items-center gap-md rounded-corner-full px-md py-xs text-label-sm ${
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

function Status({ label, tone = 'success' }: { label: string; tone?: 'success' | 'warning' | 'danger' | 'default' }) {
  return <Badge label={label} variant={tone} />
}

/* Custom nav row: SidebarNavigation is a fixed 60px icon-only rail and cannot render the
   text labels + GPU footer this enterprise layout requires, so the labeled rail is built
   from kit tokens instead. */
function NavItem({ icon: Icon, label, active, onClick }: { icon: typeof Home; label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`flex w-full items-center gap-lg rounded-corner-md px-lg py-md text-label-sm transition-colors ${
        active ? 'bg-brand-secondary text-brand-primary' : 'text-text-secondary hover:bg-bg-hover hover:text-text-primary'
      }`}
    >
      <Icon size={18} strokeWidth={1.75} />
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
    <div className="pointer-events-none fixed bottom-xl right-xl z-50 flex w-80 flex-col gap-md">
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

function AppContent() {
  const { setTheme } = useTheme()
  const [view, setView] = useState<View>('login')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [msgOpen, setMsgOpen] = useState(false)
  const [helpOpen, setHelpOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [logOpen, setLogOpen] = useState(false)
  const [permFocusRole, setPermFocusRole] = useState<string | undefined>(undefined)
  const [activeMsg, setActiveMsg] = useState(messages[0].id)
  const [toasts, setToasts] = useState<Toast[]>([])

  const dismissToast = useCallback((id: number) => setToasts((ts) => ts.filter((t) => t.id !== id)), [])
  const pushToast = useCallback((t: Omit<Toast, 'id'>) => {
    const id = Date.now() + Math.random()
    setToasts((ts) => [...ts, { ...t, id }])
    setTimeout(() => setToasts((ts) => ts.filter((x) => x.id !== id)), 4000)
  }, [])

  useEffect(() => {
    setTheme('dark')
  }, [setTheme])

  const nav: { id: View; icon: typeof Home; label: string }[] = [
    { id: 'dashboard', icon: Home, label: '首页工作台' },
    { id: 'agents', icon: LayoutGrid, label: '智能体中心' },
    { id: 'tasks', icon: FolderKanban, label: '我的任务' },
    { id: 'knowledge', icon: BookOpen, label: '企业知识库' },
    { id: 'data', icon: Database, label: '数据中心' },
    { id: 'permissions', icon: ShieldCheck, label: '权限管理' },
    { id: 'settings', icon: Settings, label: '设置' },
  ]

  const pageTitle = useMemo(
    () =>
      ({
        dashboard: ['企业AI智能化工作台', '让 AI 进入研发、生产、质量、客户与经营管理全过程'],
        agents: ['智能体中心', '基于企业知识、业务数据和业务规则，为不同岗位提供 AI 工作能力'],
        design: ['图纸设计智能体', '连接历史 CAD 图纸、技术协议、设计规范与 PLM 数据'],
        dataAgent: ['设计数据智能体', '解析专业计算报告，提取参数并与技术协议一致性校验后回写 PLM'],
        changeAgent: ['工程变更智能体', '关联 BOM/库存/采购/在制品，预警工程变更下游业务影响'],
        knowledge: ['企业知识库', '统一管理企业知识资产，为智能体提供检索与推理依据'],
        data: ['数据中心', '统一接入 ERP / PLM / MES / WMS / CRM 业务数据'],
        tasks: ['我的任务', '所有由智能体执行的 AI 任务与人工审核记录'],
        permissions: ['权限管理', '贯穿用户、智能体、知识库、数据与操作五个层面的授权'],
        settings: ['设置', '平台应用与智能体的注册、发布、版本与系统服务管理'],
      }) as const,
    [],
  )[view as Exclude<View, 'login'>]

  if (view === 'login') return <Login onLogin={() => setView('dashboard')} />

  return (
    <ToastCtx.Provider value={pushToast}>
    <div className="flex h-screen flex-col overflow-hidden bg-brand-tertiary font-sans">
      {/* Top bar — custom app chrome; kit has no full-width product header component */}
      <header className="flex shrink-0 items-center gap-xl border-b border-border-primary bg-surface-bg px-xl py-md">
        <div className="flex w-60 shrink-0 items-center gap-lg">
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
          <div className="hidden w-72 xl:block">
            <InputField
              value=""
              onChange={() => {}}
              placeholder="搜索任务 / 智能体 / 知识"
              prefix={<Search size={16} />}
              suffix={<span className="text-video-title text-text-tertiary">⌘K</span>}
            />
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
                <button
                  aria-label="关闭菜单"
                  className="fixed inset-0 z-40 cursor-default"
                  onClick={() => setMenuOpen(false)}
                />
                <div className="absolute right-0 top-[calc(100%+var(--space-sm))] z-50 w-64 overflow-hidden rounded-corner-lg border border-border-primary bg-surface-bg shadow-elevation-3">
                  <div className="border-b border-border-primary bg-bg-faint px-lg py-lg">
                    <div className="text-label text-text-primary">王工 · 研发工程师</div>
                    <div className="mt-xs text-video-title text-text-tertiary">研发中心 · 工艺设备室</div>
                  </div>
                  <div className="flex flex-col p-sm">
                    {[
                      ['个人设置', UserCircle, () => setProfileOpen(true)],
                      ['我的权限', ShieldCheck, () => {
                        setPermFocusRole('研发工程师')
                        setView('permissions')
                      }],
                      ['操作日志', ScrollText, () => setLogOpen(true)],
                    ].map(([label, Icon, action]) => (
                      <button
                        key={label as string}
                        onClick={() => {
                          setMenuOpen(false)
                          ;(action as () => void)()
                        }}
                        className="flex items-center gap-lg rounded-corner-md px-lg py-md text-label-sm text-text-secondary transition-colors hover:bg-bg-hover hover:text-text-primary"
                      >
                        {(() => {
                          const I = Icon as typeof Home
                          return <I size={16} />
                        })()}
                        {label as string}
                      </button>
                    ))}
                  </div>
                  <div className="border-t border-border-primary p-sm">
                    <button
                      onClick={() => {
                        setMenuOpen(false)
                        setView('login')
                      }}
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
        {/* Labeled sidebar */}
        <aside className="flex w-60 shrink-0 flex-col justify-between border-r border-border-primary bg-surface-bg p-lg">
          <nav className="flex flex-col gap-xs">
            {nav.map((item) => (
              <NavItem
                key={item.id}
                icon={item.icon}
                label={item.label}
                active={view === item.id || (item.id === 'agents' && view === 'design')}
                onClick={() => {
                  if (item.id === 'permissions') setPermFocusRole(undefined)
                  setView(item.id)
                }}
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
            <header className="flex flex-wrap items-end justify-between gap-lg">
              <div>
                <div className="text-title text-text-primary">{pageTitle[0]}</div>
                <div className="mt-xs text-label-sm text-text-secondary">{pageTitle[1]}</div>
              </div>
              {view === 'dashboard' && (
                <Button variant="primary" iconStart={<Sparkles size={16} />} onClick={() => setView('design')}>
                  开始设计任务
                </Button>
              )}
              {view === 'permissions' && (
                <span className="flex items-center gap-md rounded-corner-full bg-brand-secondary px-lg py-sm text-label-sm text-brand-primary">
                  <ShieldCheck size={16} /> RBAC · 五级权限
                </span>
              )}
              {view === 'settings' && <Status label="运行正常" />}
            </header>
            {view === 'dashboard' && <Dashboard onNav={(v) => setView(v)} onMessages={() => setMsgOpen(true)} />}
            {view === 'agents' && <Agents onEnter={(v) => setView(v)} />}
            {view === 'design' && (
              <DesignAgent onApply={() => setConfirmOpen(true)} onSubmitTask={() => setView('dataAgent')} />
            )}
            {view === 'dataAgent' && <DataAgent onGoChange={() => setView('changeAgent')} />}
            {view === 'changeAgent' && <ChangeAgent onDone={() => setView('dashboard')} />}
            {view === 'knowledge' && <Knowledge />}
            {view === 'data' && <DataCenter />}
            {view === 'tasks' && <Tasks />}
            {view === 'permissions' && <Permissions key={permFocusRole ?? 'perm'} focusRole={permFocusRole} />}
            {view === 'settings' && <SettingsPage />}
          </div>
        </main>
      </div>

      {/* Confirmation — AI 建议 → 人工确认 → 系统执行 */}
      <Modal
        isOpen={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="引用历史方案"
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
                pushToast({
                  title: '已创建设计任务 DT-20260918-042',
                  desc: '状态：等待王工人工确认',
                  tone: 'success',
                })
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

      <MessageCenter isOpen={msgOpen} onClose={() => setMsgOpen(false)} active={activeMsg} setActive={setActiveMsg} />
      <HelpCenter isOpen={helpOpen} onClose={() => setHelpOpen(false)} />

      {/* 个人设置 — vertical account detail list */}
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
            {[
              ['账号', 'wanggong', true],
              ['密码', '12345678', true],
              ['性别', '男', false],
              ['部门', '研发', false],
            ].map(([k, v, mono]) => (
              <div key={k as string} className="flex items-center justify-between rounded-corner-md bg-bg-faint px-lg py-md">
                <span className="text-label-sm text-text-tertiary">{k as string}</span>
                <span className={`text-label-sm text-text-primary ${mono ? 'font-data' : ''}`}>{v as string}</span>
              </div>
            ))}
          </div>
        </div>
      </Modal>

      {/* 操作日志 — 动作 + 时间点 */}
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

function Login({ onLogin }: { onLogin: () => void }) {
  const [mode, setMode] = useState<'account' | 'phone'>('account')
  const [account, setAccount] = useState('wanggong')
  const [password, setPassword] = useState('12345678')
  const [phone, setPhone] = useState('')
  const [sentCode, setSentCode] = useState('')
  const [code, setCode] = useState('')
  const [loading, setLoading] = useState(false)

  const phoneValid = /^\d{11}$/.test(phone)
  const codeValid = /^\d{6}$/.test(code)
  const canLogin = mode === 'account' ? account.length > 0 && password.length > 0 : codeValid

  const sendCode = () => {
    if (!phoneValid) return
    setSentCode(String(Math.floor(100000 + Math.random() * 900000)))
  }
  const submit = () => {
    if (!canLogin || loading) return
    setLoading(true)
    // 模拟服务端权限识别后再进入平台
    setTimeout(onLogin, 1800)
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
                <InputField label="企业账号" value={account} onChange={setAccount} prefix={<Bot size={16} />} />
                <InputField label="登录密码" value={password} onChange={setPassword} prefix={<ShieldCheck size={16} />} />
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

function Dashboard({ onNav, onMessages }: { onNav: (v: View) => void; onMessages: () => void }) {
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
    ['客户邮件回复', '已完成', 'success', 'TK-20260821-1031 · 客户沟通智能体 · 英文邮件草稿已生成', 100, 'tasks'],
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
          <div key={label} className="rounded-corner-lg bg-surface-bg p-xl">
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
        <div className="rounded-corner-lg bg-surface-bg p-xl">
          <div className="mb-lg flex items-center justify-between">
            <div>
              <div className="text-heading text-text-primary">我的智能工作</div>
              <div className="mt-xs text-label-sm text-text-secondary">近期由智能体执行的任务</div>
            </div>
            <Button variant="subtle" size="small" onClick={onAgents} iconEnd={<ArrowRight size={16} />}>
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

        <div className="rounded-corner-lg bg-surface-bg p-xl">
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

      <div className="rounded-corner-lg bg-surface-bg p-xl">
        <div className="mb-lg flex items-center justify-between">
          <div className="text-heading text-text-primary">我的常用智能体</div>
          <Button variant="subtle" size="small" onClick={onAgents}>
            查看全部
          </Button>
        </div>
        <div className="grid gap-xl md:grid-cols-2 xl:grid-cols-4">
          {agents.map(([name, desc, calls], i) => {
            // 研发设计三体有独立页面，其余进入智能体中心
            const route: View = ([0, 1, 2].includes(i) ? (['design', 'dataAgent', 'changeAgent'] as View[])[i] : 'agents')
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

function Agents({ onEnter }: { onEnter: (v: View) => void }) {
  const routeFor = (group: string, i: number): View | undefined =>
    group === '研发设计' ? (['design', 'dataAgent', 'changeAgent'] as View[])[i] : undefined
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
              <div key={name} className="flex flex-col rounded-corner-lg bg-surface-bg p-xl">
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
                  variant={group === '研发设计' && i === 0 ? 'primary' : 'neutral'}
                  iconStart={<ArrowRight size={16} />}
                  onClick={() => {
                    const r = routeFor(group, i)
                    if (r) onEnter(r)
                  }}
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

function DesignAgent({ onApply, onSubmitTask }: { onApply: () => void; onSubmitTask: () => void }) {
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
            <div className="rounded-corner-lg bg-surface-bg p-xl">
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
                <div className="mt-lg flex justify-end">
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
              <div className="rounded-corner-lg bg-surface-bg p-xl">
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
                        <Button variant="subtle" size="small">查看图纸</Button>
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

          <div className="rounded-corner-lg bg-surface-bg p-xl">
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
    </div>
  )
}

function DataAgent({ onGoChange }: { onGoChange: () => void }) {
  const toast = useToast()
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
      <div className="rounded-corner-lg bg-surface-bg p-xl">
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
          <div className="rounded-corner-lg bg-surface-bg p-xl">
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
          <div className="flex items-center justify-center rounded-corner-lg bg-surface-bg p-xl text-center text-label-sm text-text-tertiary">
            上传报告后，AI 将自动提取并校验设计参数
          </div>
        </div>
      ) : (
      <div className="grid gap-xl xl:grid-cols-[1fr_320px]">
        <div className="flex flex-col gap-xl">
          <div className="rounded-corner-lg bg-surface-bg p-xl">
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
              <div className="rounded-corner-lg bg-surface-bg p-xl">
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

              <div className="rounded-corner-lg bg-surface-bg p-xl">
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
                  <div className="mt-lg flex items-center gap-md">
                    <Button variant="neutral">查看差异</Button>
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

        <div className="rounded-corner-lg bg-surface-bg p-xl">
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

function ChangeAgent({ onDone }: { onDone: () => void }) {
  const analysisSteps = ['读取工程变更单 EC-20260821-003', '解析变更对象', '关联 BOM', '分析库存', '分析在制品', '分析采购订单', '分析生产计划']
  const [phase, setPhase] = useState<'trigger' | 'result' | 'done'>('trigger')
  const [node, setNode] = useState<string | null>(null)
  const proc = useProcessing(analysisSteps.length)

  useEffect(() => {
    if (proc.done && phase === 'trigger') setPhase('result')
  }, [proc.done, phase])

  const nodes: ImpactNode[] = [
    { key: 'draw', label: '图纸', icon: FileText, x: 50, y: 8, risk: 'low', detail: '图纸 GD-2024-118 版本需由 V3.2 升级并重新签审。' },
    { key: 'bom', label: 'BOM', icon: Layers, x: 88, y: 30, risk: 'mid', detail: 'BOM 中法兰、壁厚相关物料需同步更新（3 项）。' },
    { key: 'stock', label: '库存', icon: Boxes, x: 88, y: 70, risk: 'mid', detail: '库存物料 3 项受影响，建议复核可用量。' },
    { key: 'buy', label: '采购', icon: Package, x: 50, y: 92, risk: 'high', detail: '采购订单 PO20260818021｜压力容器法兰｜状态：已采购｜建议：暂停后续入库/使用。' },
    { key: 'wip', label: '在制品', icon: Factory, x: 12, y: 70, risk: 'high', detail: '在制品 WO20260821008｜加工中｜建议：暂停生产并重新确认图纸版本。' },
    { key: 'plan', label: '生产任务', icon: Truck, x: 12, y: 30, risk: 'mid', detail: '生产任务 2 项需重新排程，等待新图纸版本。' },
    { key: 'pm', label: '项目经理', icon: Users, x: 50, y: 50, risk: 'low', detail: '项目经理需知悉变更并确认交期影响。' },
  ]
  const riskTone = (r: string) => (r === 'high' ? 'text-danger' : r === 'mid' ? 'text-warning' : 'text-text-secondary')
  const riskBg = (r: string) => (r === 'high' ? 'bg-danger' : r === 'mid' ? 'bg-warning' : 'bg-brand-primary')
  const selected = nodes.find((n) => n.key === node)

  return (
    <div className="flex flex-col gap-xl">
      <StoryProgress current={4} />

      <div className="rounded-corner-lg bg-surface-bg p-xl">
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
                  className={`flex items-center gap-sm rounded-corner-full px-md py-xs text-video-title ${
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
              <div key={label} className="rounded-corner-lg bg-surface-bg p-xl">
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
                <div key={title} className="rounded-corner-lg bg-surface-bg p-xl">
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

            <div className="rounded-corner-lg bg-surface-bg p-xl">
              <div className="text-heading text-text-primary">影响关系图</div>
              <div className="mt-xs text-label-sm text-text-secondary">点击任意节点查看详细影响</div>
              {/* Custom radial impact map — kit has no graph/diagram component */}
              <div className="relative mt-lg h-72">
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

          {phase === 'result' ? (
            <div className="flex flex-wrap items-center gap-md">
              <Button variant="primary" iconStart={<Send size={16} />} onClick={() => setPhase('done')}>
                通知相关人员
              </Button>
              <Button variant="neutral" iconStart={<FileText size={16} />}>
                生成变更影响报告
              </Button>
              <Button variant="neutral" iconStart={<ShieldCheck size={16} />}>
                确认风险处置
              </Button>
            </div>
          ) : (
            <div className="rounded-corner-lg bg-surface-bg p-xl">
              <div className="flex items-center gap-md text-label text-success">
                <CheckCircle2 size={18} /> 工程变更已完成影响分析
              </div>
              <div className="mt-md flex flex-col gap-xs text-label-sm text-text-secondary">
                <span>7 项影响已通知研发、采购、生产与项目经理</span>
                <span>2 项高风险任务待人工确认</span>
                <span className="text-brand-primary">从「事后纠错」变成「事前预警」</span>
              </div>
              <div className="mt-lg flex flex-wrap gap-md">
                {['研发', '采购', '生产', '项目经理'].map((r) => (
                  <Badge key={r} label={`已通知 ${r}`} variant="success" />
                ))}
              </div>
              <Button className="mt-lg" variant="primary" iconEnd={<ArrowRight size={16} />} onClick={onDone}>
                返回工作台
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  )
}

function Knowledge() {
  const stats: [string, string][] = [
    ['知识库总数', '7'],
    ['文档总量', '187,245'],
    ['今日新增', '128'],
    ['服务智能体', '8'],
  ]
  const libs: [string, string, string, string][] = [
    ['图纸知识库', '126,832', '研发中心', '图纸设计 · 设计数据 · 工程变更'],
    ['技术协议知识库', '8,412', '研发中心', '设计数据 · 招投标'],
    ['设计规范知识库', '3,120', '研发中心', '图纸设计 · 设计数据'],
    ['历史项目知识库', '12,904', '全集团', '图纸设计 · 客户经营'],
    ['投标知识库', '5,673', '市场营销部', '招投标'],
    ['客户知识库', '21,058', '市场营销部', '客户沟通 · 客户经营'],
  ]
  return (
    <div className="flex flex-col gap-xl">
      <div className="flex justify-end gap-md">
        <Button variant="neutral" iconStart={<FileText size={16} />}>
          知识上传
        </Button>
        <Button variant="primary" iconStart={<Sparkles size={16} />}>
          知识解析
        </Button>
      </div>
      <div className="grid grid-cols-2 gap-xl xl:grid-cols-4">
        {stats.map(([label, value]) => (
          <div key={label} className="rounded-corner-lg bg-surface-bg p-xl">
            <div className="text-label-sm text-text-secondary">{label}</div>
            <div className="mt-md font-data text-title text-text-primary">{value}</div>
          </div>
        ))}
      </div>
      <div className="grid gap-xl md:grid-cols-2 xl:grid-cols-3">
        {libs.map(([name, count, dept, svc]) => (
          <div key={name} className="rounded-corner-lg bg-surface-bg p-xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-lg">
                <div className="flex size-9 items-center justify-center rounded-corner-md bg-brand-secondary text-brand-primary">
                  <Database size={18} />
                </div>
                <div>
                  <div className="text-label text-text-primary">{name}</div>
                  <div className="text-video-title text-text-tertiary">{dept}</div>
                </div>
              </div>
              <Status label="正常" />
            </div>
            <div className="mt-lg">
              <span className="font-data text-title text-text-primary">{count}</span>
              <span className="ml-sm text-label-sm text-text-secondary">份文档</span>
            </div>
            <div className="mt-lg flex flex-col gap-sm text-label-sm">
              <div className="flex justify-between">
                <span className="text-text-tertiary">最近更新</span>
                <span className="text-text-primary">今天 15:30</span>
              </div>
              <div className="flex justify-between gap-lg">
                <span className="shrink-0 text-text-tertiary">服务智能体</span>
                <span className="truncate text-text-primary">{svc}</span>
              </div>
            </div>
            <div className="mt-lg flex items-center gap-md">
              <Button variant="neutral" size="small" className="flex-1">
                知识更新
              </Button>
              <Tooltip content="权限设置" position="top">
                <IconButton aria-label="权限设置" variant="subtle" size="small" icon={<ShieldCheck size={16} />} />
              </Tooltip>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function DataCenter() {
  const sources: [string, string, 'success' | 'warning'][] = [
    ['ERP 企业资源计划', '订单 · 财务 · 采购', 'success'],
    ['PLM 产品生命周期', '图纸 · 参数 · BOM', 'success'],
    ['MES 制造执行系统', '工序 · 在制品 · 质量', 'success'],
    ['WMS 仓储管理系统', '库存 · 批次 · 出入库', 'success'],
    ['CRM 客户关系管理', '客户 · 合同 · 回款', 'warning'],
    ['财务系统', '毛利 · 预算 · 成本', 'success'],
  ]
  return (
    <div className="grid gap-xl md:grid-cols-2 xl:grid-cols-3">
      {sources.map(([name, desc, tone]) => (
        <div key={name} className="rounded-corner-lg bg-surface-bg p-xl">
          <div className="flex items-center justify-between">
            <Network size={20} className="text-brand-primary" />
            <Status label={tone === 'success' ? '实时同步' : '同步延迟'} tone={tone} />
          </div>
          <div className="mt-lg text-label text-text-primary">{name}</div>
          <div className="mt-xs text-label-sm text-text-secondary">{desc}</div>
          <div className="mt-lg text-video-title text-text-tertiary">最近同步 今天 14:15</div>
        </div>
      ))}
    </div>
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
              <span className={`truncate ${r.review.includes('驳回') ? 'text-danger' : r.review.includes('待') ? 'text-warning' : 'text-text-secondary'}`}>
                {r.review}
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

function Permissions({ focusRole }: { focusRole?: string }) {
  const toast = useToast()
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
  const [lastChange, setLastChange] = useState('2026-08-21 15:48')
  const detail = roleDetails[role]

  const toggleCell = (agent: string, ci: number) => {
    setMatrix((m) => ({ ...m, [agent]: m[agent].map((v, i) => (i === ci ? !v : v)) }))
    const now = '2026-08-21 15:48'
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
                  className={`flex items-center justify-between rounded-corner-md p-lg text-left transition-colors ${
                    role === r ? 'bg-brand-secondary' : 'bg-bg-faint hover:bg-bg-hover'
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
            <div className="grid gap-xl md:grid-cols-2">
              <div>
                <div className="text-video-title text-text-tertiary">可使用智能体</div>
                <div className="mt-md flex flex-wrap gap-md">
                  {detail.use.map((a) => (
                    <span key={a} className="flex items-center gap-sm rounded-corner-md bg-brand-secondary px-md py-xs text-label-sm text-brand-primary">
                      <CheckCircle2 size={14} /> {a}
                    </span>
                  ))}
                </div>
              </div>
              <div>
                <div className="text-video-title text-text-tertiary">可访问数据</div>
                <div className="mt-md flex flex-wrap gap-md">
                  {detail.access.map((a) => (
                    <Badge key={a} label={a} variant="success" />
                  ))}
                </div>
              </div>
              {detail.deny.length > 0 && (
                <div className="md:col-span-2">
                  <div className="text-video-title text-text-tertiary">不能访问</div>
                  <div className="mt-md flex flex-wrap gap-md">
                    {detail.deny.map((a) => (
                      <span key={a} className="flex items-center gap-sm rounded-corner-md bg-bg-faint px-md py-xs text-label-sm text-danger">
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
                  <span className="shrink-0 rounded-corner-md bg-bg-subtle px-md py-xs text-video-title text-text-secondary">{who}</span>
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
          <div key={label} className="rounded-corner-lg bg-surface-bg p-xl">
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
            <Button variant="subtle" size="small" iconStart={<LogOut size={16} />} onClick={() => toast({ title: '已触发安全退出', tone: 'info' })}>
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

export default function App() {
  return (
    <ThemeProvider>
      <AppContent />
    </ThemeProvider>
  )
}
