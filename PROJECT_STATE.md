# PROJECT_STATE.md

> 本文件是多模型协作的单一事实源。任何 AI 模型接手本项目前必须先读完本文件。
> 最后更新：2026-04-25 01:50 UTC by DeepSeek Chat

## 1. 项目一句话目标
开发一个 Obsidian 社区插件，将微信读书中的划线、想法、书评、阅读统计同步到 Obsidian Vault，以差异化功能（Sync-block 保护、模板实时预览、阅读统计、反封号限速、Hash 增量同步、封面本地化）区别于现有 obsidian-weread-plugin。

## 2. 当前阶段
- 当前 Phase：Phase 13 / 打包与发布（全部 Phase 完成）
- 起始时间：2026-04-25
- 本阶段目标：manifest 完善、构建脚本优化、dev → build → deploy 一键流程

## 3. 已完成的 Phase 与关键产出
| Phase | 完成时间 | 谁做的（模型标识） | 关键产出 |
|---|---|---|---|
| Phase 1 项目初始化 | 2026-04-24 | Claude (deepseek-v4-pro) | package.json, tsconfig.json, esbuild.config.mjs, manifest.json, versions.json, styles.css, src/main.ts, src/settings.ts, src/types.ts, src/constants.ts, src/services/* (桩), src/ui/* (settingTab 已实现), src/utils/*, .gitignore |
| Phase 2 插件入口与基础 UI | 2026-04-24 | Claude (deepseek-v4-pro) | main.ts：Ribbon 图标 "book-open" + Command "weread-sync-notes" + doSync() 占位；SettingTab 在 Phase 1 已实现 |
| Phase 3 设置模型设计 | 2026-04-24 | Claude (deepseek-v4-pro) | WereadPluginSettings 20 字段 + DEFAULT_SETTINGS + 完整设置页 UI（20 字段全部可配） |
| Phase 4 数据源抽象 | 2026-04-24 | Claude (deepseek-v4-pro) | MockWereadClient — 2 本模拟书（"深度工作"+"思考，快与慢"），各含章节树、划线/笔记、书评；实现 WereadClient 接口全部方法 |
| Phase 13 打包与发布 | 2026-04-25 | DeepSeek Chat | manifest.json 补全 author/authorUrl/fundingUrl；新增 scripts/copy-to-vault.mjs 一键部署脚本；package.json 新增 build/dev:cp/test:watch 脚本；构建产物 148KB ✅ |
| Phase 12 测试 | 2026-04-24 | DeepSeek Chat | 安装 vitest；4 测试文件 25 条用例覆盖 sanitizeFilename/frontmatter/MarkdownRenderer/VaultWriter；obsidian 模块 mock 支持独立运行测试 |
| Phase 11 错误处理与日志完善 | 2026-04-24 | DeepSeek Chat | ErrorCategory 分类、logger 时间戳+级别过滤、SyncNotice 展开/收起、main.ts 智能错误翻译 |
| Phase 10 真实微信读书接口 | 2026-04-24 | DeepSeek Chat | CookieWereadClient（requestUrl 调用 5 个 API）+ resolveClient() 自动切换 |
| Phase 7 VaultWriter 文件写入 | 2026-04-24 | DeepSeek Chat | VaultWriter.writeFile() 实现三个覆盖模式：full-file、sync-block（修复了多 block 顺序替换 bug）、append-only。sync-block 用位置索引逐块替换，支持新旧 block 数量不一致时追加新 block |
| Phase 8 SyncService 同步编排 | 2026-04-24 | DeepSeek Chat | SyncService.runSync() 完整编排：获取书籍→逐本获取数据→渲染→写入→限速。含反封号策略（随机延迟 + 长休）、进度通知、错误隔离（单本失败不影响其他本） |

## 4. 关键设计决策（不得无说明推翻）
| 决策 | 背景 | 选择 | 被拒绝的选项 | 决策者 | 日期 |
|---|---|---|---|---|---|
| 产品形态 | 用户在 Obsidian 插件和 Chrome 扩展间选择 | Obsidian 插件 | Chrome 扩展（WXT+Vue） | 用户 + Claude | 2026-04-24 |
| 登录方案 | MVP 阶段需要获取微信读书数据 | 用户手动粘贴 Cookie（后续可能加扫码方案） | 浏览器扩展自动复用 Cookie | Claude | 2026-04-24 |
| 覆盖策略 | 保护用户手写笔记是第一优先级 | sync-block（默认），`<!-- WEREAD_SYNC_START/END -->` 标记 | full-file 覆盖 | 用户 + Claude | 2026-04-24 |
| 模板引擎 | 需要比 Nunjucks 更简单、可实时预览 | Handlebars（Phase 6 实现） | Nunjucks | Claude | 2026-04-24 |
| 反封号策略 | 微信读书 2023 年起封禁高频调用 | 串行 + 1-3s 随机延迟 + 每 20 本 8-12s 长休 | 无限速直接全量 | 用户 + Claude | 2026-04-24 |
| 差异化方向 | 6 个差异化方向全部选中 | Sync-block、模板预览、阅读统计、反封号、Hash 增量、封面本地化 | — | 用户 | 2026-04-24 |
| 构建工具 | Obsidian 社区插件标配 | esbuild | Webpack, Rollup | Claude | 2026-04-24 |

## 5. 当前文件清单（简要）
- `manifest.json` — Obsidian 插件元信息（id: weread-obsidian）
- `package.json` — 依赖和构建脚本
- `tsconfig.json` — TypeScript 编译配置
- `esbuild.config.mjs` — esbuild 构建配置
- `versions.json` — 版本兼容表
- `styles.css` — 插件样式（空）
- `.gitignore` — Git 忽略规则
- `src/main.ts` — 插件入口，Plugin 主类，已注册 SettingTab
- `src/settings.ts` — WereadPluginSettings 接口 + DEFAULT_SETTINGS（含完整模板和反封号参数）
- `src/types.ts` — WereadBook, WereadHighlight, WereadReview, WereadChapter, SyncResult, SyncSnapshot 等类型
- `src/constants.ts` — WEREAD_API URL, SYNC_BLOCK 标记, API_ENDPOINTS 等常量
- `src/services/cookieValidator.ts` — Cookie 校验服务（解析 skey 过期、调用 /user/notebooks 验证、返回状态+用户名+到期时间）
- `src/services/syncService.ts` — SyncService 类（桩，Phase 8 实现）
- `src/services/markdownRenderer.ts` — MarkdownRenderer 类（Handlebars 模板渲染，prepareData 数据预处理）
- `src/services/vaultWriter.ts` — VaultWriter 类（桩，Phase 7 实现）
- `src/ui/settingTab.ts` — WereadSettingTab — 完整设置页 UI（Cookie、目录、模板、覆盖模式、封面下载、阅读统计、反封号参数）
- `src/ui/syncNotice.ts` — showSyncNotice, showErrorNotice, showProgressNotice
- `src/utils/sanitizeFilename.ts` — sanitizeFilename 工具函数
- `src/utils/frontmatter.ts` — generateFrontmatter 工具函数
- `src/utils/logger.ts` — createLogger 工具函数

## 6. 依赖与环境
- Node.js：>= 18
- 主要依赖：typescript 5.5+, esbuild 0.25+, obsidian 1.7+（类型定义）, handlebars 4.7+
- 本地构建命令：`npm run build`（生产）、`npm run dev`（开发 watch）
- 类型检查：`npm run typecheck`
- 测试命令：`npm test`（vitest run）、`npm run test:watch`（vitest watch）

## 7. 进行中 / 未完成的工作
- [x] Phase 2：在 main.ts 中注册 Ribbon 图标和 Command
- [x] Phase 3：设置模型设计
- [x] Phase 4：MockWereadClient 实现（先走 mock 验证下游链路）
- [x] Phase 6：Handlebars Markdown 渲染器
- [x] Phase 7：VaultWriter 文件写入（sync-block 替换 bug 已修复）
- [x] Phase 8：SyncService 同步编排
- [x] Phase 5：Cookie 登录管理（Cookie 校验、续期、过期提示）
- [x] Phase 9：设置页完善（模板实时预览、Cookie 密码框）
- [x] Phase 10：真实微信读书接口接入（CookieWereadClient）
- [x] Phase 11：错误处理与日志完善
- [x] Phase 12：测试
- [x] Phase 13：打包与发布

## 8. 下一步（严格顺序）
1. ~~Phase 10~~ ~~Phase 4~~ ~~Phase 5~~ ~~Phase 6~~ ~~Phase 7~~ ~~Phase 8~~ ~~Phase 9~~ → 本地加载插件到测试 Vault 验证全链路
2. ~~Phase 10~~ → 部署后验证 Cookie 真实数据同步
3. ~~Phase 11~~ → 错误处理与日志完善
4. ~~Phase 12~~ → 测试（25 条用例，4 测试文件，全部通过）
5. ~~Phase 13~~ → 打包与发布（manifest 补全 + 部署脚本 + 构建验证）

## 9. 已知风险与未验证假设
- 微信读书接口稳定性未验证（有真实 Cookie 后可验证）
- Cookie 过期处理（2 小时 skey 续期）尚未实现 — CookieValidator 已能检测过期并提示用户重新复制
- 移动端是否可用未测试（manifest.json 中 isDesktopOnly 设置为 false）
- 构建产物 main.js 148KB（含 handlebars 内联 bundle，属正常范围）

## 10. 与 SKILL.md 的关系
本项目由 `weread-obsidian-vibe-dev` Skill 指导。任何接手的模型必须遵守该 Skill 的所有规则。Skill 位于 `.claude/skills/weread-obsidian-vibe-dev/SKILL.md`。

## 11. 变更日志（追加式，最新在上）
- 2026-04-26 Claude (deepseek-v4-pro)：修复划线在书中顺序错乱问题。根因：1) `ChapterInfosResponse` 结构错误，章节嵌套在 `data[i].updated[]` 而非平铺 `data[]`，导致所有 `chapterUid/Idx` 为 `undefined`，排序失效；2) 章节内划线未按 `range` 字段排序。修复：`getChapters()` 正确解析嵌套结构 + 保留 `chapterIdx`；`prepareData()` 按 `chapterIdx` 排序章节、`parseRangeStart()` 按 `range` 排序划线。
- 2026-04-26 Claude (deepseek-v4-pro)：修复 `source` URL 显示 `/reader/undefined`。根因：`BookInfoResponse` 用 `id` 字段，但 API 实际返回 `bookId`。修复：同时兼容 `data.bookId || data.id`。
- 2026-04-24 DeepSeek Chat：Phase 12 完成 — 安装 vitest；创建 4 测试文件（sanitizeFilename 7 条、frontmatter 4 条、MarkdownRenderer 7 条、VaultWriter 7 条，共 25 条用例全部通过）；创建 test-setup.ts mock obsidian 模块。`npm test` 可用。
- 2026-04-24 DeepSeek Chat：Phase 11 完成 — 错误分类（ErrorCategory: network/auth/parse/vault/unknown）+ 结构化 FailedBook 类型；日志增强（ISO 时间戳 + 级别标签 + 可配置输出级别）；SyncNotice UI 增强（按错误类别显示 emoji + 展开/收起失败详情 + >5 本时点击切换）；main.ts doSync 强化（进度条复用单 Notice + 智能错误消息翻译 + 30s 错误清理定时器）。typecheck + build 通过并部署到测试 Vault。
- 2026-04-24 DeepSeek Chat：Phase 10 完成 — 创建 src/services/cookieWereadClient.ts（基于 requestUrl 调用微信读书 RESTful API，实现 WereadClient 全部 6 个方法：getCurrentUser/getBooks/getBookInfo/getChapters/getHighlights/getReviews）；main.ts 新增 resolveClient() 方法，Cookie 长度 > 10 时自动切换为 CookieWereadClient，否则 fallback 到 MockWereadClient。typecheck + build 通过并部署到测试 Vault。
- 2026-04-24 DeepSeek Chat：Phase 5 完成 — 创建 src/services/cookieValidator.ts（解析 skey 中的 exp 字段计算过期时间；调用 /user/notebooks 验证 Cookie；返回 valid/userName/expireHoursLeft/error）；SettingTab 集成 Cookie 状态显示（自动验证 + 手动验证按钮），Cookie 输入后自动提示修改，点击"验证"按钮触发完整校验。typecheck + build 通过并部署到测试 Vault。
- 2026-04-24 DeepSeek Chat：Phase 9 完成 — Cookie 输入框改为密码模式（inputEl.type = "password"）；新增 src/services/mockPreviewData.ts 为模板预览提供独立 mock 数据；设置页底部添加可折叠模板预览区，修改 noteTemplate 后实时渲染预览。typecheck + build 通过并部署到测试 Vault。
- 2026-04-24 DeepSeek Chat：Phase 7+8 完成 — 修复 VaultWriter.writeSyncBlock() 多 block 顺序替换 bug（改用位置索引逐块替换，重新扫描 updatedContent）；实现 SyncService.runSync() 完整编排（MockClient→MarkdownRenderer→VaultWriter + 反封号限速 + 进度通知 + 错误隔离）；更新 main.ts 注册 SyncService 调用。typecheck + build 通过。
- 2026-04-24 Claude (deepseek-v4-pro)：Phase 6 完成 — 安装 handlebars，实现 MarkdownRenderer.render()
- 2026-04-24 Claude (deepseek-v4-pro)：Phase 3 逐项讲解完成
- 2026-04-24 Claude (deepseek-v4-pro)：完成 Phase 2
- 2026-04-24 Claude (deepseek-v4-pro)：完成 Phase 1 项目初始化
