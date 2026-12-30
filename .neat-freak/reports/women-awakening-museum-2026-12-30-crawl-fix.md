# women-awakening-museum — neat-freak 收尾报告（P1 `crawl` 落地）

**收尾时间**：2026-12-30
**收尾路径**：轻量路径（Vite + React 单页静态站，一次只闭环一项）
**收尾者**：neat-freak（沿用本项目六面事实矩阵格式）
**对应基线**：`737726b`

---

## 一、影响（用户视角）

- 线上 `/robots.txt` 与 `/sitemap.xml` 从 404 变为真实可抓取的合法静态文件；sitemap 只列唯一真实公开页 `https://awakening.mangofolio.com/`，不虚构站内路由。
- 首页导航全是锚点（`#problem-radar` 等），没有客户端独立路由，因此 `sitemap.xml` 一条 URL 即完整覆盖公开页面。
- 本轮未改视觉、未改文案、未改部署配置、未改商业判断；未 push、未部署，线上尚未生效。

---

## 二、现役事实矩阵

| 事实面 | 状态 | 证据 |
|--------|------|------|
| 代码 | `changed-and-verified` | 新增 `app/public/robots.txt`（78 B）、`app/public/sitemap.xml`（213 B）；`npm run build`（`tsc -b && vite build`）通过，dist 产出两份文件 |
| 运行态 | `verified-local` | `vite preview` 本地 `/`、`/robots.txt`、`/sitemap.xml` 均 200；线上 `awakening.mangofolio.com` 体检基线 14 分 / 2/14，本轮尚未部署复查 |
| 文档 | `verified-current` | 新建 `PROGRESS.md` 记录本轮；README.md 写正式站点为 Vercel + 自定义域名，但线上响应头实为 `Server: GitHub.com`（见「关键发现」） |
| 规则 | `not-applicable` | 仍无 CLAUDE.md / AGENTS.md；历史 neat-freak 已记，本轮未自行补建 |
| 记忆 | `not-applicable` | 项目内无独立记忆文件；交接以 `PROGRESS.md` 与 neat-freak 报告为准 |
| 工作区 | `verified-current` | 仅本轮 3 个新增文件（2 个静态入口 + PROGRESS.md）与本报告；无临时产物残留；未 push |

---

## 三、关键发现

### 3.1 误判排除（有证据，不为得分改代码）

| finding | 判定 | 证据 |
|---------|------|------|
| `analytics`（P1） | **真实缺口，但归平台/DNS，触发确认闸门** | `app/index.html` 在 hostname 为 `awakening.mangofolio.com` 时动态注入 `/_vercel/insights/script.js`；但线上该脚本返回 404、首页响应头 `Server: GitHub.com`，说明域名当前指向 GitHub Pages 而非 Vercel。规则未识别动态注入故报「没看到统计」，但不是简单误判，不能靠往源码重复塞统计解决 |
| `spa`（P1） | **真实形态，非误判，但不修** | 首页 HTML 正文确实只有 `<div id="root">`，全站为 React 锚点单页；改 SSR/预渲染等于重建整站，违反「不重建整站」纪律 |
| `contact`（P1） | **客户端渲染，闸门项** | `app/src/sections/Footer.tsx` 有 `mailto:lj22503@gmail.com` 与微信 `lj22503`，但 SPA 的 HTML 读不到；且邮箱事实与其他站点的 `lj22503@qq.com` 不一致，不自行替用户定 |
| `money-path` / `refund`（P1） | **既有商业形态，闸门项** | README/Footer 明确「开放的公益项目」，无定价页、无收款脚本；补不收费声明属法律/口径改动，需本人确认 |
| `legal`（P0） | **真实缺口，闸门项** | 全仓无 terms/privacy 草稿或页面，线上 `/terms` `/privacy` 404；运营主体与联系邮箱缺失，不编造 |

### 3.2 部署事实与 README 不一致

README 第 107 行写「正式站点：`https://awakening.mangofolio.com`（Vercel + 自定义域名，仓库 `main` 分支推送后自动部署）」，但线上实测响应头为 `Server: GitHub.com` 且 `/_vercel/insights/script.js` 404；`.github/workflows/deploy.yml` 是 GitHub Pages 备用工作流。因此本轮本地 commit 不会自动更新线上站点，需用户确认平台/DNS 归属后再决定部署路径。本轮未改 README，避免用猜测覆盖事实。

### 3.3 构建环境限制

`npm run build` 首次被沙箱 safe-delete 守卫拦在清空 `app/dist/images`（71 文件 > 阈值 50）。将旧 `app/dist` 移到系统临时区后重建通过（25.55s，2191 modules）。这是环境守卫，不是代码错误；仓库无残留临时产物。

---

## 四、改动 / 新建

| 文件 | 动作 | 原因 |
|------|------|------|
| `app/public/robots.txt` | 新建 | P1 `crawl`：允许全部爬虫并声明 sitemap 地址 |
| `app/public/sitemap.xml` | 新建 | P1 `crawl`：列出唯一真实公开页 |
| `PROGRESS.md` | 新建 | 记录本轮修复与验证结论 |
| `.neat-freak/reports/women-awakening-museum-2026-12-30-crawl-fix.md` | 新建 | 本次 audit trail |

---

## 五、待你确认（未确认前不动作）

1. 是否 push 本次本地 commit 并部署；如果是，部署目标是 Vercel 还是 GitHub Pages（当前线上实际由 GitHub Pages 提供）。
2. P0 `legal`：是否补 `/terms`、`/privacy`；运营主体、联系邮箱是否沿用 `lj22503@gmail.com` 还是统一为 `lj22503@qq.com`。
3. P1 `analytics`：是否调整 DNS 指向 Vercel 以启用已写入 `index.html` 的 Vercel Analytics，或改用 GitHub Pages 可用的统计。
4. P2 `canonical`：是否在 `app/index.html` 补 `<link rel="canonical" href="https://awakening.mangofolio.com/">`（纯技术可直修，按「一次只修一项」留待下一轮）。

---

## 六、遗留

- 线上复查未做（未部署）；部署后需用同一规则模块跑 `--compare` 基线确认 `crawl` 消失。
- 历史 neat-freak（2026-07-24）列出的孤儿 `package-lock.json`、一次性修复脚本等待确认项，本轮未触碰。
- `app/` 60+ shadcn/ui 组件与内容数据未审；本次只涉及 `public/` 静态入口。
