import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import 'katex/dist/katex.min.css';
import { Check, Copy } from 'lucide-react';

interface Props {
  content: string;
}

const CODE_TOKEN_RE = /(\/\/.*$|#.*$|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`|\b(?:const|let|var|function|return|if|else|for|while|class|import|export|from|def|print|async|await|try|catch|new|true|false|null|undefined|None|True|False)\b|\b\d+(?:\.\d+)?\b)/;

function renderHighlightedLine(line: string, lineIdx: number): React.ReactNode {
  const parts = line.split(CODE_TOKEN_RE);
  return (
    <React.Fragment key={lineIdx}>
      {parts.map((part, idx) => {
        if (!part) return null;
        if (part.startsWith('//') || part.startsWith('#')) {
          return <span key={idx} className="text-slate-500 italic">{part}</span>;
        }
        if (/^["'`]/.test(part)) {
          return <span key={idx} className="text-emerald-300">{part}</span>;
        }
        if (/^\d+(?:\.\d+)?$/.test(part)) {
          return <span key={idx} className="text-amber-300">{part}</span>;
        }
        if (/^(?:const|let|var|function|return|if|else|for|while|class|import|export|from|def|print|async|await|try|catch|new|true|false|null|undefined|None|True|False)$/.test(part)) {
          return <span key={idx} className="text-sky-300 font-medium">{part}</span>;
        }
        return <React.Fragment key={idx}>{part}</React.Fragment>;
      })}
      {'\n'}
    </React.Fragment>
  );
}

function CodeBlock({ className, children }: { className?: string; children?: React.ReactNode }) {
  const [copied, setCopied] = useState(false);
  const langMatch = /language-([\w-]+)/.exec(className || '');
  const lang = langMatch?.[1] ?? 'code';
  const rawCode = String(children ?? '').replace(/\n$/, '');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(rawCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard unavailable
    }
  };

  return (
    <div className="my-3 rounded-xl overflow-hidden border border-slate-700/60 bg-slate-950/90 text-slate-100">
      <div className="flex items-center justify-between px-3 py-1.5 text-[11px] border-b border-slate-800 bg-slate-900/90">
        <span className="font-mono-num uppercase tracking-wide text-slate-400">{lang}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 text-slate-300 hover:text-white transition-colors"
          aria-label="Copy code block"
        >
          {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
      <pre className="p-3 overflow-x-auto text-xs leading-relaxed font-mono-num">
        <code>{rawCode.split('\n').map((line, i) => renderHighlightedLine(line, i))}</code>
      </pre>
    </div>
  );
}

export function MarkdownMessage({ content }: Props) {
  return (
    <div className="prose-eduplay text-sm leading-relaxed space-y-2.5 break-words">
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[rehypeKatex]}
        components={{
          h1: ({ children }) => <h2 className="font-display text-lg font-bold mt-3 mb-1">{children}</h2>,
          h2: ({ children }) => <h3 className="font-display text-base font-bold mt-3 mb-1">{children}</h3>,
          h3: ({ children }) => <h4 className="font-display text-sm font-bold mt-2 mb-1">{children}</h4>,
          p: ({ children }) => <p className="leading-relaxed">{children}</p>,
          ul: ({ children }) => <ul className="list-disc pl-5 space-y-1">{children}</ul>,
          ol: ({ children }) => <ol className="list-decimal pl-5 space-y-1">{children}</ol>,
          li: ({ children }) => <li className="leading-relaxed">{children}</li>,
          blockquote: ({ children }) => (
            <blockquote
              className="pl-3 py-1 border-l-2 italic text-xs opacity-90"
              style={{ borderColor: 'var(--accent)' }}
            >
              {children}
            </blockquote>
          ),
          table: ({ children }) => (
            <div className="my-2 overflow-x-auto rounded-xl border" style={{ borderColor: 'var(--border-subtle)' }}>
              <table className="w-full text-xs border-collapse">{children}</table>
            </div>
          ),
          thead: ({ children }) => (
            <thead style={{ backgroundColor: 'var(--bg-surface)' }}>{children}</thead>
          ),
          th: ({ children }) => (
            <th className="text-left font-semibold px-3 py-2 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td className="px-3 py-2 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
              {children}
            </td>
          ),
          hr: () => <hr className="my-3 opacity-30" style={{ borderColor: 'var(--border-subtle)' }} />,
          a: ({ href, children }) => {
            const safeHref = href && /^https?:\/\//i.test(href) ? href : undefined;
            if (!safeHref) return <span>{children}</span>;
            return (
              <a
                href={safeHref}
                target="_blank"
                rel="noopener noreferrer"
                className="underline font-medium"
                style={{ color: 'var(--accent)' }}
              >
                {children}
              </a>
            );
          },
          code: ({ className, children, ...props }) => {
            const isBlock = Boolean(className) || String(children ?? '').includes('\n');
            if (isBlock) {
              return <CodeBlock className={className}>{children}</CodeBlock>;
            }
            return (
              <code
                {...props}
                className="px-1.5 py-0.5 rounded-md font-mono-num text-[0.88em]"
                style={{ backgroundColor: 'var(--bg-surface)', color: 'var(--accent)' }}
              >
                {children}
              </code>
            );
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
