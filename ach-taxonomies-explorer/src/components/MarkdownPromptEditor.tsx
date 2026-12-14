import { useRef, useState } from 'react';
import { Bold, Eye, Italic, Link2, List, Pencil } from 'lucide-react';

interface MarkdownPromptEditorProps {
  id: string;
  label: string;
  value: string;
  placeholder: string;
  onChange: (next: string) => void;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatInlineMarkdown(raw: string): string {
  let out = escapeHtml(raw);
  // Inline code
  out = out.replace(/`([^`]+)`/g, '<code class="rounded bg-stone-100 px-1 py-0.5 font-mono text-[11px]">$1</code>');
  // Bold
  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  // Italic
  out = out.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  // Links (http/https only)
  out = out.replace(
    /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,
    '<a href="$2" target="_blank" rel="noreferrer" class="text-teal-800 underline hover:text-teal-950">$1</a>',
  );
  return out;
}

function renderSimpleMarkdown(source: string): string {
  const lines = source.split('\n');
  const htmlParts: string[] = [];
  let inList = false;

  for (const line of lines) {
    const trimmed = line.trim();
    const bulletMatch = /^[-*]\s+(.*)$/.exec(trimmed);
    if (bulletMatch) {
      if (!inList) {
        htmlParts.push('<ul class="list-disc pl-4 space-y-0.5">');
        inList = true;
      }
      htmlParts.push(`<li>${formatInlineMarkdown(bulletMatch[1])}</li>`);
      continue;
    }

    if (inList) {
      htmlParts.push('</ul>');
      inList = false;
    }

    if (trimmed.length === 0) {
      continue;
    }

    const headingMatch = /^#{1,3}\s+(.*)$/.exec(trimmed);
    if (headingMatch) {
      htmlParts.push(`<p class="font-semibold text-slate-900">${formatInlineMarkdown(headingMatch[1])}</p>`);
    } else {
      htmlParts.push(`<p>${formatInlineMarkdown(trimmed)}</p>`);
    }
  }

  if (inList) {
    htmlParts.push('</ul>');
  }

  return htmlParts.join('');
}

export function MarkdownPromptEditor({
  id,
  label,
  value,
  placeholder,
  onChange,
}: MarkdownPromptEditorProps) {
  const [mode, setMode] = useState<'write' | 'preview'>('write');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const wrapSelection = (before: string, after: string, fallback: string) => {
    const el = textareaRef.current;
    if (!el) {
      onChange(`${value}${before}${fallback}${after}`);
      return;
    }
    const start = el.selectionStart ?? value.length;
    const end = el.selectionEnd ?? value.length;
    const selected = value.slice(start, end) || fallback;
    const next = `${value.slice(0, start)}${before}${selected}${after}${value.slice(end)}`;
    onChange(next);
    window.requestAnimationFrame(() => {
      el.focus();
      const cursorStart = start + before.length;
      el.setSelectionRange(cursorStart, cursorStart + selected.length);
    });
  };

  const insertBullet = () => {
    const el = textareaRef.current;
    if (!el) {
      onChange(value ? `${value}\n- ` : '- ');
      return;
    }
    const start = el.selectionStart ?? value.length;
    const prefix = start > 0 && value[start - 1] !== '\n' ? '\n- ' : '- ';
    const next = `${value.slice(0, start)}${prefix}${value.slice(start)}`;
    onChange(next);
    window.requestAnimationFrame(() => {
      el.focus();
      const pos = start + prefix.length;
      el.setSelectionRange(pos, pos);
    });
  };

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-xs font-medium text-slate-700">
          {label}
        </label>
        <div className="inline-flex rounded-md border border-stone-200 bg-stone-50 p-0.5 text-[11px]">
          <button
            type="button"
            onClick={() => setMode('write')}
            className={`inline-flex items-center gap-1 rounded px-2 py-0.5 font-medium transition ${
              mode === 'write'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Pencil className="h-3 w-3" aria-hidden="true" />
            Write
          </button>
          <button
            type="button"
            onClick={() => setMode('preview')}
            className={`inline-flex items-center gap-1 rounded px-2 py-0.5 font-medium transition ${
              mode === 'preview'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Eye className="h-3 w-3" aria-hidden="true" />
            Preview
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-lg border border-stone-300 bg-white focus-within:border-teal-600 focus-within:ring-1 focus-within:ring-teal-600">
        {mode === 'write' && (
          <div className="flex items-center gap-1 border-b border-stone-200 bg-stone-50 px-2 py-1">
            <button
              type="button"
              onClick={() => wrapSelection('**', '**', 'bold text')}
              title="Bold"
              aria-label={`Bold (${label})`}
              className="rounded p-1 text-slate-600 hover:bg-stone-200/70 hover:text-slate-900"
            >
              <Bold className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => wrapSelection('*', '*', 'italic text')}
              title="Italic"
              aria-label={`Italic (${label})`}
              className="rounded p-1 text-slate-600 hover:bg-stone-200/70 hover:text-slate-900"
            >
              <Italic className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={insertBullet}
              title="Bullet list"
              aria-label={`Bullet list (${label})`}
              className="rounded p-1 text-slate-600 hover:bg-stone-200/70 hover:text-slate-900"
            >
              <List className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => wrapSelection('[', '](https://)', 'source link')}
              title="Insert link"
              aria-label={`Insert link (${label})`}
              className="rounded p-1 text-slate-600 hover:bg-stone-200/70 hover:text-slate-900"
            >
              <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <span className="ml-auto text-[10px] text-slate-400">Markdown supported</span>
          </div>
        )}

        {mode === 'write' ? (
          <textarea
            ref={textareaRef}
            id={id}
            rows={4}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className="block w-full resize-y border-0 px-2.5 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none"
          />
        ) : (
          <div className="min-h-[92px] space-y-1.5 px-2.5 py-2 text-xs leading-relaxed text-slate-800">
            {value.trim() ? (
              <div
                className="space-y-1.5"
                dangerouslySetInnerHTML={{ __html: renderSimpleMarkdown(value) }}
              />
            ) : (
              <p className="italic text-slate-400">Nothing entered yet.</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
