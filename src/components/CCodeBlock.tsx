import { Fragment, type ReactNode } from 'react';

interface CCodeBlockProps {
  code: string;
  showLineNumbers?: boolean;
  maxHeight?: number;
}

const C_KEYWORDS = new Set([
  'for',
  'while',
  'do',
  'if',
  'else',
  'switch',
  'case',
  'default',
  'break',
  'continue',
  'return',
  'struct',
  'typedef',
  'static',
  'const',
  'extern',
  'register',
  'auto',
  'sizeof',
  'enum',
  'union',
]);

const C_TYPES = new Set([
  'int',
  'char',
  'float',
  'double',
  'void',
  'long',
  'short',
  'unsigned',
  'signed',
  'size_t',
  'bool',
]);

const TOKEN_REGEX =
  /(\/\/.*$|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|#\s*[a-zA-Z_]\w*(?:\s*<[^>]+>)?|\b\d+(?:\.\d+)?\b|\b[a-zA-Z_]\w*(?=\s*\()|\b[a-zA-Z_]\w*\b)/gm;

function highlightLine(line: string): ReactNode[] {
  const parts: ReactNode[] = [];
  let lastIdx = 0;
  let match: RegExpExecArray | null;
  TOKEN_REGEX.lastIndex = 0;

  while ((match = TOKEN_REGEX.exec(line)) !== null) {
    if (match.index > lastIdx) {
      parts.push(line.slice(lastIdx, match.index));
    }

    const tok = match[0];
    let className = '';

    if (tok.startsWith('//') || tok.startsWith('/*')) {
      className = 'c-tok-comment';
    } else if (tok.startsWith('#')) {
      className = 'c-tok-directive';
    } else if (tok.startsWith('"') || tok.startsWith("'")) {
      className = 'c-tok-string';
    } else if (/^\d/.test(tok)) {
      className = 'c-tok-number';
    } else if (C_KEYWORDS.has(tok)) {
      className = 'c-tok-keyword';
    } else if (C_TYPES.has(tok)) {
      className = 'c-tok-type';
    } else if (line.slice(match.index + tok.length).trimStart().startsWith('(')) {
      className = 'c-tok-func';
    }

    if (className) {
      parts.push(
        <span key={match.index} className={className}>
          {tok}
        </span>
      );
    } else {
      parts.push(tok);
    }

    lastIdx = match.index + tok.length;
  }

  if (lastIdx < line.length) {
    parts.push(line.slice(lastIdx));
  }

  return parts.length > 0 ? parts : [' '];
}

export function CCodeBlock({ code, showLineNumbers = true, maxHeight }: CCodeBlockProps) {
  const lines = (code || '').replace(/\r\n/g, '\n').split('\n');

  return (
    <div
      className="font-mono"
      style={{
        overflowX: 'auto',
        overflowY: maxHeight ? 'auto' : 'visible',
        maxHeight,
        fontSize: '0.88rem',
        lineHeight: 1.65,
        background: '#020614',
      }}
    >
      <pre className="m-0 p-3 text-light" style={{ background: 'transparent' }}>
        {lines.map((line, idx) => (
          <Fragment key={idx}>
            <div className="d-flex">
              {showLineNumbers && (
                <span
                  className="text-secondary user-select-none pe-3 text-end"
                  style={{ minWidth: 34, opacity: 0.45 }}
                >
                  {idx + 1}
                </span>
              )}
              <span style={{ whiteSpace: 'pre' }}>{highlightLine(line)}</span>
            </div>
          </Fragment>
        ))}
      </pre>
    </div>
  );
}
