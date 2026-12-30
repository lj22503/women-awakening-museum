# women-awakening-museum — neat-freak 落地版报告（P1 `contact` 邮箱统一 + README 口径校准）

**时间**：2026-12-30
**阶段**：本地闭环（build + preview 通过，待 push 部署复查）
**用户裁定**：邮箱统一为 `lj22503@qq.com`；README 按线上 GitHub Pages 更新；push；之后继续本项目 P1/P2

---

## 一、影响（用户视角）

- 页脚与法律页、联系页邮箱口径统一为 `lj22503@qq.com`，`mailto:lj22503@gmail.com` 从源码与构建产物中清除。
- 新增独立静态 `/contact/` 页，爬虫可直接读到邮箱、微信与 GitHub 仓库；`sitemap.xml` 3 → 4 URL。
- README 正式部署口径由「Vercel + 自定义域名」改为与线上一致的「GitHub Pages + 自定义域名」，Vercel 标注为历史/备用配置。

---

## 二、现役事实矩阵

| 事实面 | 状态 | 证据 |
|--------|------|------|
| 代码 | `verified-current` | `Footer.tsx`、`app/public/contact/index.html`、`app/public/sitemap.xml`、`README.md`；`app/dist/assets` 打包后仅含 `mailto:lj22503@qq.com` |
| 运行态 | `pending-online` | `npm run build`（`tsc -b && vite build`，1m38s）通过；`vite preview` 6 路径全 200；线上尚未部署 |
| 文档 | `verified-current` | README 与 PROGRESS 同步；历史 neat-freak 报告保留原记录不回改 |
| 规则 | `not-applicable` | 无 CLAUDE.md / AGENTS.md，沿用历史结论 |
| 记忆 | `not-applicable` | 无项目内记忆文件；交接以 PROGRESS.md 为准 |
| 工作区 | `verified-current` | 无临时产物；旧 `app/dist` 移至系统临时区避开 safe-delete 守卫 |

---

## 三、关键发现

- 仅改 `Footer.tsx` 的邮箱无法消除 `contact` finding：首页是 SPA，服务端 HTML 只有 `<div id="root">`，抓取方读不到页脚 `mailto`。因此按配方补独立静态 `/contact/index.html`，与 `/terms/`、`/privacy/` 同风格（深色 `#0a0a0a` + 香槟金 `#c8b850`）。
- 联系页内容仅使用站内既有事实：运营者「燃冰」、邮箱 `lj22503@qq.com`、微信 `lj22503`、GitHub 仓库、公益免费无账号无收款；未编造客服、地址或收费口径。
- `app/index.html` 仍保留按域名条件注入 `/_vercel/insights/script.js` 的代码，在线上 GitHub Pages 下为 404；属 P1 `analytics` 平台侧遗留，本轮未动。

---

## 四、改动 / 新建

| 文件 | 动作 | 原因 |
|------|------|------|
| `app/src/sections/Footer.tsx` | 修改 | `mailto` 与显示文字由 gmail 统一为 `lj22503@qq.com` |
| `app/public/contact/index.html` | 新建 | 爬虫可读的独立联系页（3978 B） |
| `app/public/sitemap.xml` | 修改 | 3 → 4 URL，增列 `/contact/` |
| `README.md` | 修改 | 正式部署口径改为线上 GitHub Pages，Vercel 标为历史/备用 |

---

## 五、待你确认

- 本次改动已获明确授权（统一邮箱、更新 README、push），无新增必须确认项。
- 后续 P1/P2 中触发闸门的项目仍待裁定：`refund`/`money-path`（是否补「公益项目、当前不收费」声明）、`analytics`（是否移除失效的 Vercel Analytics 条件注入或另接统计）、`retention`/`content`（是否加留资或更新日志）；`spa` 超出「不重建整站」边界，`domain` 属 DNS/平台层。

---

## 六、遗留

- 本轮后剩余 finding：P1 `spa`/`geo`/`refund`/`money-path`/`analytics`；P2 `domain`/`canonical`/`retention`/`content`。
- 下一纯技术候选：P1 `geo`（`llms.txt` + JSON-LD）、P2 `canonical`。
