# 女性觉醒博物馆 / Women's Awakening Museum

> 你现在的纠结，有人已经走过。  
> *Whatever tangle you're standing in, someone has already walked through it.*

在线访问：**[https://awakening.mangofolio.com/](https://awakening.mangofolio.com/)**

**女性觉醒博物馆**是一座面向当代女性的数字策展与对话博物馆。这里以 8 位真实女性先驱的生命档案为线索，串联 24 枚双语人生议题、MBTI 书信式教练对话、电影海报式单色肖像展厅与可带走的个人纪念礼，陪你在真实先驱的目光里重新定位自己。

---

## 核心展区 / Five Interactive Scenes

| 场景 | 名称 | 核心体验 |
| :--- | :--- | :--- |
| **01** | **入场 · Entrance** | 全屏 `100vh` 三联画先驱海报，每次进馆随机遇见三位女性先驱；支持 `中 / EN` 实时双语切换与悬浮导航。 |
| **02** | **问题墙 · Resonance Wall** | 24 枚双语共鸣胶囊（按 `20s / 30s / 40s / 50+` 分层），支持关键词相似合并、投下自己的问题，并可通过 GitHub Issue 提交共创议题。 |
| **03** | **解法与对话 · Solutions & Dialogue Desk** | 承接问题墙所选议题，提供双栏体验：左侧与匹配先驱对话，右侧与 `{MBTI}Coach` 对话（支持 **教练模式 / 顾问模式** 切换）。 |
| **04** | **肖像长廊 · Portrait Gallery** | 温润米白展墙（`#F5F3EE`）的非对称电影海报索引，支持气质筛选（`NT / NF / SJ / SP`）；点入即进入无边框 `100vh` 单色全屏展厅与下方五行档案。 |
| **05** | **领礼 · Museum Souvenirs** | 暖沙展台（`#DED8CE`）三件等高纪念礼：**打孔入馆票根**、**黑金 `{MBTI}Coach` 卡**（下载专属 `SKILL.md` / 配置本地 BYOK Key）、**三层扇形觉醒卡叠**（支持打卡与社交海报分享）。 |

---

## 五大生命方法论展厅 / Five Living Methodology Halls

每位先驱的档案均按以下五个维度结构化策展，严格基于可验证的真实生平与公开著作：

1. **思维方法** — 她如何拆解困境、形成判断与提出问题
2. **认知体系** — 她看待自我、世界与价值秩序的核心框架
3. **行动策略** — 可迁移到当下的具体抉择与实践路径
4. **代表作品** — 经过时间检验的著作、研究、判决或创作
5. **影响力** — 她为后来者留下的制度、知识或文化坐标

### 馆藏主展厅先驱（8 位真实女性）
Ruth Bader Ginsburg (`INTJ`) · Marie Curie (`INTJ`) · Virginia Woolf (`INFP`) · Tu Youyou (`ISTJ`) · Ada Lovelace (`ENTP`) · Toni Morrison (`INFJ`) · Jane Goodall (`INFJ`) · Grace Hopper (`ENTJ`)

---

## 隐私优先的双模式 AI / Privacy-First AI Design

- **默认零成本馆藏模式（`馆藏精选回应`）**：开箱即用，访客无需配置任何 API Key 即可完整体验全部 5 个展区；服务端 `/api/docent` 默认通过 `ENABLE_SERVER_DOCENT=true` 闸门关闭，避免任何未授权的服务端 Key 消耗。
- **专属 `SKILL.md` 导出**：在场景 05 一键下载 `{mbti}-coach-SKILL.md`，可导入你自己的常用 AI 工具延续深度对话。
- **严格纯内存 BYOK**：访客在场景 05 主动填入的 Gemini / OpenAI 兼容 API Key **仅保存在浏览器 JS 内存中**，零 `localStorage` / `sessionStorage` / Cookie 写入，不经过本项目服务器记录，点击清除或刷新页面即刻销毁。

---

## 社交分享 / Social Sharing

在场景 05 底部支持多渠道分享：
- **纯前端 Canvas PNG 海报下载**（`生成分享海报 (PNG)`）
- **系统原生分享**（`navigator.share`）
- **微博 / X (Twitter)** 快捷分享
- **微信 / 小红书** 分享引导弹窗与复制链接

---

## SEO & GEO 优化

- `app/index.html`：双语 `<title>`、`description`、`keywords`、`canonical`、`hreflang`、完整 Open Graph / Twitter Card 及 Schema.org `@graph` JSON-LD（`WebSite` / `Museum` / `FAQPage`）。
- `app/public/robots.txt`：对搜索引擎及主流 AI 检索爬虫友好开放，并指向 Sitemap。
- `app/public/sitemap.xml`：标准站点地图（`https://awakening.mangofolio.com/`）。
- `app/public/llms.txt`：面向大语言模型与 AI 搜索的结构化双语馆藏说明。

---

## 参与共创问题墙 / Contributing Questions

欢迎通过 [GitHub Issues](https://github.com/lj22503/women-awakening-museum/issues) 提交你最想问先驱的人生纠结：
1. 在 Issue 中写明问题（中文/英文）、年龄段（`20s / 30s / 40s / 50+`）与背景标签。
2. 审核合并后将并入 `app/src/data/questions.ts`，在问题墙中与所有访客共鸣。

---

## 技术栈与本地开发 / Tech Stack & Local Development

- **前端**：React + TypeScript + Vite
- **部署**：Vercel（静态构建 + 可选 Serverless Function `app/api/docent.ts`）

```bash
cd app
npm install
npm run dev
```

构建生产包：

```bash
cd app
npm run build
```

---

## Vercel 部署配置（Option A）

仓库根目录 `vercel.json` 已与 `Root Directory = app` 对齐：

| 配置项 | 值 |
| :--- | :--- |
| **Root Directory** | `app` |
| **Install Command** | `npm install` |
| **Build Command** | `npm run build` |
| **Output Directory** | `dist` |

可选环境变量（仅当你希望主动开放服务端导览接口时配置）：
- `ENABLE_SERVER_DOCENT=true`
- `GEMINI_API_KEY=<your-gemini-api-key>`

---

## License

本项目采用 [MIT License](./LICENSE) 开源。
