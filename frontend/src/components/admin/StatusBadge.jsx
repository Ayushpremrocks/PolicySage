const GREEN = "bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:border-emerald-500/30";
const AMBER = "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:border-amber-500/30";
const BLUE = "bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-500/10 dark:text-sky-300 dark:border-sky-500/30";
const RED = "bg-red-50 text-red-800 border-red-200 dark:bg-red-500/10 dark:text-red-300 dark:border-red-500/30";
const GREY = "bg-muted text-muted-foreground border-border";

const STYLES = {
  published: GREEN,
  completed: GREEN,
  pending_approval: AMBER,
  processing: BLUE,
  parsing: BLUE,
  chunking: BLUE,
  indexing: BLUE,
  verifying: BLUE,
  queued: BLUE,
  failed: RED,
  cleanup_failed: RED,
  withdrawn: GREY,
};
const WORKING = new Set(["processing", "parsing", "chunking", "indexing", "verifying", "queued"]);

export const StatusBadge = ({ status, testid }) => (
  <span data-testid={testid} className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2 py-0.5 text-xs font-semibold ${STYLES[status] ?? GREY}`}>
    {WORKING.has(status) && <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-current" aria-hidden="true" />}
    {String(status).replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase())}
  </span>
);
