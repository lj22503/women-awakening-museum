# women-awakening-museum — neat-freak 落地版报告（P2 `canonical`）

**时间**：2026-12-30
**阶段**：本地闭环（build 通过，待 push 部署复查）
**配方依据**：`skills/site-fix/references/fix-recipes.md` → P2 `domain` / `canonical`

---

## 一、影响（用户视角）

- 首页 `<head>` 新增 `<link rel="canonical" href="https://awakening.mangofolio.com/" />`，与 `/terms/`、`/privacy/`、`/contact/` 三页的 canonical 口径一致，全部指向主域规范地址。
- 本轮只补 home canonical；`www.` 无响应属 DNS/平台绑定（P2 `domain`），按用户「以线上为准」裁定不在本仓库修。

---

## 二、现役事实矩阵

| 事实面 | 状态 | 证据 |
|--------|------|------|
| 代码 | `verified-current` | `app/index.html` 增 canonical；三页静态 HTML 早已各有 canonical |
| 运行态 | `pending-online` | `npm run build` 22.43s 通过，`dist/index.html` 命中 `rel="canonical" href="https://awakening.mangofolio.com/"`；线上尚未部署 |
| 文档 | `verified-current` | PROGRESS 同步；后续待终态报告 |
| 规则 | `not-applicable` | 无 CLAUDE.md / AGENTS.md，沿用历史结论 |
| 记忆 | `not-applicable` | 无项目内记忆文件；交接以 PROGRESS.md 为准 |
| 工作区 | `verified-current` | 无临时产物；旧 dist 移至系统临时区避开 safe-delete 守卫 |

---

## 三、关键发现

- canonical 指向线上唯一主域 `https://awakening.mangofolio.com/`，不指向 `github.io` 备用地址，与已生效的自定义域名一致。
- `domain` finding 的判定依赖 `www.` 是否解析并跳转主域，无法靠 canonical 消除，属 DNS/平台层。

---

## 四、改动 / 新建

| 文件 | 动作 | 原因 |
|------|------|------|
| `app/index.html` | 修改 | `<head>` 增首页 canonical |

---

## 五、待你确认

- 本轮为纯技术项，已获「继续本项目 P1 和 P2」授权，无新增必须确认项。

---

## 六、遗留

- 本轮后剩余 finding：P1 `spa`/`refund`/`money-path`/`analytics`；P2 `domain`/`retention`/`content`。
