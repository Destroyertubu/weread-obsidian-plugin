import { Notice } from "obsidian";

export type LoginCallback = (result: { cookie: string; valid: boolean; userName?: string; error?: string }) => void;

export async function startLoginFlow(
  cookie: string,
  onStatus: (msg: string) => void,
  onComplete: LoginCallback,
  onError: (err: string) => void,
): Promise<void> {
  const WEREAD_LOGIN_URL = "https://weread.qq.com";

  onStatus("正在打开浏览器...");

  try {
    const electron = window.require("electron");
    await electron.shell.openExternal(WEREAD_LOGIN_URL);
  } catch (e) {
    try {
      window.open(WEREAD_LOGIN_URL, "_blank");
    } catch (e2) {
      onError("无法打开浏览器，请手动访问 " + WEREAD_LOGIN_URL + " 并扫码登录");
      return;
    }
  }

  onStatus("✅ 浏览器已打开，点击右上角「扫码登录」");
  onStatus("登录后复制 Cookie 粘贴到下方输入框，点击验证");
  new Notice("微信读书已打开 → 扫码登录 → 粘贴 Cookie 到 Obsidian");
  onError("请手动复制 Cookie");
}
