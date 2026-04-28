import { Modal, App, Setting } from "obsidian";

export interface BookOption {
  bookId: string;
  title: string;
  author?: string;
}

export class BookPickerModal extends Modal {
  private selectedBookIds: Set<string> = new Set();
  private allSelected = true;
  private resolvePromise!: (bookIds: string[] | null) => void;

  constructor(
    app: App,
    private books: BookOption[],
    private previouslySelected?: string[],
  ) {
    super(app);
    if (previouslySelected && previouslySelected.length > 0) {
      this.selectedBookIds = new Set(previouslySelected);
      this.allSelected = false;
    } else {
      this.selectedBookIds = new Set(books.map((b) => b.bookId));
    }
  }

  onOpen(): void {
    this.titleEl.setText("选择要同步的书籍");
    this.modalEl.style.width = "500px";

    new Setting(this.contentEl)
      .setName("全选/取消全选")
      .addToggle((toggle) =>
        toggle.setValue(this.allSelected).onChange((value) => {
          this.allSelected = value;
          if (value) {
            this.selectedBookIds = new Set(this.books.map((b) => b.bookId));
          } else {
            this.selectedBookIds.clear();
          }
          this.renderBookList();
        }),
      );

    this.renderBookList();

    const btnDiv = this.contentEl.createDiv({
      attr: { style: "display: flex; gap: 8px; justify-content: flex-end; margin-top: 16px;" },
    });

    const cancelBtn = btnDiv.createEl("button", { text: "取消" });
    cancelBtn.onclick = () => {
      this.resolvePromise(null);
      this.close();
    };

    const syncBtn = btnDiv.createEl("button", {
      text: `同步选中 (${this.selectedBookIds.size})`,
      attr: { style: "background: var(--interactive-accent); color: var(--text-on-accent);" },
    });
    syncBtn.onclick = () => {
      if (this.selectedBookIds.size === 0) return;
      this.resolvePromise([...this.selectedBookIds]);
      this.close();
    };
  }

  private renderBookList(): void {
    const existing = this.contentEl.querySelector(".book-list-container");
    if (existing) existing.remove();

    const container = this.contentEl.createDiv({
      cls: "book-list-container",
      attr: {
        style:
          "max-height: 400px; overflow-y: auto; border: 1px solid var(--background-modifier-border); border-radius: 4px; padding: 4px;",
      },
    });

    for (const book of this.books) {
      const item = container.createDiv({
        attr: {
          style:
            "display: flex; align-items: center; gap: 8px; padding: 6px 8px; border-radius: 4px; cursor: pointer;",
        },
      });
      item.onclick = (e) => {
        if ((e.target as HTMLElement).tagName === "INPUT") return;
        const cb = item.querySelector("input")!;
        cb.checked = !cb.checked;
        cb.dispatchEvent(new Event("change"));
      };

      const cb = item.createEl("input", {
        type: "checkbox",
        attr: { style: "cursor: pointer; flex-shrink: 0;" },
      });
      cb.checked = this.selectedBookIds.has(book.bookId);
      cb.addEventListener("change", () => {
        if (cb.checked) {
          this.selectedBookIds.add(book.bookId);
        } else {
          this.selectedBookIds.delete(book.bookId);
        }
        this.updateSyncBtnText();
      });

      item.createEl("span", {
        text: book.title,
        attr: { style: "flex: 1; font-size: 14px;" },
      });

      if (book.author) {
        item.createEl("span", {
          text: book.author,
          attr: { style: "font-size: 12px; color: var(--text-muted);" },
        });
      }
    }
  }

  private updateSyncBtnText(): void {
    const syncBtn = this.contentEl.querySelector("button:last-child") as HTMLButtonElement;
    if (syncBtn) {
      syncBtn.textContent = `同步选中 (${this.selectedBookIds.size})`;
    }
  }

  async waitForSelection(): Promise<string[] | null> {
    return new Promise((resolve) => {
      this.resolvePromise = resolve;
    });
  }

  onClose(): void {
    this.resolvePromise?.(null);
    this.contentEl.empty();
  }
}
