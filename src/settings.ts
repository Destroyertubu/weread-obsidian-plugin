export interface WereadPluginSettings {
  syncFolder: string;
  filenameTemplate: string;
  noteTemplate: string;
  includeBookMeta: boolean;
  includeHighlights: boolean;
  includeReviews: boolean;
  includeChapterNotes: boolean;
  minHighlightCount: number;
  overwriteMode: "full-file" | "sync-block" | "append-only";
  cookie?: string;
  userName?: string;
  lastSyncAt?: string;
  coverDownloadEnabled: boolean;
  readingStatsEnabled: boolean;
  rateLimitBatchSize: number;
  rateLimitDelayMin: number;
  rateLimitDelayMax: number;
  rateLimitLongRestInterval: number;
  rateLimitLongRestDelayMin: number;
  rateLimitLongRestDelayMax: number;
}

export const DEFAULT_SETTINGS: WereadPluginSettings = {
  syncFolder: "Weread",
  filenameTemplate: "{{category}}/{{author}}-{{title}}",
  noteTemplate: `---
title: "{{title}}"
author: "{{author}}"
translator: "{{translator}}"
publisher: "{{publisher}}"
isbn: "{{isbn}}"
cover: "{{coverPath}}"
category: "{{category}}"
rating: {{rating}}
myRating: {{myRating}}
status: "{{status}}"
progress: {{progress}}
readingDate: {{readingDate}}
finishedDate: {{finishedDate}}
readingTime: {{readingTime}}
markCount: {{markCount}}
reviewCount: {{reviewCount}}
tags:
  - weread
  - book
source: {{sourceUrl}}
lastSyncAt: {{lastSyncAt}}
---

# {{title}}

![封面]({{coverPath}})

> {{intro}}

## 📌 书评

<!-- WEREAD_SYNC_START -->
{{#each reviews}}
**{{this.content}}** — {{this.createTime}}

---
{{/each}}
<!-- WEREAD_SYNC_END -->

## 🔖 划线与笔记

<!-- WEREAD_SYNC_START -->
{{#each chapters}}
### {{this.title}}

{{#each this.marks}}
> {{this.markText}}

{{#if this.note}}
💭 **想法**：{{this.note}}
{{/if}}

{{/each}}
{{/each}}
<!-- WEREAD_SYNC_END -->

## 📊 阅读统计

<!-- WEREAD_SYNC_START -->
- 阅读时长：{{readingTimeFormatted}}
- 划线数：{{markCount}}
- 书评数：{{reviewCount}}
<!-- WEREAD_SYNC_END -->

---

*由 [微信读书同步插件](https://github.com) 于 {{lastSyncAt}} 自动生成*
`,
  includeBookMeta: true,
  includeHighlights: true,
  includeReviews: true,
  includeChapterNotes: true,
  minHighlightCount: 0,
  overwriteMode: "sync-block",
  coverDownloadEnabled: true,
  readingStatsEnabled: true,
  rateLimitBatchSize: 20,
  rateLimitDelayMin: 1000,
  rateLimitDelayMax: 3000,
  rateLimitLongRestInterval: 20,
  rateLimitLongRestDelayMin: 8000,
  rateLimitLongRestDelayMax: 12000,
};
