import React from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

function opensNewTab(href) {
  if (!href || href.startsWith("#")) return false;
  try {
    const url = new URL(href, window.location.origin);
    return ["http:", "https:"].includes(url.protocol) &&
      (url.origin !== window.location.origin || /\.pdf$/i.test(url.pathname));
  } catch {
    return false;
  }
}

function citationPlugin(ids) {
  const allowed = new Set(ids);
  function visit(node) {
    if (!node.children || ["link", "linkReference", "code", "inlineCode"].includes(node.type)) return;
    node.children = node.children.flatMap((child) => {
      if (child.type !== "text") {
        visit(child);
        return [child];
      }
      return child.value.split(/(\[[A-Za-z]?\d+\])/g).filter(Boolean).map((part) => {
        const id = part.match(/^\[([A-Za-z]?\d+)\]$/)?.[1];
        return id && allowed.has(id)
          ? { type: "link", url: `#citation-${id}`, children: [{ type: "text", value: part }] }
          : { type: "text", value: part };
      });
    });
  }
  return (tree) => visit(tree);
}

export const AnswerText = ({ text, ids, activeId, onCite, msgIndex }) => (
  <div className="space-y-3 text-[15px] leading-relaxed text-foreground/85" data-testid={`answer-text-${msgIndex}`}>
    <ReactMarkdown remarkPlugins={[remarkGfm, [citationPlugin, ids]]} components={{
      h1: ({ node, ...props }) => <h3 className="font-display text-base font-semibold text-foreground" {...props} />,
      h2: ({ node, ...props }) => <h3 className="font-display text-base font-semibold text-foreground" {...props} />,
      h3: ({ node, ...props }) => <h3 className="font-display text-base font-semibold text-foreground" {...props} />,
      p: ({ node, ...props }) => <p className="my-3" {...props} />,
      ul: ({ node, ...props }) => <ul className="my-3 list-disc space-y-1.5 pl-5" {...props} />,
      ol: ({ node, ...props }) => <ol className="my-3 list-decimal space-y-1.5 pl-5" {...props} />,
      table: ({ node, ...props }) => (
        <div className="scrollbar-thin my-3 max-w-full overflow-x-auto rounded-lg border border-border">
          <table className="w-full min-w-[32rem] border-collapse text-left text-sm" {...props} />
        </div>
      ),
      th: ({ node, ...props }) => <th className="border-b border-border bg-muted/70 px-3 py-2 align-top font-semibold text-foreground" {...props} />,
      td: ({ node, ...props }) => <td className="border-b border-border/60 px-3 py-2 align-top" {...props} />,
      strong: ({ node, ...props }) => <strong className="font-semibold text-foreground" {...props} />,
      code: ({ node, ...props }) => <code className="rounded bg-muted px-1 py-0.5 font-mono text-[13px]" {...props} />,
      a: ({ node, href, children, ...props }) => {
        const id = href?.match(/^#citation-([A-Za-z]?\d+)$/)?.[1];
        if (!id || !ids.includes(id)) {
          const newTab = opensNewTab(href);
          return <a href={href} {...props} className="font-medium text-primary underline-offset-2 hover:underline" target={newTab ? "_blank" : undefined} rel={newTab ? "noopener noreferrer" : undefined}>{children}</a>;
        }
        return (
          <button type="button" onClick={() => onCite(id)} data-testid={`citation-marker-${msgIndex}-${id}`}
            aria-label={`Show source ${id}`}
            className={`mx-0.5 inline-flex h-5 min-w-[22px] -translate-y-px items-center justify-center rounded-md border px-1 font-mono text-[11px] font-medium ${activeId === id ? "border-primary bg-primary text-primary-foreground" : "border-border text-primary hover:border-primary/60"}`}>
            {id}
          </button>
        );
      },
    }}>
      {text ?? ""}
    </ReactMarkdown>
  </div>
);
