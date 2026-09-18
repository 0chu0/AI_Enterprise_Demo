import { useEffect, useMemo, useState } from 'react'
import {
  Avatar,
  Badge,
  Button,
  Checkbox,
  IconButton,
  InputField,
  Modal,
  SidebarButton,
  SidebarNavigation,
  ThemeProvider,
  Tooltip,
  useTheme,
} from '@figma/astraui'
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Bell,
  BookOpen,
  Bot,
  CheckCircle2,
  CircleHelp,
  Clock3,
  Database,
  FileSearch,
  FolderKanban,
  Home,
  LayoutGrid,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react'

type View = 'login' | 'dashboard' | 'agents' | 'design' | 'knowledge' | 'tasks' | 'settings'

const agents = [
  ['图纸设计智能体', '历史方案检索、参数对比与设计建议', '36 次'],
  ['企业问数智能体', '联动 ERP、MES 与财务系统分析经营数据', '28 次'],
  ['招投标智能体', '识别技术参数、评分项与响应风险', '17 次'],
  ['客户沟通智能体', '生成基于业务数据的专业客户回复', '22 次'],
  ['设计数据智能体', '自动解析计算报告并校验 PLM 属性', '19 次'],
  ['工程变更智能体', '分析 BOM、库存、在制品和采购影响', '14 次'],
  ['质量追溯智能体', '贯通批次、工序、检验与出库记录', '11 次'],
  ['客户经营智能体', '评估客户价值并预测采购机会', '8 次'],
]

function Status({ label, tone = 'success' }: { label: string; tone?: 'success' | 'warning' | 'danger' }) {
  return <Badge label={label} variant={tone === 'success' ? 'success' : tone === 'warning' ? 'warning' : 'danger'} />
}

function AppContent() {
  const { setTheme } = useTheme()
  const [view, setView] = useState<View>('login')
  const [query, setQuery] = useState('查找设计压力2.5MPa、DN200、天然气介质、304材质的历史相似设备图纸。')
  const [searched, setSearched] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [notice, setNotice] = useState('')

  useEffect(() => { setTheme('dark') }, [setTheme])

  const pageTitle = useMemo(() => ({
    dashboard: ['企业AI智能化工作台', '让 AI 进入研发、生产、质量、客户与经营管理全过程'],
    agents: ['智能体中心', '基于企业知识、业务数据和业务规则，为不同岗位提供 AI 工作能力'],
    design: ['图纸设计智能体', '连接历史 CAD 图纸、技术协议、设计规范与 PLM 数据'],
    knowledge: ['企业知识库', '7 类已治理知识资产，持续服务业务智能体'],
    tasks: ['我的任务', '查看 AI 执行记录、人工审核与处置结果'],
    settings: ['设置', '应用管理与系统管理'],
  } as const)[view as Exclude<View, 'login'>], [view])

  if (view === 'login') return <Login onLogin={() => setView('dashboard')} />

  return (
    <div className="flex h-screen overflow-hidden bg-brand-tertiary font-sans">
      <SidebarNavigation footer={<><SidebarButton aria-label="设置" onClick={() => setView('settings')} icon={<Settings className="size-full" strokeWidth={1.5} />} active={view === 'settings'} /><Avatar type="initial" initials="王" size="medium" shape="circle" /></>}>
        <SidebarButton aria-label="工作台" onClick={() => setView('dashboard')} icon={<Home className="size-full" strokeWidth={1.5} />} active={view === 'dashboard'} />
        <SidebarButton aria-label="智能体中心" onClick={() => setView('agents')} icon={<LayoutGrid className="size-full" strokeWidth={1.5} />} active={view === 'agents' || view === 'design'} />
        <SidebarButton aria-label="知识库" onClick={() => setView('knowledge')} icon={<BookOpen className="size-full" strokeWidth={1.5} />} active={view === 'knowledge'} />
        <SidebarButton aria-label="我的任务" onClick={() => setView('tasks')} icon={<FolderKanban className="size-full" strokeWidth={1.5} />} active={view === 'tasks'} />
      </SidebarNavigation>
      <main className="flex-1 overflow-y-auto bg-brand-tertiary p-2xl">
        <div className="mx-auto flex max-w-7xl flex-col gap-2xl">
          <header className="flex items-center justify-between gap-xl">
            <div><div className="text-title text-text-primary">{pageTitle[0]}</div><div className="mt-xs text-label-sm text-text-secondary">{pageTitle[1]}</div></div>
            <div className="flex items-center gap-lg"><Status label="生产环境" /><Status label="数据实时同步" /><Tooltip content="消息通知" position="bottom"><IconButton aria-label="消息" variant="subtle" icon={<Bell size={16} />} /></Tooltip><Avatar type="initial" initials="王工" size="medium" shape="circle" /></div>
          </header>
          {notice && <div className="rounded-corner-md bg-bg-subtle p-lg text-label-sm text-success">{notice}</div>}
          {view === 'dashboard' && <Dashboard onAgents={() => setView('agents')} onDesign={() => setView('design')} />}
          {view === 'agents' && <Agents onEnter={() => setView('design')} />}
          {view === 'design' && <DesignAgent query={query} setQuery={setQuery} searched={searched} onSearch={() => setSearched(true)} onApply={() => setConfirmOpen(true)} />}
          {view === 'knowledge' && <Knowledge />}
          {view === 'tasks' && <Tasks />}
          {view === 'settings' && <SettingsPage />}
        </div>
      </main>
      <Modal isOpen={confirmOpen} onClose={() => setConfirmOpen(false)} title="引用历史方案" size="small" footer={<><Button variant="neutral" onClick={() => setConfirmOpen(false)}>取消</Button><Button variant="primary" onClick={() => { setConfirmOpen(false); setNotice('已创建设计任务 DT-20260918-042，等待王工人工确认。') }}>确认创建</Button></>}>
        <div className="flex flex-col gap-lg"><div className="text-label text-text-primary">方案 GD-2024-118 将作为当前项目的参考基线。</div><div className="text-label-sm text-text-secondary">AI 建议：重点重新校核设计压力相关壁厚及连接法兰等级。系统不会自动写入 PLM。</div><Checkbox label="我已阅读 AI 建议与数据依据" defaultChecked /></div>
      </Modal>
    </div>
  )
}

function Login({ onLogin }: { onLogin: () => void }) {
  const [account, setAccount] = useState('wanggong')
  const [password, setPassword] = useState('••••••••••')
  return <div className="min-h-screen bg-surface-dark font-sans text-on-brand lg:grid lg:grid-cols-2">
    <div className="relative hidden overflow-hidden border-r border-border-primary p-2xl lg:flex lg:flex-col lg:justify-between">
      <div className="absolute inset-0 opacity-50" style={{ backgroundImage: 'linear-gradient(var(--border-primary) 1px, transparent 1px), linear-gradient(90deg, var(--border-primary) 1px, transparent 1px)', backgroundSize: 'var(--space-2xl) var(--space-2xl)' }} />
      <div className="relative flex items-center gap-lg"><div className="flex size-12 items-center justify-center rounded-corner-lg bg-brand-primary"><Bot size={24} /></div><div><div className="text-heading">华铸重工制造集团</div><div className="text-label-sm text-text-secondary">ENTERPRISE AI PLATFORM</div></div></div>
      <div className="relative max-w-xl"><div className="text-title">1 个企业AI智能化平台<br /><span className="text-brand-primary">8 大业务智能体</span></div><div className="mt-xl text-label text-text-secondary">统一接入企业知识库、ERP、PLM、MES、WMS、CRM 等业务系统，让 AI 成为企业流程中的智能执行入口。</div><div className="mt-2xl grid grid-cols-3 gap-xl">{[['6','接入业务系统'],['8','在线智能体'],['1,284','今日AI任务']].map(([value,label]) => <div key={label} className="rounded-corner-lg border border-border-primary bg-bg-faint p-xl"><div className="text-heading">{value}</div><div className="mt-xs text-video-title text-text-secondary">{label}</div></div>)}</div></div>
      <div className="relative flex items-center gap-md text-label-sm text-text-secondary"><span className="size-2 rounded-corner-full bg-success" />生产环境运行正常 <span>·</span> 数据实时同步 <span>·</span> 等保三级</div>
    </div>
    <div className="flex items-center justify-center p-2xl"><div className="w-full max-w-md"><div className="mb-2xl lg:hidden"><div className="text-heading">华铸重工制造集团</div><div className="text-label-sm text-text-secondary">ENTERPRISE AI PLATFORM</div></div><div className="text-title">账号登录</div><div className="mt-xs text-label-sm text-text-secondary">请使用企业统一身份认证账号登录</div><div className="mt-2xl flex flex-col gap-xl"><InputField label="企业账号" value={account} onChange={setAccount} prefix={<Users size={16} />} /><InputField label="登录密码" value={password} onChange={setPassword} prefix={<ShieldCheck size={16} />} /><div className="flex items-center justify-between"><Checkbox label="记住本机" defaultChecked /><Button variant="subtle" size="small">忘记密码</Button></div><Button variant="primary" onClick={onLogin} iconEnd={<ArrowRight size={16} />}>登录平台</Button></div><div className="mt-xl rounded-corner-lg border border-border-primary bg-bg-faint p-xl"><div className="flex items-center gap-md text-label text-text-primary"><ShieldCheck size={16} /> 单点登录 SSO 已启用</div><div className="mt-sm text-label-sm text-text-secondary">登录后系统将按角色（研发工程师）自动识别可用智能体与数据权限。</div></div></div></div>
  </div>
}

function Dashboard({ onAgents, onDesign }: { onAgents: () => void; onDesign: () => void }) {
  const tasks = [['图纸智能检索','已完成','已找到 5 个相似历史方案'],['技术协议参数提取','处理中','正在解析技术协议，共识别 42 项参数'],['工程变更影响分析','待确认','发现 7 项下游业务影响'],['客户邮件回复','已完成','英文邮件草稿已生成']]
  return <><div className="grid grid-cols-2 gap-xl xl:grid-cols-4">{[['今日AI任务','28',Activity],['已完成','24',CheckCircle2],['待人工审核','3',Clock3],['异常预警','1',AlertTriangle]].map(([label,value,Icon]) => <div key={label as string} className="rounded-corner-lg bg-surface-bg p-xl"><div className="flex items-center justify-between text-text-secondary"><span className="text-label-sm">{label as string}</span><Icon size={16} /></div><div className="mt-lg text-title text-text-primary">{value as string}</div><div className="mt-xs text-video-title text-text-secondary">较昨日 +12%</div></div>)}</div><div className="grid gap-xl xl:grid-cols-[1fr_320px]"><div className="rounded-corner-lg bg-surface-bg p-xl"><div className="mb-lg flex items-center justify-between"><div><div className="text-heading text-text-primary">我的智能工作</div><div className="mt-xs text-label-sm text-text-secondary">当前由 AI 协同处理的业务任务</div></div><Button variant="subtle" size="small" onClick={onAgents}>进入智能体中心 <ArrowRight size={16} /></Button></div><div className="flex flex-col gap-md">{tasks.map(([title,status,desc], i) => <div key={title} className="flex items-center justify-between gap-lg rounded-corner-md bg-bg-faint p-lg"><div className="flex min-w-0 items-center gap-lg"><div className="flex size-9 shrink-0 items-center justify-center rounded-corner-md bg-brand-secondary text-brand-primary"><Sparkles size={16} /></div><div><div className="text-label text-text-primary">{title}</div><div className="mt-xs text-label-sm text-text-secondary">{desc}</div></div></div><div className="flex shrink-0 items-center gap-lg"><Status label={status} tone={status === '处理中' ? 'warning' : 'success'} /><Button variant={i === 0 ? 'primary' : 'neutral'} size="small" onClick={i === 0 ? onDesign : undefined}>{i === 0 ? '继续处理' : '查看详情'}</Button></div></div>)}</div></div><div className="rounded-corner-lg bg-surface-bg p-xl"><div className="text-heading text-text-primary">AI 实时动态</div><div className="mt-lg flex flex-col gap-lg">{['14:32 已完成技术协议解析','14:28 发现工程变更影响','14:15 ERP 数据同步完成','13:56 新增历史图纸 128 份','13:42 质量异常批次已冻结'].map((item, i) => <div key={item} className="flex gap-md"><span className={`mt-xs size-2 shrink-0 rounded-corner-full ${i === 1 || i === 4 ? 'bg-warning' : 'bg-success'}`} /><span className="text-label-sm text-text-secondary">{item}</span></div>)}</div></div></div><div className="rounded-corner-lg bg-surface-bg p-xl"><div className="mb-lg flex items-center justify-between"><div className="text-heading text-text-primary">我的常用智能体</div><Button variant="subtle" size="small" onClick={onAgents}>查看全部</Button></div><div className="grid gap-xl md:grid-cols-2 xl:grid-cols-4">{agents.map(([name, desc, calls], i) => <div key={name} className="rounded-corner-md bg-bg-faint p-lg"><div className="flex items-center justify-between"><div className="flex size-8 items-center justify-center rounded-corner-md bg-brand-secondary text-brand-primary"><Bot size={16} /></div><Status label="运行中" /></div><div className="mt-lg text-label text-text-primary">{name}</div><div className="mt-xs min-h-10 text-label-sm text-text-secondary">{desc}</div><div className="mt-lg flex items-center justify-between"><span className="text-video-title text-text-secondary">本周使用 {calls}</span><Button variant="subtle" size="small" onClick={i === 0 ? onDesign : onAgents}>进入</Button></div></div>)}</div></div></>
}

function Agents({ onEnter }: { onEnter: () => void }) { return <div className="grid gap-xl md:grid-cols-2 xl:grid-cols-3">{agents.map(([name, desc, calls], i) => <div key={name} className="rounded-corner-lg bg-surface-bg p-xl"><div className="flex items-center justify-between"><div className="flex size-10 items-center justify-center rounded-corner-md bg-brand-secondary text-brand-primary"><Bot size={20} /></div><Status label="运行中" /></div><div className="mt-xl text-heading text-text-primary">{name}</div><div className="mt-xs text-label-sm text-text-secondary">{desc}</div><div className="mt-xl grid grid-cols-2 gap-lg rounded-corner-md bg-bg-faint p-lg"><div><div className="text-video-title text-text-secondary">今日调用</div><div className="text-label text-text-primary">{calls}</div></div><div><div className="text-video-title text-text-secondary">服务部门</div><div className="text-label text-text-primary">{i < 3 ? '研发中心' : '业务运营部'}</div></div></div><div className="mt-xl flex items-center justify-between"><span className="text-video-title text-text-secondary">最近运行 14:32</span><Button variant={i === 0 ? 'primary' : 'neutral'} size="small" onClick={i === 0 ? onEnter : undefined}>进入智能体</Button></div></div>)}</div> }

function DesignAgent({ query, setQuery, searched, onSearch, onApply }: { query: string; setQuery: (v: string) => void; searched: boolean; onSearch: () => void; onApply: () => void }) { return <div className="grid gap-xl xl:grid-cols-[1fr_300px]"><div className="flex flex-col gap-xl"><div className="rounded-corner-lg bg-surface-bg p-xl"><div className="flex items-center gap-lg"><div className="flex size-10 items-center justify-center rounded-corner-md bg-brand-secondary text-brand-primary"><FileSearch size={20} /></div><div><div className="text-heading text-text-primary">您好，王工，需要查找什么设计方案？</div><div className="text-label-sm text-text-secondary">AI 将在经授权的历史图纸和规范中检索</div></div></div><div className="mt-xl"><InputField label="设计需求" value={query} onChange={setQuery} prefix={<Search size={16} />} /><div className="mt-lg flex justify-end"><Button variant="primary" onClick={onSearch} iconEnd={<ArrowRight size={16} />}>开始检索</Button></div></div></div>{searched && <div className="rounded-corner-lg bg-surface-bg p-xl"><div className="flex items-center justify-between"><div><div className="text-heading text-text-primary">历史相似方案</div><div className="mt-xs text-label-sm text-text-secondary">已完成：需求解析 → 知识库检索 → 参数规则过滤 → 相似度匹配</div></div><Status label="已找到 5 项" /></div><div className="mt-xl flex flex-col gap-md">{['GD-2024-118｜城西燃气调压站设备','GD-2023-087｜华北 LNG 气化装置','GD-2022-063｜临港天然气门站'].map((name, i) => <div key={name} className="flex items-center justify-between gap-lg rounded-corner-md bg-bg-faint p-lg"><div><div className="text-label text-text-primary">{name}</div><div className="mt-xs text-label-sm text-text-secondary">DN200 · 304不锈钢 · 天然气 · 版本 V3.2</div></div><div className="flex items-center gap-lg"><span className="text-label text-brand-primary">{96 - i * 2}%</span><Button variant={i === 0 ? 'primary' : 'neutral'} size="small" onClick={i === 0 ? onApply : undefined}>参数对比</Button></div></div>)}</div></div>}</div><div className="rounded-corner-lg bg-surface-bg p-xl"><div className="text-heading text-text-primary">AI 处理状态</div><div className="mt-xl flex flex-col gap-xl">{['解析设计需求','检索企业历史图纸知识库','参数规则过滤','相似度匹配','生成推荐结果'].map((step, i) => <div key={step} className="flex gap-md"><CheckCircle2 size={16} className={searched || i === 0 ? 'text-success' : 'text-text-tertiary'} /><div><div className="text-label-sm text-text-primary">{step}</div><div className="text-video-title text-text-secondary">{searched ? '已完成' : i === 0 ? '正在处理' : '等待执行'}</div></div></div>)}</div></div></div> }

function Knowledge() { return <div className="rounded-corner-lg bg-surface-bg p-xl"><div className="grid gap-xl md:grid-cols-2 xl:grid-cols-3">{['图纸知识库','技术协议知识库','设计规范知识库','历史项目知识库','投标知识库','质量知识库'].map((name, i) => <div key={name} className="rounded-corner-md bg-bg-faint p-xl"><Database size={20} className="text-brand-primary" /><div className="mt-lg text-label text-text-primary">{name}</div><div className="mt-xs text-label-sm text-text-secondary">{i === 0 ? '126,832' : '18,420'} 份文档 · 最近更新 今天 15:30</div><div className="mt-lg flex justify-between"><Status label="正常" /><span className="text-video-title text-text-secondary">研发中心</span></div></div>)}</div></div> }
function Tasks() { return <div className="rounded-corner-lg bg-surface-bg p-xl"><div className="flex flex-col gap-md">{['TK-20260918-028｜图纸智能检索｜已完成','TK-20260918-027｜技术协议参数提取｜处理中','TK-20260918-026｜工程变更影响分析｜待人工审核','TK-20260918-025｜质量追溯批次冻结｜已完成'].map((task, i) => <div key={task} className="flex items-center justify-between rounded-corner-md bg-bg-faint p-lg"><div><div className="text-label text-text-primary">{task}</div><div className="mt-xs text-video-title text-text-secondary">发起人：王工 · 开始时间：2026-09-18 14:{30-i*3}</div></div><Button variant="neutral" size="small">执行记录</Button></div>)}</div></div> }
function SettingsPage() { return <div className="grid gap-xl md:grid-cols-2"><div className="rounded-corner-lg bg-surface-bg p-xl"><Settings size={20} className="text-brand-primary" /><div className="mt-lg text-heading text-text-primary">应用管理</div><div className="mt-xs text-label-sm text-text-secondary">智能体版本、数据连接器、业务应用与服务状态。</div><Button className="mt-xl" variant="neutral" size="small">进入管理</Button></div><div className="rounded-corner-lg bg-surface-bg p-xl"><ShieldCheck size={20} className="text-brand-primary" /><div className="mt-lg text-heading text-text-primary">系统管理</div><div className="mt-xs text-label-sm text-text-secondary">角色权限、操作审计、服务配置与安全策略。</div><Button className="mt-xl" variant="neutral" size="small">进入管理</Button></div></div> }

export default function App() { return <ThemeProvider><AppContent /></ThemeProvider> }
