import React from 'react';
import { Link, useInRouterContext, useLocation } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { useSidebar } from '@/components/ui/sidebar';
import { useAccountSummary } from '@/hooks/useAccountSummary';
import { useAccountActions } from '@/hooks/useAccountActions';
import { buildSidebarNavItems, type SidebarNavItem } from './sidebar-nav-items';

const itemClasses = (active: boolean, collapsed: boolean) => cn(
  'group flex h-9 w-full items-center gap-3 rounded-lg px-2.5 text-sm font-medium outline-none transition-colors',
  'focus-visible:ring-2 focus-visible:ring-foreground/20',
  active
    ? 'bg-accent text-accent-foreground'
    : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground',
  collapsed && 'justify-center px-0',
);

interface SidebarNavViewProps {
  items: SidebarNavItem[];
  activePath: string | null;
  collapsed?: boolean;
  renderLink?: boolean;
  className?: string;
}

export function SidebarNavView({ items, activePath, collapsed = false, renderLink = true, className }: SidebarNavViewProps) {
  const isActive = (item: SidebarNavItem) => Boolean(item.to && activePath && (activePath === item.to || activePath.startsWith(`${item.to}/`)));

  return (
    <nav aria-label="Main" className={cn("flex flex-col gap-1 px-3 py-2", className)} data-testid="sidebar-nav">
      {items.map((item) => {
        const Icon = item.icon;
        const active = isActive(item);
        const inner = (
          <>
            <Icon className="h-4 w-4 flex-shrink-0" strokeWidth={2} aria-hidden="true" />
            {!collapsed && <span className="min-w-0 truncate">{item.label}</span>}
          </>
        );
        const common = {
          'data-testid': `sidebar-nav-${item.id}`,
          'aria-label': item.ariaLabel ?? (collapsed ? item.label : undefined),
          title: collapsed ? item.label : undefined,
          className: itemClasses(active, collapsed),
        };

        if (item.to && renderLink) {
          return (
            <Link key={item.id} to={item.to} aria-current={active ? 'page' : undefined} {...common}>
              {inner}
            </Link>
          );
        }
        return (
          <button key={item.id} type="button" onClick={item.onSelect} {...common}>
            {inner}
          </button>
        );
      })}
    </nav>
  );
}

function RoutedSidebarNav({ collapsed, onOpenSettings, showSettings, className }: { collapsed: boolean; onOpenSettings?: () => void; showSettings: boolean; className?: string }) {
  const { isAdmin } = useAccountSummary();
  const { openProfileSettings } = useAccountActions();
  const { pathname } = useLocation();
  const items = buildSidebarNavItems({ isAdmin, onOpenSettings: showSettings ? (onOpenSettings ?? (() => void openProfileSettings())) : undefined });
  return <SidebarNavView items={items} activePath={pathname} collapsed={collapsed} className={className} />;
}

/**
 * Primary navigation at the top of the sidebar: Dashboard, Admin (administrators) and Settings.
 * `onOpenSettings` replaces the default (open Account Settings inside the survey editor) for pages that show them in place.
 */
export function SidebarNav({ onOpenSettings, showSettings = true, className }: { onOpenSettings?: () => void; showSettings?: boolean; className?: string } = {}) {
  const { collapsed } = useSidebar();
  const inRouter = useInRouterContext();
  if (!inRouter) {
    return <SidebarNavView items={buildSidebarNavItems({ isAdmin: false, onOpenSettings: showSettings ? () => undefined : undefined })} activePath={null} collapsed={collapsed} renderLink={false} />;
  }
  return <RoutedSidebarNav collapsed={collapsed} onOpenSettings={onOpenSettings} showSettings={showSettings} className={className} />;
}
