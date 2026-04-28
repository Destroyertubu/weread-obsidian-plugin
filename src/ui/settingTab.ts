import WereadPlugin from "../main";
import type { WereadPluginSettings } from "../settings";
import { App, Notice, PluginSettingTab, Setting } from "obsidian";
import { MarkdownRenderer } from "../services/markdownRenderer";
import { MOCK_DATA } from "../services/mockPreviewData";
import { validateCookie } from "../services/cookieValidator";
import { startLoginFlow } from "../services/loginFlow";

export class WereadSettingTab extends PluginSettingTab {
  plugin: WereadPlugin;
  private loginStatusEl?: HTMLDivElement;

  constructor(app: App, plugin: WereadPlugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();
    containerEl.createEl("h2", { text: "微信读书同步设置" });

    containerEl.createEl("h3", { text: "登录微信读书" });

    this.loginStatusEl = containerEl.createEl("div", {
      cls: "weread-cookie-status",
    });
    this.loginStatusEl.style.cssText =
      "font-size: 13px; padding: 6px 0; margin-bottom: 8px;";

    new Setting(containerEl)
      .setName("扫码登录")
      .setDesc("打开微信读书网页版，扫码登录后 Cookie 自动传入")
      .addButton((button) => {
        button.setButtonText("一键登录").setCta().onClick(async () => {
          button.setDisabled(true);
          button.setButtonText("打开浏览器中...");
          this.setLoginStatus("正在打开浏览器并启动自动获取...", "var(--text-muted)");

          await startLoginFlow(
            this.plugin.settings.cookie ?? "",
            (msg) => {
              this.setLoginStatus(msg, "var(--text-muted)");
            },
            (result) => {
              this.plugin.settings.cookie = result.cookie;
              this.plugin.saveSettings();
              this.setLoginStatus(
                "✅ 登录成功 - " + (result.userName ?? "未知用户"),
                "var(--color-green)",
              );
              button.setDisabled(false);
              button.setButtonText("一键登录");
              new Notice("✅ 微信读书登录成功");
            },
            () => {
              this.setLoginStatus(
                "浏览器已打开，扫码登录后 Cookie 自动获取",
                "var(--text-muted)",
              );
              button.setDisabled(false);
              button.setButtonText("一键登录");
            },
          );
        });
      });

    const serverUrl = this.plugin.cookieServerUrl;
    if (serverUrl) {
      const serverSetting = new Setting(containerEl)
        .setName("自动获取状态")
        .setDesc("本地服务已启动，等待 Chrome 扩展发送 Cookie");

      serverSetting.descEl.createEl("br");
      const code = serverSetting.descEl.createEl("code", { text: serverUrl });
      code.style.cssText = "font-size: 12px;";
      serverSetting.descEl.createEl("br", {});

      serverSetting.addButton((btn) => {
        btn.setButtonText("复制地址").onClick(() => {
          navigator.clipboard.writeText(serverUrl).then(() => {
            new Notice("✅ 已复制服务器地址");
          });
        });
      });

      serverSetting.addButton((btn) => {
        btn.setButtonText("查看安装说明").onClick(() => {
          details.style.display =
            details.style.display === "none" ? "block" : "none";
        });
      });

      const details = containerEl.createEl("div", {
        cls: "weread-chrome-ext-instructions",
      });
      details.style.cssText =
        "font-size: 12px; padding: 8px 12px; margin: 4px 0 12px 0; " +
        "border: 1px solid var(--background-modifier-border); border-radius: 6px; " +
        "background: var(--background-secondary); display: none;";
      details.innerHTML =
        "<b>Chrome 扩展配置步骤：</b><br>" +
        "1. 点击上方「复制地址」按钮<br>" +
        "2. 在 Chrome 点击右上角拼图图标 → 找到「微信读书 Cookie 助手」<br>" +
        "3. 在弹出的窗口中粘贴地址 → 保存 → 测试连接<br>" +
        "4. 打开 <code>https://weread.qq.com</code> 扫码登录，Cookie 自动传入";
    }

    new Setting(containerEl)
      .setName("手动输入 Cookie")
      .setDesc("如果自动获取失败，从浏览器复制 Cookie 粘贴到这里")
      .addText((text) => {
        text
          .setPlaceholder("粘贴 Cookie...")
          .setValue(this.plugin.settings.cookie ?? "")
          .onChange(async (value) => {
            this.plugin.settings.cookie = value.trim() || undefined;
            await this.plugin.saveSettings();
            if (this.loginStatusEl) {
              this.setLoginStatus("Cookie 已修改，点击下方验证", "var(--text-muted)");
            }
          });
        text.inputEl.type = "password";
        text.inputEl.style.width = "100%";
      });

    new Setting(containerEl)
      .setName("验证 Cookie")
      .setDesc("检测 Cookie 是否有效")
      .addButton((button) => {
        button.setButtonText("验证").setCta().onClick(async () => {
          if (!this.plugin.settings.cookie) {
            this.setLoginStatus("⚠️ 请先粘贴 Cookie", "var(--text-warning)");
            return;
          }
          this.setLoginStatus("⏳ 正在验证...", "var(--text-muted)");
          button.setDisabled(true);
          button.setButtonText("验证中...");
          try {
            const result = await validateCookie(this.plugin.settings.cookie);
            if (result.valid) {
              if (result.normalizedCookie && result.normalizedCookie !== this.plugin.settings.cookie) {
                this.plugin.settings.cookie = result.normalizedCookie;
                await this.plugin.saveSettings();
              }
              this.setLoginStatus(
                "✅ Cookie 有效 - " + (result.userName ?? "未知用户"),
                "var(--color-green)",
              );
            } else {
              this.setLoginStatus("❌ " + result.error, "var(--color-red)");
            }
          } catch (e) {
            this.setLoginStatus("❌ 验证异常: " + e, "var(--color-red)");
          } finally {
            button.setDisabled(false);
            button.setButtonText("验证");
          }
        });
      });

    if (this.plugin.settings.cookie) {
      validateCookie(this.plugin.settings.cookie).then((result) => {
        if (result.valid) {
          if (result.normalizedCookie && result.normalizedCookie !== this.plugin.settings.cookie) {
            this.plugin.settings.cookie = result.normalizedCookie;
            this.plugin.saveSettings();
          }
          this.setLoginStatus(
            "✅ Cookie 有效 - " + (result.userName ?? "未知用户"),
            "var(--color-green)",
          );
        } else {
          this.setLoginStatus("❌ " + result.error, "var(--color-red)");
        }
      }).catch(() => {});
    }

    containerEl.createEl("h3", { text: "同步目录与文件" });

    new Setting(containerEl)
      .setName("同步目录")
      .setDesc("笔记在 Vault 中的存放目录（相对于 Vault 根目录）")
      .addText((text) =>
        text
          .setPlaceholder("Weread")
          .setValue(this.plugin.settings.syncFolder)
          .onChange(async (value) => {
            this.plugin.settings.syncFolder = value.trim() || "Weread";
            await this.plugin.saveSettings();
          }),
      );

    new Setting(containerEl)
      .setName("文件名模板")
      .setDesc("可用变量：{{title}}, {{author}}, {{category}}, {{bookId}}")
      .addText((text) =>
        text
          .setPlaceholder("{{category}}/{{author}}-{{title}}")
          .setValue(this.plugin.settings.filenameTemplate)
          .onChange(async (value) => {
            this.plugin.settings.filenameTemplate = value.trim();
            await this.plugin.saveSettings();
          }),
      );

    containerEl.createEl("h3", { text: "同步策略" });

    new Setting(containerEl)
      .setName("覆盖模式")
      .setDesc(
        "sync-block：只更新标记区块，保护手写内容 | full-file：完整覆盖 | append-only：只追加不修改",
      )
      .addDropdown((dropdown) =>
        dropdown
          .addOption("sync-block", "Sync Block（推荐）")
          .addOption("full-file", "完整覆盖")
          .addOption("append-only", "只追加")
          .setValue(this.plugin.settings.overwriteMode)
          .onChange(async (value) => {
            this.plugin.settings.overwriteMode =
              value as WereadPluginSettings["overwriteMode"];
            await this.plugin.saveSettings();
          }),
      );

    new Setting(containerEl)
      .setName("最少划线数")
      .setDesc("少于该划线数的书籍跳过同步（0 = 全部同步）")
      .addSlider((slider) =>
        slider
          .setLimits(0, 20, 1)
          .setValue(this.plugin.settings.minHighlightCount)
          .setDynamicTooltip()
          .onChange(async (value) => {
            this.plugin.settings.minHighlightCount = value;
            await this.plugin.saveSettings();
          }),
      );

    containerEl.createEl("h3", { text: "功能开关" });

    new Setting(containerEl)
      .setName("封面下载")
      .setDesc("将书籍封面图片下载到 _assets/covers/ 目录")
      .addToggle((toggle) =>
        toggle
          .setValue(this.plugin.settings.coverDownloadEnabled)
          .onChange(async (value) => {
            this.plugin.settings.coverDownloadEnabled = value;
            await this.plugin.saveSettings();
          }),
      );

    new Setting(containerEl)
      .setName("阅读统计")
      .setDesc("在笔记中生成阅读时长、阅读日历、热力图等统计信息")
      .addToggle((toggle) =>
        toggle
          .setValue(this.plugin.settings.readingStatsEnabled)
          .onChange(async (value) => {
            this.plugin.settings.readingStatsEnabled = value;
            await this.plugin.saveSettings();
          }),
      );

    containerEl.createEl("h3", { text: "反封号限速（重要）" });

    new Setting(containerEl)
      .setName("每批书籍数")
      .setDesc("每同步多少本书后进行一次长休息")
      .addSlider((slider) =>
        slider
          .setLimits(5, 50, 5)
          .setValue(this.plugin.settings.rateLimitBatchSize)
          .setDynamicTooltip()
          .onChange(async (value) => {
            this.plugin.settings.rateLimitBatchSize = value;
            await this.plugin.saveSettings();
          }),
      );

    const delayDesc = document.createDocumentFragment();
    delayDesc.append(
      "每本书之间的随机延迟范围（毫秒）。默认 1-3 秒。",
      document.createElement("br"),
      "调低可加快同步但增加封号风险。",
    );

    new Setting(containerEl)
      .setName("请求延迟范围（毫秒）")
      .setDesc(delayDesc)
      .addText((text) =>
        text
          .setPlaceholder("1000-3000")
          .setValue(
            "" + this.plugin.settings.rateLimitDelayMin + "-" + this.plugin.settings.rateLimitDelayMax,
          )
          .onChange(async (value) => {
            const parts = value.split("-").map(Number);
            if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
              this.plugin.settings.rateLimitDelayMin = parts[0];
              this.plugin.settings.rateLimitDelayMax = parts[1];
              await this.plugin.saveSettings();
            }
          }),
      );

    containerEl.createEl("h3", { text: "模板预览" });

    const previewRenderer = new MarkdownRenderer();

    const previewContainer = containerEl.createEl("div", {
      cls: "weread-template-preview",
    });
    previewContainer.style.cssText =
      "max-height: 400px; overflow-y: auto; border: 1px solid var(--background-modifier-border); border-radius: 6px; padding: 12px; margin-top: 8px; white-space: pre-wrap; font-family: var(--font-monospace); font-size: 12px; background: var(--background-primary);";

    const updatePreview = () => {
      const rendered = previewRenderer.render(
        MOCK_DATA,
        this.plugin.settings.noteTemplate,
      );
      previewContainer.setText(rendered);
    };

    new Setting(containerEl)
      .setName("笔记模板")
      .setDesc(
        "使用 Handlebars 模板语法。可用变量：{{title}}, {{author}}, {{chapters}}, {{reviews}}, 等。修改后下方预览实时更新。",
      )
      .addTextArea((text) => {
        text
          .setPlaceholder("输入笔记模板...")
          .setValue(this.plugin.settings.noteTemplate)
          .onChange(async (value) => {
            this.plugin.settings.noteTemplate = value;
            await this.plugin.saveSettings();
            updatePreview();
          });
        text.inputEl.style.width = "100%";
        text.inputEl.style.height = "200px";
        text.inputEl.style.fontFamily = "var(--font-monospace)";
        text.inputEl.style.fontSize = "13px";
      });

    updatePreview();
  }

  private setLoginStatus(msg: string, color: string): void {
    if (this.loginStatusEl) {
      this.loginStatusEl.setText(msg);
      this.loginStatusEl.style.color = color;
    }
  }
}
