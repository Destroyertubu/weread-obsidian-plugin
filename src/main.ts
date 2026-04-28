import { Notice, Plugin } from "obsidian";
import { DEFAULT_SETTINGS, type WereadPluginSettings } from "./settings";
import { WereadSettingTab } from "./ui/settingTab";
import { MockWereadClient } from "./services/mockWereadClient";
import { CookieWereadClient } from "./services/cookieWereadClient";
import type { WereadClient } from "./services/wereadClient";
import { SyncService } from "./services/syncService";
import { showSyncNotice, showErrorNotice, showProgressNotice } from "./ui/syncNotice";
import { BookPickerModal } from "./ui/bookPickerModal";
import { createLogger } from "./utils/logger";
import { CookieReceiverServer } from "./services/cookieServer";

const log = createLogger("WereadPlugin");

export default class WereadPlugin extends Plugin {
  settings: WereadPluginSettings = DEFAULT_SETTINGS;
  private syncService?: SyncService;
  private mockClient = new MockWereadClient();
  private isSyncing = false;
  private lastError?: string;
  private lastClientWasMock = false;
  private lastSelectedBookIds?: string[];
  cookieServer: CookieReceiverServer = new CookieReceiverServer();
  cookieServerUrl: string | null = null;

  async onload(): Promise<void> {
    await this.loadSettings();

    this.addRibbonIcon("book-open", "同步微信读书笔记", () => {
      this.doSync();
    });

    this.addCommand({
      id: "weread-sync-notes",
      name: "同步微信读书笔记",
      callback: () => {
        this.doSync();
      },
    });

    this.addSettingTab(new WereadSettingTab(this.app, this));

    // 启动本地 Cookie 接收服务器
    try {
      const info = await this.cookieServer.start((cookie) => {
        this.settings.cookie = cookie;
        this.saveSettings();
        new Notice("✅ 已自动获取微信读书 Cookie");
      });
      this.cookieServerUrl = info.url;
      log.info("Cookie 接收服务器已启动:", info.url);
    } catch (e) {
      log.error("Cookie 服务器启动失败:", e);
    }

    this.registerInterval(
      window.setInterval(() => {
        if (this.lastError) {
          this.lastError = undefined;
        }
      }, 30_000),
    );
  }

  async onunload(): Promise<void> {
    this.cookieServer.stop();
  }

  private async doSync(): Promise<void> {
    if (this.isSyncing) {
      new Notice("⏳ 同步正在进行中，请稍候...", 3000);
      return;
    }

    if (!this.settings.cookie) {
      showErrorNotice("请先在设置中粘贴微信读书 Cookie", "设置 → 微信读书同步 → Cookie");
      return;
    }

    this.isSyncing = true;
    let progressNotice: Notice | null = null;

    try {
      const client = this.resolveClient();
      const clientType = this.lastClientWasMock ? "mock（未检测到有效 Cookie）" : "真实接口";

      progressNotice = showProgressNotice(`正在获取书籍列表（${clientType}）...`);

      this.syncService = new SyncService(this.app, this.settings, client);

      const books = await client.getBooks().catch((e) => {
        log.error("getBooks 失败", e);
        showErrorNotice(
          "获取书籍列表失败",
          e instanceof Error ? e.message : String(e),
        );
        return null;
      });

      if (progressNotice) {
        progressNotice.hide();
        progressNotice = null;
      }

      if (!books || books.length === 0) {
        if (books && books.length === 0) {
          new Notice("📚 书架为空", 4000);
        }
        return;
      }

      const modal = new BookPickerModal(
        this.app,
        books.map((b) => ({ bookId: b.bookId, title: b.title, author: b.author })),
        this.lastSelectedBookIds,
      );
      modal.open();
      const selectedBookIds = await modal.waitForSelection();

      if (!selectedBookIds || selectedBookIds.length === 0) {
        new Notice("❌ 已取消同步", 3000);
        return;
      }

      this.lastSelectedBookIds = selectedBookIds;

      progressNotice = showProgressNotice(`正在同步 ${selectedBookIds.length} 本书...`);

      const result = await this.syncService.runSync(
        (msg) => {
          if (progressNotice) {
            progressNotice.setMessage(`📚 ${msg}`);
          }
        },
        selectedBookIds,
        books,
      );

      if (progressNotice) {
        progressNotice.hide();
        progressNotice = null;
      }

      showSyncNotice(result);
      this.lastError = undefined;
    } catch (e) {
      const errMsg = e instanceof Error ? e.message : String(e);
      const errStack = e instanceof Error ? e.stack : undefined;
      log.error("doSync 异常", errMsg, errStack);

      if (progressNotice) {
        progressNotice.hide();
        progressNotice = null;
      }

      this.lastError = errMsg;

      const userMsg =
        errMsg.includes("net::") || errMsg.includes("ECONN") || errMsg.includes("fetch")
          ? "网络连接失败，请检查网络或代理设置"
          : errMsg.includes("401") || errMsg.includes("403") || errMsg.includes("Cookie")
            ? "Cookie 已失效，请在设置中重新复制粘贴"
            : `同步异常: ${errMsg}`;

      showErrorNotice(userMsg, errStack ? errStack.slice(0, 200) : undefined);
    } finally {
      this.isSyncing = false;
    }
  }

  private resolveClient(): WereadClient {
    const cookie = this.settings.cookie;
    const hasCookie = !!cookie && cookie.length > 10;
    this.lastClientWasMock = !hasCookie;
    if (hasCookie) {
      return new CookieWereadClient(cookie);
    }
    return this.mockClient;
  }

  async loadSettings(): Promise<void> {
    this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
  }

  async saveSettings(): Promise<void> {
    await this.saveData(this.settings);
  }
}
