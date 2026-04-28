import { vi } from "vitest";

vi.mock("obsidian", () => {
  const mockFn = () => vi.fn();
  return {
    App: class {},
    Notice: class {
      noticeEl = document.createElement("div");
      setMessage = vi.fn();
      hide = vi.fn();
      constructor(public message: string, public duration?: number) {}
    },
    Plugin: class {
      app = {} as any;
      loadData = vi.fn();
      saveData = vi.fn();
      addRibbonIcon = vi.fn();
      addCommand = vi.fn();
      addSettingTab = vi.fn();
      registerInterval = vi.fn();
    },
    normalizePath: (p: string) => p.replace(/\\/g, "/"),
    Platform: { isDesktop: true },
    requestUrl: vi.fn().mockResolvedValue({ status: 200, json: {} }),
  };
});
