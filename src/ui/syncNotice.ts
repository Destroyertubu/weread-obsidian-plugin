import { Notice } from "obsidian";
import type { FailedBook, SyncResult } from "../types";

const SYNC_ICON = "📚";

function truncateReason(reason: string, maxLen = 60): string {
  if (reason.length <= maxLen) return reason;
  return reason.slice(0, maxLen) + "...";
}

function categoryEmoji(cat: string): string {
  switch (cat) {
    case "network": return "🌐";
    case "auth": return "🔑";
    case "parse": return "🔍";
    case "vault": return "📁";
    default: return "❓";
  }
}

export function showSyncNotice(result: SyncResult): void {
  const totalFailed = result.failedBooks.length;
  const hasFailures = totalFailed > 0;

  let msg = [
    `${SYNC_ICON} 同步完成`,
    `总计 ${result.totalBooks} 本`,
    `✅ ${result.syncedBooks}`,
    ...(result.skippedBooks > 0 ? [`⏭️ ${result.skippedBooks}`] : []),
    ...(hasFailures ? [`❌ ${totalFailed}`] : []),
  ].join(" | ");

  const notice = new Notice(msg, hasFailures ? 12000 : 5000);

  if (hasFailures && totalFailed <= 5) {
    const details = result.failedBooks
      .map(
        (f) =>
          `${categoryEmoji(f.category)} ${f.title} — ${truncateReason(f.reason)}`,
      )
      .join("\n");

    const detailEl = notice.noticeEl.createEl("pre", {
      text: details,
      attr: {
        style:
          "margin: 8px 0 0; font-size: 11px; line-height: 1.4; white-space: pre-wrap; color: var(--text-muted);",
      },
    });

    if (totalFailed > 2) {
      detailEl.style.maxHeight = "80px";
      detailEl.style.overflow = "hidden";
      detailEl.style.cursor = "pointer";

      let expanded = false;
      detailEl.onclick = () => {
        expanded = !expanded;
        detailEl.style.maxHeight = expanded ? "400px" : "80px";
      };
    }
  } else if (hasFailures && totalFailed > 5) {
    const summary = notice.noticeEl.createEl("div", {
      attr: {
        style: "margin: 8px 0 0; font-size: 11px; color: var(--text-muted);",
      },
    });
    summary.setText(`点击以查看 ${totalFailed} 条失败详情`);

    let detailEl: HTMLPreElement | null = null;
    summary.onclick = () => {
      if (detailEl) {
        detailEl.remove();
        summary.setText(`点击以查看 ${totalFailed} 条失败详情`);
        detailEl = null;
        return;
      }
      const text = result.failedBooks
        .map(
          (f) =>
            `${categoryEmoji(f.category)} ${f.title}: ${f.reason}`,
        )
        .join("\n");
      detailEl = notice.noticeEl.createEl("pre", {
        text,
        attr: {
          style:
            "margin: 8px 0 0; font-size: 11px; line-height: 1.4; white-space: pre-wrap; max-height: 200px; overflow: auto; color: var(--text-muted);",
        },
      });
      summary.setText("收起详情");
    };
  }
}

export function showPhaseNotice(phase: string, current: number, total: number): Notice {
  return new Notice(`${SYNC_ICON} [${current}/${total}] ${phase}`, 4000);
}

export function showErrorNotice(title: string, detail?: string): void {
  const notice = new Notice(`❌ ${title}`, 8000);
  if (detail) {
    notice.noticeEl.createEl("div", {
      text: detail,
      attr: {
        style: "margin: 4px 0 0; font-size: 11px; color: var(--text-muted);",
      },
    });
  }
}

export function showProgressNotice(message: string): Notice {
  return new Notice(`${SYNC_ICON} ${message}`, 0);
}
