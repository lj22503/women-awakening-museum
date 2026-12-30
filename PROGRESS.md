# women-awakening-museum 进展记录

## 2026-12-30 · site-fix 每日巡检：P1 `crawl`

- 线上地址：`https://awakening.mangofolio.com`；本地仓库：`D:\Claudework\women-awakening-museum`；基线 HEAD `737726b`。
- 体检：14 分 / 2/14，P0 1（`legal`）、P1 7、P2 4。行动台 5196 未启动，使用 `indie-ai-kit/src/kit/retrofit.ts` 同一规则模块。
- 一次只修一项：`crawl`（爬虫入口不完整）。新增 `app/public/robots.txt`（允许全部爬虫并指向 sitemap）与 `app/public/sitemap.xml`（仅列真实公开的首页 `https://awakening.mangofolio.com/`）。
- 验证：`npm run build`（`tsc -b && vite build`）通过；本地预览 `/`、`/robots.txt`、`/sitemap.xml` 均 200。旧 `app/dist` 因沙箱批量删除守卫移至临时区，未影响仓库。
- 2026-12-30 用户确认部署：本地 commit `da73433` 已 push origin main，GitHub Pages 工作流 `52664879421` success；线上 `/robots.txt` 与 `/sitemap.xml` 均 200；同一规则模块复查 **14→21 分、2/14→3/14，`fixed=[crawl]`、`added=[]`**（首次复查遇 CDN 缓存延迟，二次通过）。终态 neat-freak 见 `.neat-freak/reports/women-awakening-museum-2026-12-30-crawl-final.md`。
- 本轮排除/闸门记录见 `data/site-patrol/2026-12-30-women-awakening-museum.md`（indie-ai-kit 侧）与 `.neat-freak/reports/women-awakening-museum-2026-12-30-crawl-fix.md`。

## 2026-12-30 · 下一项 P0 `legal`（已部署闭环）

- 用户确认运营主体「燃冰」、邮箱 `lj22503@qq.com`，不换项目继续推进。
- 新增 `app/public/terms/index.html` 与 `app/public/privacy/index.html`（沿用 DESIGN.md 深色 + 香槟金体系，内联样式独立成页）；`Footer.tsx` 补「用户协议 · 隐私政策」入口；`sitemap.xml` 1→3 URL。
- 内容按本站事实写：公益免费、无账号与收款、localStorage 两项键名（`daily-checkin`、`mbtiType`）、当前 GitHub Pages 托管、Vercel Analytics 仅按域名条件预留且线上未生效；MIT 开源与 GitHub 仓库链接。
- `npm run build` 与本地预览 5 路径全 200；neat-freak 落地版报告已写；本地 commit `77ca9c7`。
- 2026-12-30 用户确认部署并裁定「`contact` 不统一」「平台以线上为准」：`77ca9c7` 已 push origin main，GitHub Pages 工作流 `52669790600` success；线上 `/terms/`、`/privacy/`、`/robots.txt`、`/sitemap.xml` 均 200，两页命中运营者、邮箱与本地存储键名；同一规则模块复查 **14→29 分、2/14→4/14，`fixed=[legal, crawl]`、`added=[]`**，P0 清零。终态 neat-freak 见 `.neat-freak/reports/women-awakening-museum-2026-12-30-legal-final.md`。
- 先前裁定保留的现状已由 2026-12-30 后续新裁定更新：见下一节 `contact` 与 README 校准。

## 2026-12-30 · 下一项 P1 `contact`（邮箱统一 + README 口径校准）

- 用户新裁定：邮箱统一为 `lj22503@qq.com`；README 按线上 GitHub Pages 更新；push；之后继续本项目 P1/P2。
- `Footer.tsx` 的 `mailto` 与显示文字由 `lj22503@gmail.com` 改为 `lj22503@qq.com`；新增独立静态 `app/public/contact/index.html`（沿用法律页深色 + 香槟金风格，写明运营者燃冰、邮箱、微信 `lj22503`、GitHub 仓库与公益免费口径）；`sitemap.xml` 3→4 URL。
- README「部署方案」改为以线上 GitHub Pages + 自定义域名为正式通道，Vercel 标为历史/备用配置（与线上 `Server: GitHub.com` 一致）。
- `npm run build` 通过（1m38s）；`vite preview` 6 路径全 200，联系页命中邮箱、运营者、微信与 canonical；`app/dist/assets` 打包后仅含 `mailto:lj22503@qq.com`。neat-freak 落地版报告见 `.neat-freak/reports/women-awakening-museum-2026-12-30-contact-fix.md`。
- 已 push origin main（commit `cf08b58`），GitHub Pages 工作流 `52672136278` success；线上 `/contact/`、`/sitemap.xml` 200；同一规则模块复查 **14→36 分、2/14→5/14、`fixed=[legal, crawl, contact]`、`added=[]`**。终态 neat-freak 见 `.neat-freak/reports/women-awakening-museum-2026-12-30-contact-final.md`。

## 2026-12-30 · 下一项 P1 `geo`（AI 搜索入口）

- 新增 `app/public/llms.txt`（1452 B，站点定位、运营者燃冰、邮箱 `lj22503@qq.com`、GitHub 仓库与 4 条真实公开页面链接及内容边界）；`app/index.html` `<head>` 增 WebSite JSON-LD（publisher 为 Person「燃冰」）。`robots.txt` 已允许全部爬虫，未改动。
- JSON-LD 解析通过；`npm run build` 49.20s 通过，`dist/llms.txt` 与 `dist/index.html` 的 `application/ld+json` 均到位；neat-freak 落地版见 `.neat-freak/reports/women-awakening-museum-2026-12-30-geo-fix.md`。
- 已 push origin main（commit `772d259`），GitHub Pages 工作流 `52672712603` success；线上 `/llms.txt` 200（1452 B）、首页 JSON-LD 命中；同一规则模块复查 **14→43 分、2/14→6/14、`fixed=[legal, crawl, geo, contact]`、`added=[]`**。终态 neat-freak 见 `.neat-freak/reports/women-awakening-museum-2026-12-30-geo-final.md`。

## 2026-12-30 · 下一项 P2 `canonical`

- `app/index.html` `<head>` 补 `<link rel="canonical" href="https://awakening.mangofolio.com/" />`，与 `/terms/`、`/privacy/`、`/contact/` 口径一致。
- `npm run build` 22.43s 通过，`dist/index.html` 命中 canonical；neat-freak 落地版见 `.neat-freak/reports/women-awakening-museum-2026-12-30-canonical-fix.md`。
- 已 push origin main（commit `2e39c5a`，同时同步 `fd350be`、`53df5fc` 两份文档 commit），GitHub Pages 工作流 `52673134063` success；线上首页 canonical 命中；同一规则模块复查 **14→50 分、2/14→7/14、`fixed=[legal, crawl, geo, contact, canonical]`、`added=[]`**，今日累计闭环 5 项、P0 清零。终态 neat-freak 见 `.neat-freak/reports/women-awakening-museum-2026-12-30-canonical-final.md`。
- 剩余 7 项：`spa`（超「不重建整站」边界）、`domain`（DNS/平台层，按「以线上为准」不动）、`refund`/`money-path`/`analytics`/`retention`/`content`（商业、统计与运营口径闸门，等待本人裁定；详见终态 neat-freak 报告第五节）。
