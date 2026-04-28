/**
 * 开发辅助脚本：构建后自动复制到测试 Vault
 * 配合 `npm run dev` 使用，esbuild watch + 此脚本监听 main.js 变更
 * 
 * 使用方式：
 *   1. 先执行 `npm run dev:cp` 或 `node scripts/copy-to-vault.mjs watch`
 *   2. 在 Obsidian 中先启用 Hot Reload 插件（安装 obsidian-hot-reload）
 *   3. 修改源码后自动重新加载
 */

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, "..");

const VAULT_PLUGIN_DIR = process.env.VAULT_PLUGIN_DIR
  || path.join(process.env.HOME || "~", "Documents/Obsidian/.obsidian/plugins/weread-obsidian");

const FILES_TO_COPY = ["main.js", "manifest.json", "styles.css"];

async function copyFiles() {
  for (const file of FILES_TO_COPY) {
    const src = path.join(PROJECT_ROOT, file);
    const dest = path.join(VAULT_PLUGIN_DIR, file);
    if (!fs.existsSync(src)) {
      console.warn(`⚠️  源文件不存在: ${src}`);
      continue;
    }
    fs.copyFileSync(src, dest);
    console.log(`📋 Copied ${file}`);
  }
  console.log("✅ 部署完成");
}

async function watch() {
  console.log("👀 监听 main.js 变更...");
  let lastChange = 0;
  fs.watch(path.join(PROJECT_ROOT, "main.js"), (eventType) => {
    if (eventType === "change") {
      const now = Date.now();
      if (now - lastChange < 500) return;
      lastChange = now;
      copyFiles();
    }
  });
}

const mode = process.argv[2];
if (mode === "watch") {
  copyFiles().then(() => watch());
} else {
  copyFiles();
}
