import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

const SAFE_PROTOCOL_RE = /^(https?:|mailto:|#|\/)/i;

function safeUrlTransform(url) {
  if (!url) return '';
  const trimmed = url.trim();
  if (!SAFE_PROTOCOL_RE.test(trimmed)) {
    return '';
  }
  return trimmed;
}

const MARKDOWN_COMPONENTS = {
  a: ({ node: _node, href, children, ...props }) => {
    const safeHref = safeUrlTransform(href);
    if (!safeHref) {
      return <span className="md-blocked-link">{children}</span>;
    }
    const isExternal = /^https?:/i.test(safeHref);
    return (
      <a
        {...props}
        href={safeHref}
        target={isExternal ? '_blank' : undefined}
        rel={isExternal ? 'noopener noreferrer' : undefined}
      >
        {children}
      </a>
    );
  },
  img: ({ node: _node, src, alt }) => {
    const safeSrc = safeUrlTransform(src);
    if (!safeSrc) {
      return <span className="md-blocked-link">[blocked image]</span>;
    }
    return <img src={safeSrc} alt={alt || ''} loading="lazy" />;
  },
};

/**
 * Renders Markdown safely into React elements without ever inserting raw HTML.
 * - `rehype-raw` is intentionally omitted so raw HTML tags remain harmless text.
 * - `urlTransform` rejects javascript:, data:, and vbscript: URLs.
 */
export default function SafeMarkdown({ content, className = '' }) {
  if (!content || !content.trim()) {
    return <p className="md-empty">No content yet.</p>;
  }

  return (
    <div className={`md-content ${className}`.trim()}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        urlTransform={safeUrlTransform}
        skipHtml={false}
        components={MARKDOWN_COMPONENTS}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
