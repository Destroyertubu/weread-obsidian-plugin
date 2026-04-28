# 微信读书 → Obsidian Chrome 插件开发方案（2026 版）

> 编写日期：2026‑04‑24  研究目标：产出一个可直接落地的 Chrome 扩展开发流程方案，实现将微信读书（weread.qq.com）的**划线/标注、想法/笔记、书评、读书时长、整本书章节结构**完整导出到 Obsidian。

---

## 0. 直接结论（TL;DR）

- **技术选型**：**WXT + TypeScript + Vue/React + Tailwind**，Manifest V3，UI 以 Popup + Options 为主；使用 background service worker 调用 `https://i.weread.qq.com/*` 与 `https://weread.qq.com/*` 的官方接口，用户登录态复用浏览器中已登录的 Cookie（`wr_vid`、`wr_skey` 等）。这是目前（2026 年）开发体验与维护活跃度最好的路径，WXT 在 2026 年 4 月仍处于每月数十次 commit 的活跃维护状态 [Source](https://github.com/wxt-dev)。
- **数据通路**：复用微信读书网页版已有的 REST 接口（`/web/book/bookmarklist`、`/web/review/list`、`/web/book/chapterInfos`、`/web/user/notebooks`、`/shelf/sync`、`/readdetail` 等），这些接口**无额外签名**，仅依赖 Cookie 认证，已被多个开源项目长期验证 [Source](https://github.com/zhaohongxuan/obsidian-weread-plugin/blob/main/docs/weread-api.md) [Source](https://icode.best/i/65888542794598)。
- **导出方式推荐**：**"本地文件下载（.md 或 .zip）为主 + 可选 Obsidian Local REST API 直写"为辅**，原因是 Advanced URI 写入受 URI 长度限制、不适合批量几百本书。
- **核心风险**：微信读书 2023 年底起加强反爬并对高频接口调用实施 5 天 → 永久封号 [Source](https://github.com/Higurashi-kagome/wereader/issues/112) [Source](https://zhuanlan.zhihu.com/p/689265732)。方案必须**低频 + 串行 + 模拟人类节奏**，并在 UI 中向用户明示风险。
- **分阶段路线**：MVP → 稳定版 → 增量同步 + REST 直写 → 多端/多账号支持。

---

## 1. 微信读书网页版技术架构调研

### 1.1 前端架构
微信读书网页版 `weread.qq.com` 是一个 SPA，阅读器页面采用 canvas 渲染正文以阻止选中复制（部分爬虫项目曾以此为由走 OCR/screenshot 方案），但**笔记、划线、章节、书架、阅读时长等元数据接口是标准的 JSON REST**，前端通过 axios/fetch 从 `https://i.weread.qq.com` 与 `https://weread.qq.com/web/*` 拉取 [Source](https://blog.csdn.net/paycho/article/details/132796745)。

读书正文上报接口 `/web/book/read` 带有加密 payload（含 `s`、`sg` 等签名字段），涉及 appId、时间戳与内容指纹 [Source](https://weread.gh.yycc.dev/)，用于阅读时长刷量对抗；但导出笔记/书评/章节结构**完全不需要**触碰这个加密接口。

### 1.2 关键 API 接口清单（经开源项目与社区验证）

| 用途 | 方法 | URL |
|---|---|---|
| 获取有笔记的书籍列表（书架 Notebook） | GET | `https://i.weread.qq.com/user/notebooks` [Source](https://github.com/zhaohongxuan/obsidian-weread-plugin/blob/main/docs/weread-api.md) |
| 获取全部书架 | GET | `https://i.weread.qq.com/shelf/sync?userVid={vid}&synckey=0&lectureSynckey=0` [Source](https://github.com/zhaohongxuan/obsidian-weread-plugin/blob/main/docs/weread-api.md) |
| 获取书籍详情（作者、封面、ISBN、出版社、简介） | GET | `https://i.weread.qq.com/book/info?bookId={id}` [Source](https://github.com/zhaohongxuan/obsidian-weread-plugin/blob/main/docs/weread-api.md) |
| 获取章节结构 | GET | `https://i.weread.qq.com/book/chapterInfos`（POST 带 bookIds 也可），部分项目使用 `/web/book/chapterInfos/` [Source](https://blog.csdn.net/Arry_Lee/article/details/101141420) |
| 获取个人划线 | GET | `https://i.weread.qq.com/book/bookmarklist?bookId={id}` [Source](https://icode.best/i/65888542794598) |
| 获取个人想法/书评（review） | GET | `https://i.weread.qq.com/review/list?bookId={id}&listType=11&mine=1&synckey=0&listMode=0` [Source](https://icode.best/i/65888542794598) |
| 获取热门划线 | GET | `https://i.weread.qq.com/book/bestbookmarks?bookId={id}` [Source](https://icode.best/i/65888542794598) |
| 阅读时长/阅读详情 | GET | `https://weread.qq.com/web/readdetail` 及 `/readdata/summary`（社区用于热力图）[Source](https://github.com/ZiGmaX809/Weread_ReadTime_Heatmap) |
| 刷新 Cookie | HEAD/GET | `https://weread.qq.com/`（返回 `Set-Cookie: wr_skey=…`）[Source](https://zhaohongxuan.github.io/2022/05/16/how-to-relong-cookies-in-weread/) |

响应字段要点：`bookmarklist` 返回 `{ chapters:[{chapterUid,title,level}], updated:[{bookmarkId,chapterUid,markText,range,createTime,style,colorStyle,type}] }` [Source](https://www.cnblogs.com/cloudbird/p/12683546.html)；`review/list` 返回每条想法及其对应的 `abstract`（被评论段落）。

### 1.3 身份认证机制
- 登录态完全由 Cookie 承载，关键字段：`wr_vid`（用户数字 ID）、`wr_skey`（鉴权 token，有效期约 **2 小时** [Source](https://www.ppanda.com/posts/tech/%E5%BE%AE%E4%BF%A1%E8%AF%BB%E4%B9%A6%E4%B8%89%E6%96%B9%E6%8F%92%E4%BB%B6cookie%E5%A4%B1%E6%95%88%E9%97%AE%E9%A2%98%E4%BF%AE%E5%A4%8D/)）、`wr_name`、`wr_gid`、`wr_rt`（refresh token）、`wr_pf`、`wr_avatar` 等。
- **自动续期**：官方浏览器在每次访问首页 `https://weread.qq.com/` 时，服务器通过 `Set-Cookie` 下发新的 `wr_skey`；因此扩展只需在本地 Cookie 过期前触发一次对首页的请求即可保活 [Source](https://zhaohongxuan.github.io/2022/05/16/how-to-relong-cookies-in-weread/)。
- **移动端与 Web 端差异**：2025 年起移动 App 对 i.weread.qq.com 鉴权做了变更，App 端 skey 与 Web Cookie 不再完全通用，但**纯基于浏览器 Cookie 的 Web 接口仍可用** [Source](https://blog.huan99.com/post/20250428191750/)。
- Cookie 总有效期通常 1–3 个月，视是否在其他浏览器登录过（会踢下线）[Source](https://github.com/ZiGmaX809/Weread_ReadTime_Heatmap)。

### 1.4 反爬与封号措施
- 2023 年 12 月起微信读书疑似上线基于行为频率的封禁策略：非浏览器常规 UA、短时间内拉取大量章节或书籍的内容接口，会收到 **警告 → 5 天封禁 → 永久封号** 的阶梯处罚 [Source](https://github.com/Higurashi-kagome/wereader/issues/112) [Source](https://zhuanlan.zhihu.com/p/689265732)。
- 敏感路径：调用 `/web/book/chapter/*`（正文）、短时间拉 >50 本书的 `bookmarklist`、模拟翻页。
- 相对安全路径：笔记/划线/书评/章节目录/书架元数据 接口调用频率较低通常安全，但仍建议 **加 1–3 秒随机延迟**、**每次会话只同步有更新的书**。
- 开源项目 `wrx` 明确在 README 中警告 "**使用该插件在微信读书平台有封号风险，请酌情使用，尽量用小号**" [Source](https://forum.beginner.center/t/topic/1438)。

### 1.5 加密/签名
- **读书导出所需的所有接口均无额外签名**，仅 Cookie 鉴权。arry-lee 在原始逆向过程中也确认，绕过复杂签名的方案就是扫码登录后复用 Cookie [Source](https://blog.csdn.net/Arry_Lee/article/details/101141420)。
- 只有 `/web/book/read`（阅读时长上报）走 payload 签名（字段 `s`、`sg`、`ct`、`ps`、`pc` 等），这**不是导出工具要做的事**；如果希望同步时长，直接读取 `readdetail/summary` 即可 [Source](https://weread.gh.yycc.dev/)。

---

## 2. 现有开源项目参考

### 2.1 Chrome/浏览器扩展类
| 项目 | 特点 | 活跃度 |
|---|---|---|
| **Higurashi-kagome/wereader** | Chrome/Firefox 扩展，支持导出划线、热门标注、想法、书评、目录到 Markdown；用户 742 stars，最新 v5.1.3（2024‑04）[Source](https://github.com/Higurashi-kagome/wereader/releases) | 半活跃，issue 有明确封号警告 [Source](https://github.com/Higurashi-kagome/wereader) |
| **Scar_Qin / WeRead Export** | Chrome 扩展，一键导出笔记为 Markdown，支持马克笔/波浪线/直线/想法区分 [Source](https://www.appinn.com/weread-export-md/) | 小工具，功能简单 |
| **xxhk.org / WeRead to Anki** | 通过 AnkiConnect 把划线做成卡片，Privacy Policy 清晰，是研究 Chrome 扩展合规最好的样本之一 [Source](https://xxhk.org/weread_to_anki_for_chrome_extension_privacypolicies) | 活跃 |

### 2.2 Obsidian 插件类（重要对照）
- **zhaohongxuan/obsidian-weread-plugin**：最成熟的 weread → Obsidian 同步器，1.8k stars；用 Svelte + Webpack + Nunjucks 模板；内置 Cookie 自动刷新、增量同步、自定义 frontmatter、Daily Notes 注入、Dataview 模板 [Source](https://github.com/zhaohongxuan/obsidian-weread-plugin) [Source](https://github.com/zhaohongxuan/obsidian-weread-plugin/blob/main/package.json)。**这是本方案最重要的技术参考**，其 `docs/weread-api.md` 给出了我们需要的全部接口 [Source](https://github.com/zhaohongxuan/obsidian-weread-plugin/blob/main/docs/weread-api.md)。截至 2025‑08 仍在发布（v0.13.0，2025‑08‑15）[Source](https://github.com/zhaohongxuan/obsidian-weread-plugin/actions/workflows/release.yml)，但 2025 年起 Cookie/登录类 issue 激增 [Source](https://github.com/zhaohongxuan/obsidian-weread-plugin/issues/355)；这恰好是 Chrome 扩展方案比 Obsidian 内置插件优越的地方——**Chrome 扩展可直接复用浏览器真实登录态，不需要自己实现扫码登录流程**。
- **onyas/weread-exporter**（Mac 桌面版）：作者因 obsidian-weread-plugin 登录失败而把功能迁到 Mac 桌面，支持增量同步 [Source](https://github.com/onyas/weread-exporter)。

### 2.3 命令行 / Python 项目
- **arry-lee/wereader**：接口逆向的"始祖"项目；核心函数 `get_bookmarklist / get_chapters / get_notebooklist / get_bestbookmarks / get_bookinfo / get_bookshelf` 完全覆盖我们的需求 [Source](https://github.com/arry-lee/wereader)。
- **malinkang/weread2notion-pro**：通过 GitHub Action + Cookie 把笔记、阅读时长、热力图写入 Notion，3.3k stars，维护最活跃（2025‑07 仍在跑 cron）[Source](https://github.com/malinkang/weread2notion-pro/actions)。Action 内部的 `weread note sync` 与 `read time sync` 拆分是很好的模块化样板。
- **funnyzak/weread-bot**：机器人型，提供了 `web/book/read` 的抓包 curl 示例（含 skey/appId/sg/ps/pc 等加密字段），可作"不能做"的反面教材 [Source](https://weread.gh.yycc.dev/)。
- **drunkdream/weread-exporter**：导出为 epub/pdf/mobi，1.6k stars；但据 linux.do 用户反馈 2024 年起触发反爬被封号的案例较多 [Source](https://linux.do/t/topic/91875)。
- **Algebra-FUN/WeReadScan**：Selenium + 正文截图拼 PDF 的方案，会踩反爬 [Source](https://pypi.org/project/WeReadScan/)。
- **ZiGmaX809/Weread_ReadTime_Heatmap**：给出了获取阅读时长做热力图的 Cookie 格式与有效期说明 [Source](https://github.com/ZiGmaX809/Weread_ReadTime_Heatmap)。
- **yixin-zzz/wr_marker**：Node.js 版 CLI，便于本 Chrome 扩展复用其接口封装 [Source](https://github.com/yixin-zzz/wr_marker)。

### 2.4 推荐"站在肩膀上"的项目
1. **接口结构** → 直接参考 `obsidian-weread-plugin` 的 `src/api.ts` + `docs/weread-api.md`。
2. **模板系统** → 复用 Nunjucks 模板思路；也可改用更轻量的 Handlebars。
3. **Dataview 字段设计** → 直接抄 zhaohongxuan 的 `readYear/readingDate/finishedDate/progress/category` 字段体系 [Source](https://zhaohongxuan.github.io/2024/05/31/obsidian-weread-card-overview/)。
4. **风险模型** → 参考 Higurashi-kagome 的 issue #112 防御性加警示 [Source](https://github.com/Higurashi-kagome/wereader/issues/112)。

---

## 3. Chrome 插件开发技术选型

### 3.1 Manifest V3（2026 强制）
- 2026 年 MV3 是唯一选项，MV2 已全面下线 [Source](https://extensionbooster.com/blog/best-chrome-extension-frameworks-compared/)。
- 关键约束：
  - 后台只能是 **service worker**（事件驱动，随时可能被回收；必须在顶层注册监听器）[Source](https://developer.chrome.com/docs/extensions/develop/migrate/to-service-workers)。
  - 禁用 `eval` / `new Function` / 远程代码加载。
  - `webRequestBlocking` 已被移除，若要修改请求头需改用 `declarativeNetRequest` + `modifyHeaders` action（我们需要它来补 Referer/Origin）[Source](https://developer.chrome.com/docs/extensions/develop/migrate/blocking-web-requests)。
  - **Host permissions 走 `host_permissions` 字段**，跨域 fetch 走 background service worker（content script 有同源限制）[Source](https://developer.chrome.com/docs/extensions/develop/concepts/network-requests)。
  - 使用 `chrome.cookies` API 必须同时声明 `cookies` 权限 + 对应域名的 host permission [Source](https://developer.chrome.com/docs/extensions/develop/concepts/declare-permissions)。
  - 2025 年起 Chrome Web Store 强化披露：**manifest 中必须声明每一项权限的理由，并在 Developer Dashboard 的数据处理表单勾选收集的数据类型** [Source](https://www.legalforge.app/blog/privacy-policy-for-chrome-extension) [Source](https://developer.chrome.com/blog/cws-policy-updates-2025)。

### 3.2 脚手架框架对比（2026 年最新状态）
| 框架 | 立场 | 结论 |
|---|---|---|
| **WXT** | Vite 驱动、文件路由、框架无关（React/Vue/Svelte/Solid）、MV2↔MV3 一套代码、HMR 含 content script、自动打包上架 [Source](https://wxt.dev/) | ✅ **推荐**。2026‑04 仍保持近乎每天 commit（wxt 主仓 9.5k stars） [Source](https://github.com/wxt-dev) |
| **Plasmo** | 12.3k stars 但官方与社区普遍认为进入 "maintenance mode"，更新停滞 [Source](https://redreamality.com/blog/the-2025-state-of-browser-extension-frameworks-a-comparative-analysis-of-plasmo-wxt-and-crxjs/) | ⚠️ 不推荐新项目用 |
| **CRXJS** | Vite 插件，HMR 出色，但曾停滞 3 年；2025‑06 才发 2.0，2025‑12 发 2.3，维护不稳定 [Source](https://extensionbooster.com/blog/best-chrome-extension-frameworks-compared/) | ⚠️ 仅适合深度熟悉原生 API 的开发者 |
| 原生 manifest + Vite | 完全自定义，适合极简项目 | 只在极小 MVP 验证时用 |

**最终选型：WXT + TypeScript + Vue 3**（Vue 模板体积比 React 小，体验与 Obsidian-weread-plugin 的 Svelte 理念接近；团队偏好 React 可替换为 React，WXT 两者一等公民 [Source](https://marmelab.com/blog/2025/04/15/browser-extension-form-ai-wxt.html)）。

### 3.3 UI / 构建
- UI：**Vue 3 + UnoCSS 或 TailwindCSS 3**（PNPM）。
- 组件：选择 Naive UI（Vue）或 shadcn/ui（React）；同步进度用表格 + 进度条。
- 构建：**Vite**（WXT 内置，产物比 Plasmo 小约 43% [Source](https://extensionbooster.com/blog/best-chrome-extension-frameworks-compared/)）。
- 图标：用 iconify + lucide。

### 3.4 数据存储
- **设置/模板/最后同步时间戳** → `chrome.storage.local`（同步少量键值；比 `sync` 配额大、速度快）。
- **已同步书籍快照（书 ID → 笔记指纹）** → 建议 **IndexedDB（通过 Dexie）**；单账号若有 500 本书每本 200 条划线，数据量约几 MB，`storage.local` 的 10MB 限制很快打满，IndexedDB 无此压力。
- **导出缓存与临时 Markdown 内容** → 内存即可（Blob）。
- 注意：MV3 service worker 随时被回收，**不要**把状态挂在内存全局变量；统一通过 IndexedDB/Dexie 持久化 [Source](https://playbooks.com/skills/phrazzld/claude-config/extension-toolchain)。

### 3.5 跨域请求 & 登录态访问
三层方案：

1. **最干净**：在 `host_permissions` 中声明 `https://weread.qq.com/*` 和 `https://i.weread.qq.com/*`，然后在 **background service worker** 中直接 `fetch(url, { credentials: 'include' })`。浏览器会自动附带用户在 weread.qq.com 登录产生的 Cookie——这是扩展相比 Obsidian 第三方插件的最大优势：**无需扫码或手动粘贴 Cookie** [Source](https://developer.chrome.com/docs/extensions/develop/concepts/network-requests)。
2. 如果某些接口对 `Origin` / `Referer` 敏感（少数 `/web/*` 路径会检查 Referer），用 `declarativeNetRequest.modifyHeaders` 规则按需改写 [Source](https://developer.chrome.com/docs/extensions/develop/migrate/blocking-web-requests)。
3. 当用户 Cookie 过期时，扩展可以在新标签页静默打开 `https://weread.qq.com/` 触发 `Set-Cookie` 更新，再通过 `chrome.cookies.getAll({ domain: '.qq.com' })` 读取新 `wr_skey`（需要 `cookies` 权限 + 域名 host permission）[Source](https://developer.chrome.com/docs/extensions/develop/concepts/declare-permissions)。

**manifest.json 关键字段（最终形态示意）**：
```jsonc
{
  "manifest_version": 3,
  "name": "微信读书 → Obsidian 导出助手",
  "version": "1.0.0",
  "permissions": ["storage", "downloads", "cookies", "alarms"],
  "host_permissions": [
    "https://weread.qq.com/*",
    "https://i.weread.qq.com/*",
    "http://127.0.0.1/*",   // 若启用 Local REST API
    "https://127.0.0.1/*"
  ],
  "action": { "default_popup": "popup.html" },
  "background": { "service_worker": "background.js", "type": "module" },
  "options_page": "options.html"
}
```

---

## 4. 数据处理与 Obsidian 格式转换

### 4.1 字段映射（建议）
单书一文件（见 4.3）情况下的 frontmatter 建议：
```yaml
---
type: book
bookId: "08232ac0720befa90825d88"
title: "深度工作"
author: "卡尔·纽波特"
translator: "宋伟"
publisher: "江西人民出版社"
isbn: "9787210093213"
cover: "https://cdn.weread.qq.com/weread/cover/xxx.jpg"
category: "心理学/自我成长"
rating: 4.6           # 微信读书公共评分
myRating: 5           # 自己的评分
status: "已读"        # 想读/在读/已读
progress: 100
readingDate: 2025-03-10    # 开始阅读
finishedDate: 2025-04-20   # 读完
readingTime: 14320          # 秒，来自 readdetail
markCount: 87
reviewCount: 12
tags: ["book", "weread", "self-help"]
source: https://weread.qq.com/web/reader/xxxx
lastSyncAt: 2026-04-24T10:00:00+08:00
---
```
字段命名与 Dataview 查询兼容（扁平 YAML，不用嵌套，以避免 Obsidian Properties 不支持嵌套 YAML 的问题 [Source](https://bbbburns.com/blog/2025/07/nested-yaml-frontmatter-for-obsidian-book-notes/)）；命名尽量对齐 `obsidian-weread-plugin` 社区约定，便于复用别人的 Dataview cards [Source](https://zhaohongxuan.github.io/2024/05/31/obsidian-weread-card-overview/)。

### 4.2 正文模板（推荐 Handlebars/Nunjucks）
```md
# {{title}}

![封面]({{cover}})

> {{intro}}

## 📌 书评
{{#if myReview}}
{{myReview.content}}  — {{myReview.createTime}}
{{/if}}

## 🔖 划线与笔记

{{#each chapters}}
### {{this.title}}

{{#each this.marks}}
> {{this.markText}}   <!-- 高亮级别按 style 区分: 直线=普通引用，波浪线=加粗，马克笔=高亮 -->
{{#if this.abstract}}
  💭 **想法**：{{this.abstract}}
{{/if}}

{{/each}}
{{/each}}

---
*本笔记由 WeRead Obsidian Exporter 于 {{lastSyncAt}} 同步*
```
`style` 字段 0=直线、1=波浪线、2=马克笔，参考 WeRead Export 官方说明 [Source](https://www.appinn.com/weread-export-md/)。

### 4.3 单文件 vs 多文件
| 策略 | 优点 | 缺点 | 建议 |
|---|---|---|---|
| **单书一文件**（`/Weread/{书名}.md`） | 简洁，Dataview 汇总方便；`obsidian-weread-plugin` 默认方案 | 一本书笔记特别多时文件很长 | ✅ 默认方案 |
| 多文件（每章一个，或每条笔记一个 block） | 便于双链引用单条划线 | 文件数爆炸；同步成本高 | 可作高级选项 |
| Daily Notes 追加 | 便于按时间回顾 | 无法覆盖式更新 | 作为**附加**输出模式 |

**推荐**：默认 `Weread/{category}/{作者}-{书名}.md`；另可开关把当日新增划线**追加**到 Daily Notes 指定 heading 区间，复刻 obsidian-weread-plugin 的"Daily Notes 区间插入"用法 [Source](https://github.com/zhaohongxuan/obsidian-weread-plugin)。

### 4.4 双链、标签、Block 引用
- 作者、分类建议用 `[[作者/卡尔·纽波特]]`、`[[分类/心理学]]` 双链写在 frontmatter 之外的 body 顶部，便于形成图谱。
- 每条划线行尾加 `^wr-{bookmarkId}` block 引用，其他笔记可以用 `![[书名#^wr-xxx]]` 精确引用某一条划线，**这是 Chrome 扩展可以做得比很多 CLI 更好的细节**。
- tags：`#book` + 书的分类；可选把微信读书的"标签"映射为 `#{tag}`。

### 4.5 图片与封面
- 封面：下载 weread 的 CDN 图到 `Weread/_assets/covers/{bookId}.jpg`，frontmatter 里用相对路径。由于微信读书 CDN 链接有时会 403，建议**下载到本地**而非直接引用链接（linux.do 用户反馈插件云端链接常失效 [Source](https://github.com/Higurashi-kagome/wereader/issues/42)）。
- 插图/公众号文章内嵌图：同步时将 `<img src="...">` 下载到 `_assets/images/{bookId}/` 并替换为本地引用。
- 由于 service worker 不能直接写入用户 vault，这些图需要与 .md 一起打成 zip 让用户解压，或通过 Local REST API 的二进制上传接口写入 [Source](https://github.com/coddingtonbear/obsidian-local-rest-api)。

### 4.6 增量更新
- 每本书请求 `notebooks` 接口获得 `sort` / `reviewCount` / `noteCount`，与上次本地快照比较，只同步**发生变化**的书（obsidian-weread-plugin 就是这个策略 [Source](https://github.com/zhaohongxuan/obsidian-weread-plugin)）。
- 每条划线/想法以 `bookmarkId` / `reviewId` 为主键去重；旧行若用户在 Obsidian 中手工改写，避免覆盖——推荐：**同步生成的区块置于 `<!-- weread:start -->…<!-- weread:end -->` 标签之间，只覆盖区块内部**，保护用户手写笔记（借鉴 obsidian-weread-plugin 的 Daily Notes 区间思路）。
- 阅读时长 / 章节结构按"每次全量覆盖"处理即可，因为数据量小。

### 4.7 性能
- 500 本书 × 平均 50 划线 ≈ 2.5 万条，Markdown 生成耗时可控在秒级。
- **接口请求必须串行 + 随机延迟 1–3 秒**（反封号需要，下文 §7），因此主要耗时在网络。
- 写文件阶段若走 REST API，开 3–5 条并发即可，超过意义不大。

---

## 5. 导出到 Obsidian 的方式对比

| 方案 | 优点 | 缺点 | 适用 |
|---|---|---|---|
| **A. `.md` 直接下载 + 用户拖入** | 无依赖，兼容所有系统；合规最友好 | 每本书弹一次下载提示；用户手工整理 | 1–3 本书调试 |
| **B. `.zip` 含完整目录** | 一次下载多本；可保留 `_assets/` | 用户仍需解压到 vault | ✅ **推荐默认方案**（可用 `JSZip` + `chrome.downloads.download({ url: 'data:application/zip;base64,…', filename: 'weread-export.zip', saveAs: true })` 实现 [Source](https://groups.google.com/a/chromium.org/g/chromium-extensions/c/-9P0iVlfUuE)） |
| **C. Obsidian Advanced URI 写入** | 无需额外 localhost 依赖；`obsidian://advanced-uri?vault=xxx&filepath=…&data=…&mode=overwrite` [Source](https://vinzent03.github.io/obsidian-advanced-uri/actions/writing) | URI 长度上限（Windows ~2KB，macOS 大些），大文件必须分片；需要用户装 Advanced URI 插件；不支持二进制（封面要另外处理） | 可选方案；适合小量更新 |
| **D. Obsidian Local REST API（coddingtonbear）** | 最强大：HTTP PATCH 可精确更新某个 heading / block / frontmatter 字段 [Source](https://github.com/coddingtonbear/obsidian-local-rest-api)；支持 CRUD、二进制 | 用户需装插件、信任自签证书 (https://127.0.0.1:27124)、配置 API key；需要 `host_permissions` 指向 127.0.0.1 | ✅ **推荐高级方案**（Chrome 扩展对此支持非常成熟，参考 coddingtonbear/obsidian-web、sbtourist/obsidian-bookmarker [Source](https://github.com/sbtourist/obsidian-bookmarker)） |
| E. 写入剪贴板，让用户自己粘贴 | 实现最简单 | 体验差、易丢 | 不推荐 |

**推荐策略（分层）**
1. **默认**：导出 `.zip` 下载（含封面/图片）——零配置、合规最稳。
2. **一键写入 Obsidian**：在 Options 里让用户选择"Local REST API"模式，填入 `https://127.0.0.1:27124` + API key + vault 名；扩展用 `PUT /vault/{path}` 批量写入，`PATCH /vault/{path}` 做增量（只修改 `weread:start…weread:end` 之间）。
3. **Daily Notes 追加**：可走 Advanced URI `obsidian://advanced-uri?vault=…&daily=true&data=…&mode=append`，适合少量条目 [Source](https://vinzent03.github.io/obsidian-advanced-uri/actions/writing)。

---

## 6. 完整开发流程与路线图

### 6.1 阶段 1：MVP（1–2 周）
目标：**能把当前登录用户的"有笔记的书"完整导出成 .md 下载包**。

功能：
- Popup：显示当前登录（从 Cookie `wr_vid` + `/user/notebooks` 拉 `name`）。
- "同步全部笔记"按钮：串行调 `notebooks` → 每本 `book/info` + `chapterInfos` + `bookmarklist` + `review/list`。
- 按 Handlebars 模板渲染成 .md，JSZip 打包下载。
- 基础 UI：进度条 + 当前正在同步的书名。

技术难点：
- **service worker 活命**：长时间同步要定期调 `chrome.runtime.getPlatformInfo()` 等轻 API 续命，或把主循环放到 popup 页面上下文（popup 关闭会中断，需提示用户"保持窗口打开"）。
- **速率控制**：串行 + 每次 1–3 秒随机延迟 + 每 20 本书一次更长休息（10 秒）。

### 6.2 阶段 2：稳定版 + 增量同步（3–4 周）
- 引入 IndexedDB / Dexie 存本地快照；基于 `noteCount/reviewCount` 做增量。
- 引入模板编辑器（Options 页面），默认模板 + 用户自定义模板双栏实时预览（模仿 obsidian-weread-plugin v0.15.0 的模板实时预览 UI [Source](https://github.com/zhaohongxuan/obsidian-weread-plugin/releases)）。
- 封面和书内图片下载 → 入 zip。
- 阅读时长同步：调 `/web/readdetail` + `/readdata/summary`，生成一张"阅读统计.md"（含 Dataview 可查询的 `readYear/monthlyTime` 字段）。
- 章节结构完整导出：章节层级 `level` 映射为 H2/H3/H4。

### 6.3 阶段 3：Obsidian 深度集成 + 多账号（5–6 周）
- Options 支持"下载 zip / Local REST API / Advanced URI"三选一。
- Local REST API 模式：用 HTTPS 连 127.0.0.1:27124，首次让用户导入证书；用 `PATCH` 只更新 `weread:start…end` 标记区。
- 支持多账号切换（`chrome.cookies.getAllCookieStores()`）。
- Daily Notes 追加开关。
- 阅读热力图：参考 ZiGmaX809 的 SVG 生成，把热力图输出为 Obsidian 可嵌入 SVG [Source](https://github.com/ZiGmaX809/Weread_ReadTime_Heatmap)。

### 6.4 阶段 4：长期维护
- 月度探测 API 变更；设置"健康检查"小命令。
- Chrome Web Store 自动发布 workflow（GitHub Actions + `chrome-webstore-upload`）。

### 6.5 建议目录结构（WXT 项目）
```
weread-obsidian-exporter/
├─ entrypoints/
│  ├─ background.ts          # service worker：注册 alarms、message bus
│  ├─ popup/                 # Vue 弹窗
│  ├─ options/               # Vue 设置页
│  └─ content.ts             # 可选：在 weread 页面注入"同步此书"按钮
├─ src/
│  ├─ api/
│  │  ├─ weread.ts           # GET /user/notebooks /book/info /bookmarklist …
│  │  ├─ reading.ts          # /readdetail, /readdata/summary
│  │  └─ auth.ts             # Cookie 读取/刷新
│  ├─ sync/
│  │  ├─ orchestrator.ts     # 主同步流程（串行+退避）
│  │  ├─ diff.ts             # 增量算法
│  │  └─ throttle.ts         # 随机延时 + 指数退避
│  ├─ render/
│  │  ├─ template.ts         # Handlebars 模板引擎
│  │  ├─ frontmatter.ts
│  │  └─ zipper.ts           # JSZip 包装
│  ├─ storage/
│  │  ├─ db.ts               # Dexie
│  │  └─ settings.ts         # chrome.storage.local
│  ├─ obsidian/
│  │  ├─ download.ts         # chrome.downloads API
│  │  ├─ restApi.ts          # 127.0.0.1:27124 client
│  │  └─ advancedUri.ts
│  └─ ui/ (组件)
├─ public/_locales/zh_CN/messages.json
├─ wxt.config.ts
├─ package.json
└─ tests/
```

### 6.6 开发与调试
- `pnpm dev`：WXT 自动启 Chrome，代码改动 **content script 热更，popup 自动 reload**。
- 网络调试：Chrome `chrome://extensions` → 该扩展"Service worker"链接进 DevTools 看 fetch。
- **测试账号**：强烈建议注册一个专用小号做爬虫测试（Higurashi-kagome、wrx 作者都明确建议小号测试 [Source](https://forum.beginner.center/t/topic/1438)）。
- 单元测试：Vitest；把 API 返回样本存 `tests/fixtures/*.json`，后续 API 变更时用快照比对。
- E2E：用 Playwright 在 CI 跑 popup UI。

### 6.7 Chrome Web Store 发布
1. **权限最小化**：仅申请 `storage`、`downloads`、`cookies`、`alarms` + 精确 host_permissions，不要 `<all_urls>`，否则触发更严格审核 [Source](https://www.legalforge.app/blog/privacy-policy-for-chrome-extension)。
2. **Developer Dashboard 数据披露**：勾选"Personally identifiable information（从 Cookie 获得用户 VID）"、"Authentication information（Cookie）"、"Website content（用户标注）"；选择 "Does **not** sell data"、"Does **not** transfer for non‑purpose"，否则会被拒。Google 2025 政策对此零容忍 [Source](https://developer.chrome.com/docs/webstore/program-policies/user-data-faq)。
3. **隐私政策必须单独发布**（独立 URL，例如 GitHub Pages），在 Dashboard 字段填入 [Source](https://developer.chrome.com/docs/webstore/program-policies/user-data-faq)。
4. **在扩展首次启动时弹"显著披露"**：说明会读 weread 域名 Cookie、会把数据打包下载到本地、不会上传到任何第三方（可直接复用 WeRead to Anki 的 Privacy Policy 模板 [Source](https://xxhk.org/weread_to_anki_for_chrome_extension_privacypolicies)）。
5. **审核时间**：2025 年仍大约 24 小时内，90% 三日内完成 [Source](https://developer.chrome.com/docs/webstore/review-process)；重审频繁源于权限变更或检测到新的隐私敏感 API。

**权限申请文案模板（复制到 Dashboard）**：
- `cookies`："读取 weread.qq.com 的登录 Cookie，以便以用户身份调用微信读书开放接口导出用户本人的笔记。"
- `host_permissions https://i.weread.qq.com/*`："调用微信读书后端 API 获取用户划线、想法、书评、章节与阅读时长。"
- `downloads`："将生成的 Markdown/ZIP 文件保存到用户本地。"
- `storage`："保存用户的同步设置和已同步书籍的指纹，用于增量同步。"

---

## 7. 法律与伦理考量

### 7.1 用户协议与隐私
- 微信读书隐私政策明确把"笔记类操作信息（划线、想法、书签、点评）""阅读类记录""书架"列为**用户个人信息**，并明示用户**有权通过"我-右上角设置图标-隐私-获取账户信息副本"导出副本** [Source](https://weread.qq.com/policy)。这为"用户自己导出自己的笔记到自己的 Obsidian"提供了**明确的合理性依据**：扩展不是在抓取他人数据，而是帮助用户行使数据可携带权。
- 但用户协议**没有**明确授权第三方自动化读取接口；因此扩展必须：
  - 只读用户本人数据；不读书籍正文；不读他人划线（除"热门划线"，这是公开的）。
  - 绝不传到第三方服务器（全部本地处理）。
  - 在隐私政策和扩展描述中**反复声明**上述边界。

### 7.2 封号风险案例
- 2023 年 12 月起大量使用 Higurashi-kagome/wereader 的用户遭 5 天 → 永久封禁 [Source](https://github.com/Higurashi-kagome/wereader/issues/112)。
- 2024 年 obsidian-weread-plugin 用户报告即便删除插件，5 天警告期内仍继续被封 [Source](https://www.zhihu.com/question/639906536)。
- wrx 作者公开建议"尽量用小号" [Source](https://forum.beginner.center/t/topic/1438)。
- `drunkdream/weread-exporter` 被社区反馈"第一次警告5天，第二次永久封号"[Source](https://linux.do/t/topic/91875)。

### 7.3 降低风险的工程原则
1. **串行 + 1–3 秒随机延迟 + 20 本书一次 10 秒停顿**。
2. **永不请求正文 `/web/book/chapter/*`**（这是封号的高压线）。
3. **保持真实 UA / Origin / Referer**（与浏览器标签内一致，不要伪装 iOS UA）。
4. **默认"只同步有更新的书"**，不要一次全量刷。
5. **UI 显著风险提示**：首次使用弹窗"使用本扩展拉取笔记存在账号风险，建议使用较低频率或小号，已知可能导致 5 天或永久封号"——不仅是伦理，也是防止用户抱怨的产品策略。
6. 不写"自动刷时长"等对抗性功能（`weread-bot`、`wxread` 等项目专做此事 [Source](https://github.com/findmover/wxread)），它们使用的 `/web/book/read` 加密接口是官方封禁的核心目标，扩展集成这些会极大增加被 Chrome Web Store 下架和被微信读书定点打击的风险。
7. **不上传云端**、**所有处理本地化**，这是 Chrome Web Store 限量使用条款（Limited Use）的硬性要求 [Source](https://developer.chrome.com/docs/webstore/program-policies/limited-use)。

### 7.4 用户数据隐私
- 只用 `chrome.storage.local` 与 IndexedDB；不使用 `chrome.storage.sync`（Google 同步会把设置带出本地）。
- Cookie 永不离开扩展；若使用 Local REST API 通过 HTTPS 写入 127.0.0.1，只在本机环境。
- 提供"清除所有本地数据"按钮。

---

## 8. 可能的风险与长期维护

| 风险 | 缓解 |
|---|---|
| **API 变更**（例如字段名/路由重命名） | 每条接口封装一层 adapter；CI 用固定样本做快照测试；监控社区 `obsidian-weread-plugin` issues 作为"前哨" |
| **skey 2 小时过期** | 同步前统一探活：先 HEAD `https://weread.qq.com/`，若 `Set-Cookie` 返回新 skey 则继续，否则提示用户去 weread 标签刷新 [Source](https://zhaohongxuan.github.io/2022/05/16/how-to-relong-cookies-in-weread/) |
| **验证码 / 滑块** | 探测到 302 到登录页或 HTML 包含验证码 → 立即停止并弹窗请求用户人工到 weread 网页扫码登录；扩展绝不尝试打码服务 |
| **Chrome Web Store 审核拒绝** | 权限最小化、首次显著披露、独立隐私政策页（见 §6.7）；避免任何远程代码加载（MV3 禁止）[Source](https://developer.chrome.com/docs/webstore/program-policies) |
| **被微信读书定点识别 UA 特征** | 走浏览器自带 UA；不伪造 `X-Requested-With`；节流在人类范围 |
| **service worker 被回收** | 用 `chrome.alarms` 每 25s tick 一次维持；大任务切分为小批，状态落盘；总同步时间 > 5 min 时提示用户保持 popup 窗口打开 |
| **Obsidian vault 中用户修改被覆盖** | 用 `<!-- weread:start -->…<!-- weread:end -->` 标记只覆盖区块内部；重要操作前先备份 |
| **长期维护动力** | 开源 + 在 Chrome Web Store 设赞助入口；订阅 `obsidian-weread-plugin` / `weread2notion-pro` 的 issues 作为"社区雷达" |

---

## 9. 关键代码示例思路

### 9.1 Background fetch（service worker）
```ts
// src/api/weread.ts
const API = 'https://i.weread.qq.com'

async function wrFetch(path: string, params?: Record<string, string>) {
  const u = new URL(API + path)
  Object.entries(params ?? {}).forEach(([k, v]) => u.searchParams.set(k, v))
  const res = await fetch(u.toString(), {
    credentials: 'include',          // 自动带上 weread cookies
    headers: { 'Accept': 'application/json' }
  })
  if (res.status === 401) throw new AuthError('skey 过期，请刷新 weread 页面')
  return res.json()
}

export const getNotebooks = () => wrFetch('/user/notebooks')
export const getBookInfo = (bookId: string) => wrFetch('/book/info', { bookId })
export const getChapters  = (bookId: string) => wrFetch('/book/chapterInfos', { bookIds: bookId })
export const getBookmarks = (bookId: string) => wrFetch('/book/bookmarklist', { bookId })
export const getReviews   = (bookId: string) => wrFetch('/review/list', {
  bookId, listType: '11', mine: '1', synckey: '0', listMode: '0'
})
```

### 9.2 串行 + 随机退避
```ts
export async function runSync(books: Book[]) {
  for (const b of books) {
    await syncOne(b)
    await sleep(1000 + Math.random() * 2000)       // 1–3s
    if (--batchCounter === 0) {                    // 每 20 本
      batchCounter = 20
      await sleep(8000 + Math.random() * 4000)    // 8–12s
    }
  }
}
```

### 9.3 Cookie 自动刷新
```ts
export async function ensureSkey() {
  const c = await chrome.cookies.get({ url: 'https://weread.qq.com/', name: 'wr_skey' })
  const ageMs = Date.now() - (c?.expirationDate ?? 0) * 1000 * -1
  if (!c || ageMs > 1000 * 60 * 50) {             // >50 min 预防性刷新
    await fetch('https://weread.qq.com/', { credentials: 'include', method: 'GET' })
  }
}
```
参考 obsidian-weread-plugin 的 middle server 思路 [Source](https://zhaohongxuan.github.io/2022/05/16/how-to-relong-cookies-in-weread/)。

### 9.4 打包下载
```ts
const zip = new JSZip()
for (const file of files) zip.file(file.path, file.content)
const blob = await zip.generateAsync({ type: 'blob' })
const url  = URL.createObjectURL(blob)            // 在 offscreen document 里创建（service worker 不支持 createObjectURL）
chrome.downloads.download({ url, filename: 'weread-export.zip', saveAs: true })
```
MV3 service worker **不支持 `URL.createObjectURL`**，需通过 Offscreen Document 中转 [Source](https://groups.google.com/a/chromium.org/g/chromium-extensions/c/-9P0iVlfUuE)。

### 9.5 Local REST API 写入
```ts
await fetch(`https://127.0.0.1:27124/vault/Weread/${encodeURIComponent(filename)}`, {
  method: 'PUT',
  headers: {
    'Authorization': `Bearer ${apiKey}`,
    'Content-Type': 'text/markdown'
  },
  body: mdContent
})
```
API 文档 [Source](https://coddingtonbear.github.io/obsidian-local-rest-api/)。

---

## 10. 参考项目 & 文档清单（可点直达）

- 微信读书 → Obsidian 官方社区插件：[`zhaohongxuan/obsidian-weread-plugin`](https://github.com/zhaohongxuan/obsidian-weread-plugin)（含 `docs/weread-api.md`）
- 浏览器扩展参考：[`Higurashi-kagome/wereader`](https://github.com/Higurashi-kagome/wereader)，[`WeRead Export (Scar_Qin)`](https://www.appinn.com/weread-export-md/)，[`WeRead to Anki`（合规样板）](https://xxhk.org/weread_to_anki_for_chrome_extension_privacypolicies)
- Python CLI 参考：[`arry-lee/wereader`](https://github.com/arry-lee/wereader)，[`malinkang/weread2notion-pro`](https://github.com/malinkang/weread2notion-pro)，[`onyas/weread-exporter`](https://github.com/onyas/weread-exporter)
- 阅读时长：[`ZiGmaX809/Weread_ReadTime_Heatmap`](https://github.com/ZiGmaX809/Weread_ReadTime_Heatmap)
- Chrome 扩展框架：[WXT](https://wxt.dev/)、[wxt-dev 组织](https://github.com/wxt-dev)
- Obsidian 集成：[Local REST API](https://github.com/coddingtonbear/obsidian-local-rest-api)、[Advanced URI](https://vinzent03.github.io/obsidian-advanced-uri/)、[obsidian-web（Chrome 扩展官方范例）](https://github.com/coddingtonbear/obsidian-web)
- Chrome 官方文档：[MV3 迁移](https://developer.chrome.com/docs/extensions/develop/migrate/to-service-workers)、[跨域请求](https://developer.chrome.com/docs/extensions/develop/concepts/network-requests)、[权限声明](https://developer.chrome.com/docs/extensions/develop/concepts/declare-permissions)、[Web Store 政策 2025 更新](https://developer.chrome.com/blog/cws-policy-updates-2025)、[Limited Use 政策](https://developer.chrome.com/docs/webstore/program-policies/limited-use)
- 封号案例阅读：[Higurashi-kagome/wereader #112](https://github.com/Higurashi-kagome/wereader/issues/112)、[知乎：微信读书账号被封，以后用插件需小心](https://zhuanlan.zhihu.com/p/689265732)、[LINUX DO 讨论](https://linux.do/t/topic/91875)

---

## 11. 一句话总结

**用 WXT + Vue 搭一个 MV3 扩展，通过浏览器自带的 weread Cookie 串行调 `/user/notebooks` → `/book/info` → `/chapterInfos` → `/bookmarklist` → `/review/list` → `/readdetail`，本地渲染成带 YAML frontmatter 的 Markdown，默认打 zip 下载、进阶走 Obsidian Local REST API 写 vault；每本书之间随机停 1–3 秒、20 本一次长休，首屏告知用户封号风险，隐私政策强调全本地处理——这是 2026 年把微信读书笔记干净、稳定、合规地灌进 Obsidian 的最佳路径。**