import React from 'react';
import { Link, useInRouterContext } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';

export const APP_NAME = 'Open Survey Builder';

interface SidebarBrandProps {
  collapsed?: boolean;
  className?: string;
}

/** Application branding shown at the top of every sidebar: the app's existing mark next to its name. */
export function SidebarBrand({ collapsed = false, className }: SidebarBrandProps) {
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
  const classes = cn(
    'flex h-14 flex-shrink-0 items-center gap-3 border-b border-border/60 px-4 outline-none focus-visible:bg-muted/40',
    collapsed && 'justify-center px-0',
    className,
  );

  return inRouter ? (
    <Link to="/dashboard" className={classes} aria-label={`${APP_NAME} home`} data-testid="app-brand">
      {content}
    </Link>
  ) : (
    <div className={classes} data-testid="app-brand">{content}</div>
  );
}
