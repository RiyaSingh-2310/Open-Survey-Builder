import React from 'react';
import { APP_SIDEBAR_WIDTH, Sidebar, useSidebar } from '@/components/ui/sidebar';
import { SidebarBrand } from '@/components/navigation/SidebarBrand';
import { SidebarNav } from '@/components/navigation/SidebarNav';
import UserProfile from '@/components/UserProfile';

/** Sidebar of the Admin page: the same branding, navigation and account block as the survey workspace. */
export function AdminSidebar({ onOpenSettings }: { onOpenSettings: () => void }) {
  const { collapsed, setMobileOpen } = useSidebar();
  return (
    <Sidebar
      style={{ '--sidebar-width': APP_SIDEBAR_WIDTH, '--sidebar-width-icon': '4rem' } as React.CSSProperties}
      className="flex-col border-r border-border/60 bg-background/95 supports-[backdrop-filter]:bg-background/88 md:sticky md:top-0 md:h-screen md:self-start"
      collapsible="icon"
      data-testid="admin-sidebar"
    >
      <SidebarBrand collapsed={collapsed} />
      <SidebarNav
        className="border-b border-border/60 py-3"
        onOpenSettings={() => {
          setMobileOpen(false);
          onOpenSettings();
        }}
      />
      <div className="flex-1" />
      <div className="flex-shrink-0 border-t border-border/60">
        <UserProfile compact={collapsed} />
      </div>
    </Sidebar>
  );
}
