import { Link, NavLink, useLocation } from "react-router-dom";
import { Github } from "lucide-react";
import { Logo } from "./Bits";
import { ThemeToggle } from "./ThemeToggle";
import { LINKS } from "../../lib/config";

const navText = ({ isActive }) =>
  `whitespace-nowrap px-2 py-1 text-sm transition-colors ${isActive ? "text-foreground" : "text-muted-foreground hover:text-foreground"}`;

export const Header = () => {
  const { pathname } = useLocation();
  const onAdmin = pathname.startsWith("/admin");
  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-2 px-4">
        <Link to="/" data-testid="app-logo" className="flex items-center gap-2.5">
          <Logo />
          <span className="text-[15px] font-semibold tracking-tight text-foreground">PolicySage</span>
          {onAdmin && <span className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">/ admin</span>}
        </Link>
        <nav className="ml-auto flex items-center gap-1 sm:gap-2" aria-label="Main">
          {pathname !== "/" && <span className="hidden sm:inline"><NavLink to="/" end data-testid="live-demo-nav-link" className={navText}>Chat</NavLink></span>}
          <NavLink to="/about" data-testid="about-nav-link" className={navText}>About</NavLink>
          <NavLink to="/admin" data-testid="admin-nav-link" className={navText}>Admin</NavLink>
          {LINKS.github && (
            <a href={LINKS.github} target="_blank" rel="noopener noreferrer" aria-label="PolicySage on GitHub" title="Source on GitHub"
              data-testid="header-github-link"
              className="hidden h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:text-foreground sm:inline-flex">
              <Github size={16} aria-hidden="true" />
            </a>
          )}
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
};
