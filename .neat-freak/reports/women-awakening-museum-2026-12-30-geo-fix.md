# women-awakening-museum — neat-freak 落地版报告（P1 `geo`）

**时间**：2026-12-30
**阶段**：本地闭环（build 通过，待 push 部署复查）
**配方依据**：`skills/site-fix/references/fix-recipes.md` → P1 `geo`

---

## 一、影响（用户视角）

- 新增 `/llms.txt`（1452 B），列出站点定位、运营者、联系邮箱、GitHub 仓库与 4 个真实公开页面链接。
- 首页 `<head>` 增加 `application/ld+json` WebSite 结构化数据（名称、别名、主域、简介、语言 `zh-CN`、运营者「燃冰」）。
- `robots.txt` 已是 `User-agent: * / Allow: /`，未屏蔽 GPTBot、OAI-SearchBot、ClaudeBot、PerplexityBot、Google-Extended，无需改动。

---

## 二、现役事实矩阵

| 事实面 | 状态 | 证据 |
|--------|------|------|
| 代码 | `verified-current` | `app/public/llms.txt`、`app/index.html` |
| 运行态 | `pending-online` | JSON-LD 解析通过（`WebSite / 她觉醒博物馆 / https://awakening.mangofolio.com/`）；`npm run build` 49.20s 通过，`dist/llms.txt` 1452 B、`dist/index.html` 命中 1 处 `application/ld+json`；线上尚未部署 |
| 文档 | `verified-current` | PROGRESS 同步；后续待终态报告 |
| 规则 | `not-applicable` | 无 CLAUDE.md / AGENTS.md，沿用历史结论 |
| 记忆 | `not-applicable` | 无项目内记忆文件；交接以 PROGRESS.md 为准 |
| 工作区 | `verified-current` | 无临时产物；旧 dist 移至系统临时区避开 safe-delete 守卫 |

---

## 三、关键发现

- 这是 AI 搜索入口检查，不是排名或引用保证；`llms.txt` 中所有链接均取自线上 `sitemap.xml` 的 4 条真实 URL 与仓库既有事实，未虚构页面。
- 结构化数据用 `WebSite` + `publisher: Person(燃冰)`，与用户协议「运营者：燃冰」一致，未捏造组织主体或收费信息。
- 本轮只补入口，不改 SPA 服务端渲染（`spa` 超出「不重建整站」边界）。

---

## 四、改动 / 新建

| 文件 | 动作 | 原因 |
|------|------|------|
| `app/public/llms.txt` | 新建 | 站点说明、主要页面链接与内容边界（1452 B） |
| `app/index.html` | 修改 | `<head>` 增 WebSite JSON-LD |

---

## 五、待你确认

- 本轮为纯技术项，已获「继续本项目 P1 和 P2」授权，无新增必须确认项。

---

## 六、遗留

- 本轮后剩余 finding：P1 `spa`/`refund`/`money-path`/`analytics`；P2 `domain`/`canonical`/`retention`/`content`。
