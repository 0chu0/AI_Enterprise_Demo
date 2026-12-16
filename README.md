# 华盛装备制造集团 · 企业 AI 智能化平台

[**在线体验**](https://0chu0.github.io/AI_Enterprise_Demo/)　·　[下载离线演示包](https://codeload.github.com/0chu0/AI_Enterprise_Demo/zip/refs/heads/gh-pages)　·　[下载源码](https://codeload.github.com/0chu0/AI_Enterprise_Demo/zip/refs/heads/main)

面向装备制造企业的交互原型。工程师可以查找相似图纸、对比设计参数并评估工程变更的影响。业务人员可以查询经营数据、评估客户价值和起草客户回复。

**快速体验**　演示账号 `wanggong` 和密码 `12345678` 已预填。点击「登录平台」，在工作台选择「演示指南」即可开始。离线使用时，下载并解压演示包，用浏览器打开其中的 `Huasheng-AI.html`。

[![工作台展示今日任务、智能体快捷入口、待审核项目和 AI 动态](docs/images/dashboard.webp)](https://0chu0.github.io/AI_Enterprise_Demo/#/dashboard)

<details>
<summary>查看登录页</summary>

![华盛装备制造集团登录页](docs/images/login.webp)

</details>

## 两条演示路线

**研发设计**

1. 在工作台点击「开始设计任务」，保留预设需求，点击「开始检索」。
2. 查看历史方案的图纸示意，打开「参数对比」，核对压力、管径和材质。
3. 点击「引用历史方案」和「确认创建」，加载示例计算报告，核对提取结果后确认写入 PLM。
4. 发起工程变更并开始影响分析。查看采购、库存和在制品的风险，点击「通知相关人员」，再打开任务记录查看处理过程。

**客户经营**

1. 在「演示指南」中选择「开始客户经营」，点击「评估价值」，查看合同、回款和复购情况。
2. 生成维护计划，模拟保存后点击「发起客户沟通」。
3. 对比正式与简洁两种语气，确认模拟发送，在「邮箱管理」中查看本次回复。

## 八个业务智能体

在「智能体中心」可以按业务领域筛选，也可以用名称、部门或数据源搜索。输入 `PLM` 即可查看使用产品生命周期管理数据的智能体。

| 业务领域 | 智能体 | 主要用途 | 示例数据源 |
| --- | --- | --- | --- |
| 研发设计 | 图纸设计 | 检索历史 CAD 图纸，对比并复用设计方案 | PLM |
| 研发设计 | 设计数据 | 提取计算报告参数，与技术协议核对 | PLM、技术协议库 |
| 研发设计 | 工程变更 | 分析变更对物料、采购、库存和在制品的影响 | PLM、ERP、MES、WMS |
| 经营管理 | 企业问数 | 用自然语言查询产量、销售额和毛利 | ERP、MES、财务 |
| 经营管理 | 客户经营 | 评估客户价值和采购机会 | CRM、ERP |
| 商务协同 | 招投标 | 提取资格要求、评分规则和技术风险 | 投标知识库 |
| 商务协同 | 客户沟通 | 结合产品参数和订单进度起草回复 | PLM、ERP、CRM |
| 质量管理 | 质量追溯 | 追踪原料批次、工序、检验和出库记录 | MES、WMS |

工作台的统计卡片可以打开相应的任务列表，任务详情中可查看 AI 执行和人工审核记录。平台还提供企业知识库、数据中心、权限管理、邮箱管理和系统设置。

> 本项目使用示例数据和预设结果。登录、AI 推理、业务系统读写、文件处理和消息发送均为模拟操作。图纸仅供界面演示。刷新页面后本轮业务操作会重置。

## 本地开发

使用 Node.js 22.12 或更高的兼容版本和 npm。在仓库根目录执行以下命令。

```sh
npm ci --legacy-peer-deps
npm run dev
```

按终端提示打开本地地址，默认是 [http://localhost:5173](http://localhost:5173)。

```sh
npm run build
npm run preview
```

构建会先执行 TypeScript 检查，再生成静态网站和可离线打开的单文件。网站入口为 `dist/index.html`，离线文件为 `dist/Huasheng-AI.html`。GitHub Pages 从 `gh-pages` 分支根目录发布，`main` 分支保存源码。

| 文件 | 内容 |
| --- | --- |
| `src/App.tsx` | 路由、工作台、智能体、业务流程与示例数据 |
| `src/Login.tsx`、`src/login.css` | 账号登录和单点登录演示 |
| `src/Identity.tsx`、`src/assembly.webp` | 品牌标志、机械渲染图与工程图装饰 |
| `src/index.css` | 主题、布局与移动端适配 |
| `offline.mjs` | 将样式和脚本嵌入离线 HTML 文件 |

项目使用 React 19、React Router 7、TypeScript、Vite 8、Tailwind CSS 4、Astra UI 和 Lucide。

作者 · 初禹萱
