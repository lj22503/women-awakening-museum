# women-awakening-museum 进展记录

## 2026-12-30 · site-fix 每日巡检：P1 `crawl`

- 线上地址：`https://awakening.mangofolio.com`；本地仓库：`D:\Claudework\women-awakening-museum`；基线 HEAD `737726b`。
- 体检：14 分 / 2/14，P0 1（`legal`）、P1 7、P2 4。行动台 5196 未启动，使用 `indie-ai-kit/src/kit/retrofit.ts` 同一规则模块。
- 一次只修一项：`crawl`（爬虫入口不完整）。新增 `app/public/robots.txt`（允许全部爬虫并指向 sitemap）与 `app/public/sitemap.xml`（仅列真实公开的首页 `https://awakening.mangofolio.com/`）。
- 验证：`npm run build`（`tsc -b && vite build`）通过；本地预览 `/`、`/robots.txt`、`/sitemap.xml` 均 200。旧 `app/dist` 因沙箱批量删除守卫移至临时区，未影响仓库。
- 2026-12-30 用户确认部署：本地 commit `da73433` 已 push origin main，GitHub Pages 工作流 `52664879421` success；线上 `/robots.txt` 与 `/sitemap.xml` 均 200；同一规则模块复查 **14→21 分、2/14→3/14，`fixed=[crawl]`、`added=[]`**（首次复查遇 CDN 缓存延迟，二次通过）。终态 neat-freak 见 `.neat-freak/reports/women-awakening-museum-2026-12-30-crawl-final.md`。
- 本轮排除/闸门记录见 `data/site-patrol/2026-12-30-women-awakening-museum.md`（indie-ai-kit 侧）与 `.neat-freak/reports/women-awakening-museum-2026-12-30-crawl-fix.md`。
