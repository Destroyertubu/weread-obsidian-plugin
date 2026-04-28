import { App, normalizePath } from "obsidian";
import type { WereadPluginSettings } from "../settings";
import { SYNC_BLOCK_START, SYNC_BLOCK_END } from "../constants";

export class VaultWriter {
  private app: App;
  private settings: WereadPluginSettings;

  constructor(app: App, settings: WereadPluginSettings) {
    this.app = app;
    this.settings = settings;
  }

  async writeFile(filePath: string, content: string): Promise<void> {
    const fullPath = normalizePath(filePath);

    await this.ensureFolder(fullPath);

    const fileExists = await this.app.vault.adapter.exists(fullPath);

    if (!fileExists) {
      await this.app.vault.create(fullPath, content);
      return;
    }

    switch (this.settings.overwriteMode) {
      case "full-file":
        await this.writeFullFile(fullPath, content);
        break;
      case "sync-block":
        await this.writeSyncBlock(fullPath, content);
        break;
      case "append-only":
        await this.writeAppend(fullPath, content);
        break;
    }
  }

  async deleteFile(filePath: string): Promise<void> {
    const fullPath = normalizePath(filePath);
    const file = this.app.vault.getAbstractFileByPath(fullPath);
    if (file) {
      await this.app.vault.delete(file);
    }
  }

  private async ensureFolder(fullPath: string): Promise<void> {
    const dirPath = fullPath.substring(0, fullPath.lastIndexOf("/"));
    if (!dirPath) return;

    const dirExists = await this.app.vault.adapter.exists(dirPath);
    if (!dirExists) {
      await this.app.vault.createFolder(dirPath);
    }
  }

  private async writeFullFile(fullPath: string, content: string): Promise<void> {
    const file = this.app.vault.getFileByPath(fullPath);
    if (!file) {
      await this.app.vault.create(fullPath, content);
    } else {
      await this.app.vault.modify(file, content);
    }
  }

  private async writeSyncBlock(fullPath: string, newContent: string): Promise<void> {
    const existingContent = await this.app.vault.adapter.read(fullPath);

    const newBlocks = this.extractSyncBodies(newContent);

    if (newBlocks.length === 0) {
      return;
    }

    let updatedContent = existingContent;
    let matchedCount = 0;

    for (const newBlock of newBlocks) {
      const currentBlocks = this.extractSyncBlocksWithMarker(updatedContent);

      if (matchedCount < currentBlocks.length) {
        const oldBlock = currentBlocks[matchedCount];
        const before = updatedContent.substring(0, oldBlock.startIndex);
        const after = updatedContent.substring(oldBlock.endIndex);
        updatedContent = `${before}${SYNC_BLOCK_START}\n${newBlock}\n${SYNC_BLOCK_END}${after}`;
        matchedCount++;
      } else {
        updatedContent += `\n\n${SYNC_BLOCK_START}\n${newBlock}\n${SYNC_BLOCK_END}`;
      }
    }

    const file = this.app.vault.getFileByPath(fullPath);
    if (file) {
      await this.app.vault.modify(file, updatedContent);
    }
  }

  private extractSyncBodies(content: string): string[] {
    const bodies: string[] = [];
    const regex = new RegExp(
      `${this.escapeRegex(SYNC_BLOCK_START)}\\s*([\\s\\S]*?)\\s*${this.escapeRegex(SYNC_BLOCK_END)}`,
      "g",
    );
    let match: RegExpExecArray | null;
    while ((match = regex.exec(content)) !== null) {
      bodies.push(match[1].trim());
    }
    return bodies;
  }

  private extractSyncBlocksWithMarker(
    content: string,
  ): Array<{ startIndex: number; endIndex: number }> {
    const blocks: Array<{ startIndex: number; endIndex: number }> = [];
    const regex = new RegExp(
      `${this.escapeRegex(SYNC_BLOCK_START)}[\\s\\S]*?${this.escapeRegex(SYNC_BLOCK_END)}`,
      "g",
    );
    let match: RegExpExecArray | null;
    while ((match = regex.exec(content)) !== null) {
      blocks.push({ startIndex: match.index, endIndex: match.index + match[0].length });
    }
    return blocks;
  }

  private async writeAppend(fullPath: string, content: string): Promise<void> {
    const existingContent = await this.app.vault.adapter.read(fullPath);
    const merged = `${existingContent}\n\n${content}`;
    const file = this.app.vault.getFileByPath(fullPath);
    if (file) {
      await this.app.vault.modify(file, merged);
    }
  }

  private escapeRegex(str: string): string {
    return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }
}
