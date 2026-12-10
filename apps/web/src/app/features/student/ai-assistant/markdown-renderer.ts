import { Marked, Tokens } from 'marked';

const ALLOWED_PROTOCOLS = new Set(['http:', 'https:', 'mailto:']);

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isSafeUrl(href?: string | null): boolean {
  if (!href) return false;
  const trimmed = href.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed, 'https://urguru.invalid');
    if (trimmed.startsWith('//')) return false;
    return ALLOWED_PROTOCOLS.has(parsed.protocol);
  } catch {
    return false;
  }
}

function createAssistantMarked(): Marked {
  const instance = new Marked({
    gfm: true,
    breaks: true,
  });

  instance.use({
    renderer: {
      html({ text }: Tokens.HTML | Tokens.Tag): string {
        return escapeHtml(text);
      },
      link(token: Tokens.Link): string {
        const label = this.parser.parseInline(token.tokens);
        if (!isSafeUrl(token.href)) {
          return `<span class="md-unsafe-link">${label}</span>`;
        }
        const safeHref = escapeHtml(token.href.trim());
        const titleAttr = token.title ? ` title="${escapeHtml(token.title)}"` : '';
        return `<a href="${safeHref}"${titleAttr} target="_blank" rel="noopener noreferrer">${label}</a>`;
      },
      table(token: Tokens.Table): string {
        let header = '';
        let cell = '';
        for (let j = 0; j < token.header.length; j++) {
          cell += this.tablecell(token.header[j]);
        }
        header += this.tablerow({ text: cell });

        let body = '';
        for (let j = 0; j < token.rows.length; j++) {
          const row = token.rows[j];
          let rowCells = '';
          for (let k = 0; k < row.length; k++) {
            rowCells += this.tablecell(row[k]);
          }
          body += this.tablerow({ text: rowCells });
        }
        const bodySection = body ? `<tbody>${body}</tbody>` : '';
        return `<div class="md-table-wrap"><table><thead>${header}</thead>${bodySection}</table></div>\n`;
      },
    },
  });

  return instance;
}

const assistantMarked = createAssistantMarked();

/**
 * Renders untrusted assistant Markdown to sanitized-ready HTML without mutating
 * the original raw response string. Raw HTML is escaped and unsafe link schemes
 * are neutralized; Angular's built-in DomSanitizer remains active on [innerHTML].
 */
export function renderAssistantMarkdown(markdown: string): string {
  if (!markdown) return '';
  return assistantMarked.parse(markdown, { async: false });
}
