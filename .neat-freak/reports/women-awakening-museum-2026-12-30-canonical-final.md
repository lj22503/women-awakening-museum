# women-awakening-museum — neat-freak 终态报告（P2 `canonical` 已闭环）

**时间**：2026-12-30
**阶段**：部署后终态核对（六面事实矩阵）
**对应 commit**：`2e39c5a`（已 push origin main，同时同步 `fd350be`、`53df5fc` 两份文档 commit）

---

## 一、影响（用户视角）

- 线上首页命中 `rel="canonical" href="https://awakening.mangofolio.com/"`，与 `/terms/`、`/privacy/`、`/contact/` 统一。
- 同一规则模块复查：**14 → 50 分，2/14 → 7/14，`fixed=[legal, crawl, geo, contact, canonical]`、`added=[]`**；今日累计闭环 5 项，P0 清零。

---

## 二、现役事实矩阵

| 事实面 | 状态 | 证据 |
|--------|------|------|
| 代码 | `verified-current` | `app/index.html` canonical、`app/public/llms.txt`、`app/public/contact/index.html`、`app/public/terms/index.html`、`app/public/privacy/index.html`、`app/public/robots.txt`、`app/public/sitemap.xml`、`Footer.tsx`、`README.md` 均在 origin/main |
| 运行态 | `verified-current` | GitHub Pages 工作流 `52673134063` success；线上首页 canonical 命中；复查 50 分 / 7/14 |
| 文档 | `verified-current` | README 与 PROGRESS 已同步；5 项均有落地版与终态 neat-freak 报告 |
| 规则 | `not-applicable` | 无 CLAUDE.md / AGENTS.md，沿用历史结论 |
| 记忆 | `not-applicable` | 无项目内记忆文件；交接以 PROGRESS.md 为准 |
| 工作区 | `verified-current` | 工作区干净；旧 dist 备份均在系统临时区，仓库无临时产物 |

---

## 三、关键发现

- 本轮逐项闭环顺序：`crawl` → `legal` → `contact` + README 口径校准 → `geo` → `canonical`，每项各自 build、commit、push、线上复查与终态核对，未批量混改。
- 体检是规则初判，50/14 项通过不代表搜索引擎评级或过审保证。
- 剩余 7 项中仅 `spa` 超出「不重建整站」边界、`domain` 属 DNS/平台层；其余 5 项触发商业/运营/统计口径闸门，需本人裁定。

---

## 四、改动 / 新建

| 文件 | 动作 | 原因 |
|------|------|------|
| `.neat-freak/reports/women-awakening-museum-2026-12-30-canonical-final.md` | 新建 | 部署后终态证据 |
| `PROGRESS.md` | 更新 | 补记推送、部署与线上复查结论 |

---

## 五、待你确认（闸门项，改前证据 → 拟改文件 → 验法 → 要你定什么）

1. **P1 `refund` / `money-path`**
   - 证据：线上无 `/refund`、`/pricing`、`/plans` 与收款脚本；`terms/index.html` §2 已写「当前免费开放，不设注册、登录、付费订阅或在线收款，因此不产生订单与退款事项」。
   - 拟改：新增 `app/public/refund/index.html`（独立写明「当前不收费、无订单与退款事项，如未来收费另行公布」），互链条款/隐私并加 sitemap；`money-path` 不建定价页与 checkout。
   - 验法：build + 线上 `/refund/` 200 + 同规则复查 `refund` 消失。
   - **要你定**：是否同意把「当前不收费」单独成页作为退款页（涉及收费/退款权益口径），以及是否明确本站长期不建定价页与收款入口。
2. **P1 `analytics`**
   - 证据：`app/index.html` 按 `awakening.mangofolio.com` 或 `.vercel.app` 条件注入 `/_vercel/insights/script.js`，线上 GitHub Pages 下该脚本 404；隐私政策已照实记录此状态。
   - 拟改：A 删除失效条件注入并同步隐私政策表述；B 另接 cookieless 统计并同步隐私政策。
   - **要你定**：选 A 还是 B；若选 B，统计平台与授权方式由你提供，不在代码里硬编码密钥。
3. **P2 `retention` / `content`**
   - 证据：无邮箱输入/登录入口，无 `/blog`、`/docs`、`/changelog`。
   - 拟改：`content` 成本最低为新增 `app/public/changelog/index.html` + sitemap；`retention` 需先明确是否收集邮箱。
   - **要你定**：是否新增 `/changelog` 更新日志；是否需要留资入口（与「免费公益、无账号」口径是否冲突）。
4. **不修项**：P1 `spa`（改 SSR/预渲染等于重建整站）、P2 `domain`（`www.` 无响应属 DNS/平台绑定，按「以线上为准」不处理）。

---

## 六、遗留

- 剩余 finding：P1 `spa`/`refund`/`money-path`/`analytics`；P2 `domain`/`retention`/`content`。
