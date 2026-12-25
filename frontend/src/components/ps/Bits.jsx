// Monochrome mark: a document outline with one accent line. Inherits the text colour.
export const Logo = ({ size = 26 }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" className="shrink-0">
    <rect width="32" height="32" rx="7" className="fill-foreground" />
    <path d="M11 8.5h7l3.5 3.5v11.5h-10.5z" fill="none" className="stroke-background" strokeWidth="1.6" strokeLinejoin="round" />
    <path d="M14 17h5M14 20h3" className="stroke-emerald-400 dark:stroke-emerald-600" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);

export const ExampleBadge = ({ children = "Example", testid }) => (
  <span data-testid={testid} className="inline-flex items-center rounded border border-border px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
    {children}
  </span>
);

export const pageText = (c) => {
  if (!c?.pageStart) return null;
  return c.pageEnd && c.pageEnd !== c.pageStart ? `pp. ${c.pageStart}–${c.pageEnd}` : `p. ${c.pageStart}`;
};
