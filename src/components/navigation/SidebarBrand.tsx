import React from 'react';
import { Link, useInRouterContext } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';
import { AccountMenu } from '@/components/AccountMenu';

export const APP_NAME = 'Open Survey Builder';

interface SidebarBrandProps {
  collapsed?: boolean;
  className?: string;
  /** Show the account avatar (initials) at the right of the brand row; it opens the same menu as the bottom profile. */
  showAccountMenu?: boolean;
}

/** Application branding shown at the top of every sidebar: the app's existing mark next to its name. */
export function SidebarBrand({ collapsed = false, className, showAccountMenu = false }: SidebarBrandProps) {
  const inRouter = useInRouterContext();
  const content = (
    <>
      <span
        className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-2xl border border-border/70 bg-muted/[0.14]"
        aria-hidden="true"
      >
        <Sparkles size={16} className="text-foreground/80" />
      </span>
      {!collapsed && (
        <span className="min-w-0 truncate text-sm font-semibold leading-tight tracking-tight text-foreground" data-testid="app-brand-name">
          {APP_NAME}
        </span>
      )}
    </>
  );
  const rowClasses = cn(
    'flex h-14 flex-shrink-0 items-center gap-3 border-b border-border/60 px-4',
    collapsed && 'justify-center px-0',
    className,
  );
  const linkClasses = cn(
    'flex min-w-0 flex-1 items-center gap-3 self-stretch outline-none focus-visible:bg-muted/40',
    collapsed && 'flex-none justify-center',
  );

  if (!inRouter) {
    return <div className={rowClasses} data-testid="app-brand"><div className={linkClasses}>{content}</div></div>;
  }

  return (
    <div className={rowClasses}>
      <Link to="/dashboard" className={linkClasses} aria-label={`${APP_NAME} home`} data-testid="app-brand">
        {content}
      </Link>
      {showAccountMenu && !collapsed && (
        <div className="flex-shrink-0" data-testid="sidebar-top-account">
          <AccountMenu align="start" testId="sidebar-top-account-trigger" />
        </div>
      )}
    </div>
  );
}
