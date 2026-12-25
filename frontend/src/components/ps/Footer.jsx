import { LINKS } from "../../lib/config";

const link = "text-xs text-muted-foreground transition-colors hover:text-foreground";

export const Footer = () => (
  <footer data-testid="site-footer" className="border-t border-border">
    <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-1 px-4 py-3">
      <p className="text-xs text-muted-foreground">
        Not financial or legal advice. Verify important details against the original policy.
      </p>
      <nav className="ml-auto flex items-center gap-4" aria-label="Project links">
        {LINKS.liveDemo && <a href={LINKS.liveDemo} target="_blank" rel="noopener noreferrer" data-testid="live-deployment-link" className={link}>Live</a>}
        {LINKS.github && <a href={LINKS.github} target="_blank" rel="noopener noreferrer" data-testid="github-repo-link" className={link}>Source</a>}
        {LINKS.author && <a href={LINKS.author} target="_blank" rel="noopener noreferrer" data-testid="author-link" className={link}>@{LINKS.authorName || "author"}</a>}
      </nav>
    </div>
  </footer>
);
