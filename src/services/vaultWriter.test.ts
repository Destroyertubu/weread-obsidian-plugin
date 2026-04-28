import { describe, it, expect, vi, beforeEach } from "vitest";
import { VaultWriter } from "./vaultWriter";

function createMockApp() {
  const adapter = {
    exists: vi.fn(),
    read: vi.fn(),
  };
  const vault = {
    adapter,
    create: vi.fn(),
    createFolder: vi.fn(),
    modify: vi.fn(),
    delete: vi.fn(),
    getAbstractFileByPath: vi.fn(),
    getFileByPath: vi.fn(),
  };
  return { vault, adapter };
}

function createSettings(overrides?: Record<string, unknown>) {
  return {
    syncFolder: "Weread",
    overwriteMode: "sync-block",
    ...overrides,
  } as any;
}

describe("VaultWriter", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe("writeFile - new file", () => {
    it("creates file when it does not exist", async () => {
      const app = createMockApp();
      app.adapter.exists.mockResolvedValue(false);
      const writer = new VaultWriter(app as any, createSettings());

      await writer.writeFile("Weread/test.md", "# hello");

      expect(app.vault.create).toHaveBeenCalledWith("Weread/test.md", "# hello");
    });

    it("creates folder when parent does not exist", async () => {
      const app = createMockApp();
      app.adapter.exists.mockResolvedValue(false);
      const writer = new VaultWriter(app as any, createSettings());

      await writer.writeFile("Weread/sub/test.md", "# hello");

      expect(app.vault.createFolder).toHaveBeenCalledWith("Weread/sub");
      expect(app.vault.create).toHaveBeenCalled();
    });
  });

  describe("writeFile - full-file mode", () => {
    it("overwrites existing content", async () => {
      const app = createMockApp();
      app.adapter.exists.mockResolvedValue(true);
      app.vault.getFileByPath.mockReturnValue({} as any);
      const writer = new VaultWriter(app as any, createSettings({ overwriteMode: "full-file" }));

      await writer.writeFile("Weread/test.md", "# new content");

      expect(app.vault.modify).toHaveBeenCalledWith({}, "# new content");
    });
  });

  describe("writeFile - append-only mode", () => {
    it("appends to existing content", async () => {
      const app = createMockApp();
      app.adapter.exists.mockResolvedValue(true);
      app.adapter.read.mockResolvedValue("# old content");
      app.vault.getFileByPath.mockReturnValue({} as any);
      const writer = new VaultWriter(app as any, createSettings({ overwriteMode: "append-only" }));

      await writer.writeFile("Weread/test.md", "# new block");

      expect(app.vault.modify).toHaveBeenCalledWith(
        {},
        "# old content\n\n# new block",
      );
    });
  });

  describe("writeFile - sync-block mode", () => {
    it("replaces matching sync blocks in existing content", async () => {
      const app = createMockApp();
      app.adapter.exists.mockResolvedValue(true);
      app.adapter.read.mockResolvedValue(`# 旧内容

<!-- WEREAD_SYNC_START -->
旧数据
<!-- WEREAD_SYNC_END -->

尾部`);
      app.vault.getFileByPath.mockReturnValue({} as any);

      const newContent = `# 新内容

<!-- WEREAD_SYNC_START -->
新数据
<!-- WEREAD_SYNC_END -->

尾部`;

      const writer = new VaultWriter(app as any, createSettings({ overwriteMode: "sync-block" }));

      await writer.writeFile("Weread/test.md", newContent);

      const call = app.vault.modify.mock.calls[0][1] as string;
      expect(call).toContain("新数据");
      expect(call).toContain("尾部");
    });

    it("appends new blocks if none exist in old content", async () => {
      const app = createMockApp();
      app.adapter.exists.mockResolvedValue(true);
      app.adapter.read.mockResolvedValue("# 纯手工内容");
      app.vault.getFileByPath.mockReturnValue({} as any);

      const newContent = `# 标题

<!-- WEREAD_SYNC_START -->
同步数据
<!-- WEREAD_SYNC_END -->`;

      const writer = new VaultWriter(app as any, createSettings({ overwriteMode: "sync-block" }));

      await writer.writeFile("Weread/test.md", newContent);

      const call = app.vault.modify.mock.calls[0][1] as string;
      expect(call).toContain("纯手工内容");
      expect(call).toContain("同步数据");
    });

    it("handles multiple sync blocks", async () => {
      const app = createMockApp();
      app.adapter.exists.mockResolvedValue(true);
      app.adapter.read.mockResolvedValue(`A

<!-- WEREAD_SYNC_START -->
旧1
<!-- WEREAD_SYNC_END -->

B

<!-- WEREAD_SYNC_START -->
旧2
<!-- WEREAD_SYNC_END -->

C`);
      app.vault.getFileByPath.mockReturnValue({} as any);

      const newContent = `A

<!-- WEREAD_SYNC_START -->
新1
<!-- WEREAD_SYNC_END -->

B

<!-- WEREAD_SYNC_START -->
新2
<!-- WEREAD_SYNC_END -->

C`;

      const writer = new VaultWriter(app as any, createSettings({ overwriteMode: "sync-block" }));

      await writer.writeFile("Weread/test.md", newContent);

      const call = app.vault.modify.mock.calls[0][1] as string;
      expect(call).toContain("新1");
      expect(call).toContain("新2");
      expect(call.match(/WEREAD_SYNC_START/g)!.length).toBe(2);
    });
  });
});
