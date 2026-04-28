# weread-obsidian-vibe-dev

一个"陪跑式" Skill：专门用于从零开发一个**微信读书 → Obsidian 同步插件**。

它不是一个只会闷头写代码的 agent，而是一个技术负责人带新人的工作流：每一步动手之前，先把**做什么、用什么技术、改哪些文件、实现原理、验证方式、风险**讲清楚；做完一步再出一张总结卡，告诉你"你现在应该掌握的技术点"。

适合 vibe coding 但又想真正理解项目结构、而不是只拿到一坨能跑的代码的场景。

---

## 文件结构

```
weread-obsidian-vibe-dev/
├─ SKILL.md   ← Skill 主体，带 YAML frontmatter
└─ README.md  ← 本文件，使用说明
```

只有 `SKILL.md` 是 Skill 运行必需的，`README.md` 仅供人类阅读。

---

## 如何在不同环境中触发

### Claude Code / Cowork（本仓库当前环境）

这份 Skill 已经放在工作区根目录下的 `.agents/skills/weread-obsidian-vibe-dev/`。要让 Claude Code / Cowork 把它当成一个可触发的 Skill，通常有两种方式：

1. **作为 plugin skill 安装**：打包成 `.skill` 或通过 Skill Creator 发布为插件（参考 `anthropic-skills:skill-creator`），然后在本机启用。
2. **作为 project skill**：如果当前客户端支持读取仓库内 `.agents/skills/*/SKILL.md` 的 project skill 形式，启用后即可生效。

触发时直接说：

```
使用 weread-obsidian-vibe-dev skill，帮我从零开发微信读书到 Obsidian 插件。严格按 skill 要求，每一步开发前先解释。
```

或者更短：

```
用 weread-obsidian-vibe-dev 开始 Step 0。
```

### ChatGPT / Codex Skills

把整份 `SKILL.md` 的内容（包括 YAML frontmatter）粘到 Codex 的"创建 Skill"界面里，命名为 `weread-obsidian-vibe-dev`，描述使用 frontmatter 里的 `description`。创建完成后在对话里直接提"开发微信读书 Obsidian 插件"即可触发。

### 通用 LLM（没有 Skill 系统的环境）

没有 Skill 系统时，这份文件就是一份"系统提示词"。在新会话里把 `SKILL.md` 整段粘为 system / 开场 prompt，然后第一句用户消息说：

```
帮我从零开发微信读书到 Obsidian 插件，严格按你收到的提示词执行，每一步动手前先解释。
```

---

## 这份 Skill 会强制它做什么

触发后，Skill 会要求 agent 在每一步改动前输出**开发步骤说明卡**，内容固定包含：

1. 这一步做什么
2. 为什么现在做
3. 使用的技术框架 / API / 工具
4. 本步骤会新增或修改的文件（表格）
5. 实现原理
6. 用户会在 Obsidian 里看到什么
7. 如何验证
8. 风险与注意事项
9. 接下来要执行的具体动作

每轮改动结束后会输出**本轮变更总结 + 你应该掌握的技术点**。

同时写了硬约束，例如：**不允许默默写代码、不允许把 Cookie 打印到日志、不允许直接覆盖用户已有 Markdown 笔记、不允许声称微信读书接口永久稳定**，等等。

---

## 默认开发阶段

除非你主动指定其他顺序，它会按 13 个 Phase 推进：

1. 项目初始化（TypeScript + esbuild + manifest.json）
2. 插件入口与基础 UI（Plugin 生命周期、Ribbon、Command、SettingTab）
3. 设置模型设计
4. 微信读书数据源抽象 + Mock Client
5. 登录与 Cookie 管理（默认 MVP 走手动粘贴 Cookie）
6. Markdown 渲染器（FrontMatter + 章节 + blockquote）
7. Vault 写入服务（`sync-block` 策略避免覆盖用户笔记）
8. 同步服务（编排 + 错误分级 + lastSyncAt）
9. 设置页完善
10. 真实微信读书接口接入（强制先输出风险说明）
11. 错误处理与日志（脱敏）
12. 测试与验证
13. 打包与发布（manifest.json / versions.json / GitHub Release）

MVP 只做前 9 个里的关键部分，不会一上来就搞 Daily Notes、定时同步、多账号这些。

---

## 合规与隐私边界（重要）

这份 Skill 明确写入了以下约束，agent 会强制遵守：

- 只同步用户自己账号可见的**书籍元信息、划线、笔记、书评**。
- **不抓取书籍正文**、不绕过版权保护、不复制整本书。
- Cookie / 登录态默认**不写日志、不进 Markdown、不进 Git、不进 README 示例**。
- 默认不覆盖用户手写笔记；重写文件必须走 `<!-- WEREAD_SYNC_START --> ... <!-- WEREAD_SYNC_END -->` 同步区块。
- 不承诺微信读书接口稳定可用，接口变动是已知风险。

如果你的需求超出这些边界，agent 会先明确拒绝或要求澄清，而不是闷头去做。

---

## 快速开始

1. 确认这份 Skill 已加载（触发方式见上面"如何在不同环境中触发"）。
2. 在对话里说：
   ```
   使用 weread-obsidian-vibe-dev skill，帮我从零开发微信读书到 Obsidian 插件。
   ```
3. Agent 会先进入 **Step 0：读取需求文档**。如果你有现成文档、接口说明、截图、开源参考仓库，这时候一起给它；没有的话它会基于默认 MVP 继续。
4. 之后每步你只需要回复"继续 / 改这里 / 我不同意这样做"即可。

---

## 跨模型协作接力（新增）

用户可能在不同阶段让不同厂商的 AI（Claude / GPT / Gemini / 本地模型…）接手同一个项目。Skill 通过强制在项目根目录维护一份 **`PROJECT_STATE.md`** 来解决"上下文丢失"问题：

- **Step 0.A**：任何模型被触发后，第一件事就是读 `PROJECT_STATE.md`，输出一份"接手报告"（当前阶段、已完成、关键决策、待办、drift 检查）。如果文件不存在，明确说明这是全新项目，在 Phase 1 结束时创建它。
- **每轮结束**：必须把当前进度、设计决策、新增/关闭的待办、下一步写入 `PROJECT_STATE.md`，和代码变更在同一轮内提交。
- **drift 处理**：如果 `PROJECT_STATE.md` 和实际代码矛盾（声称做了但没做 / 做了但没记），必须先停下来报告，用户决定以哪边为准后才能继续。
- **隐私边界**：`PROJECT_STATE.md` 里禁止出现 Cookie、Token、完整笔记正文、书籍正文。只写"已配置 Cookie 方案"这种元信息。

`PROJECT_STATE.md` 的模板章节由 Skill 的第十六节定义，包括：项目一句话目标、当前阶段、已完成 Phase 与产出表、关键设计决策表、文件清单、依赖环境、进行中的工作、下一步、已知风险、与 SKILL.md 的关系、变更日志（追加式）。

这样哪怕某天你换了一家厂商的模型，打开仓库、启用 Skill、说一句"继续开发"，它也能在 60 秒内复盘项目状态、接着做下去。
