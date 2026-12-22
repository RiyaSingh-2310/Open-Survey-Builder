import * as React from 'react';
import { PanelLeft } from 'lucide-react';
import { useInRouterContext, useLocation } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { useIsMobile } from '@/hooks/use-mobile';

/** Width of the permanent sidebar column; the fixed app header starts where it ends. */
export const APP_SIDEBAR_WIDTH = '15.5rem';

type SidebarState = 'expanded' | 'collapsed';

type SidebarContextValue = {
  open: boolean;
  setOpen: React.Dispatch<React.SetStateAction<boolean>>;
  /** Below the md breakpoint the sidebar is an off-canvas drawer instead of a permanent column. */
  isMobile: boolean;
  mobileOpen: boolean;
  setMobileOpen: React.Dispatch<React.SetStateAction<boolean>>;
  collapsed: boolean;
  collapsedWidth: number;
  state: SidebarState;
};

const SidebarContext = React.createContext<SidebarContextValue | null>(null);

export function useSidebar() {
  const context = React.useContext(SidebarContext);

  if (!context) {
    throw new Error('useSidebar must be used within a SidebarProvider');
  }

  return context;
}

export function SidebarProvider({
  children,
  collapsible = false,
  collapsedWidth = 64,
  defaultOpen = true,
}: {
  children: React.ReactNode;
  collapsible?: boolean | 'icon';
  collapsedWidth?: number;
  defaultOpen?: boolean;
}) {
  const isMobile = useIsMobile();
  const inRouter = useInRouterContext();
  const [open, setOpen] = React.useState(defaultOpen);
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const collapsed = !isMobile && Boolean(collapsible) && !open;

  // The drawer never stays open once the viewport grows past the mobile breakpoint.
  React.useEffect(() => {
    if (!isMobile) setMobileOpen(false);
  }, [isMobile]);

  const value = React.useMemo<SidebarContextValue>(() => ({
    open,
    setOpen,
    isMobile,
    mobileOpen,
    setMobileOpen,
    collapsed,
    collapsedWidth,
    state: collapsed ? 'collapsed' : 'expanded',
  }), [collapsed, collapsedWidth, isMobile, mobileOpen, open]);

  return (
    <SidebarContext.Provider value={value}>
      {inRouter && <CloseDrawerOnNavigation onNavigate={() => setMobileOpen(false)} />}
      <div
        data-sidebar-state={value.state}
        className="flex min-h-0 min-w-0 flex-1"
      >
        {children}
      </div>
    </SidebarContext.Provider>
  );
}

function CloseDrawerOnNavigation({ onNavigate }: { onNavigate: () => void }) {
  const location = useLocation();
  const first = React.useRef(true);
  React.useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    onNavigate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname, location.search]);
  return null;
}

export const Sidebar = React.forwardRef<HTMLElement, React.HTMLAttributes<HTMLElement> & {
  collapsible?: boolean | 'icon';
}>(({ className, children, ...props }, ref) => {
  const { collapsed, collapsedWidth, isMobile, mobileOpen, setMobileOpen } = useSidebar();

  React.useEffect(() => {
    if (!isMobile || !mobileOpen) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isMobile, mobileOpen, setMobileOpen]);

  if (isMobile) {
    // Off-canvas drawer below the fixed 3.5rem app header.
    return (
      <>
        {mobileOpen && (
          <div
            aria-hidden="true"
            data-testid="sidebar-backdrop"
            className="fixed inset-x-0 bottom-0 top-14 z-30 bg-black/40"
            onClick={() => setMobileOpen(false)}
          />
        )}
        <aside
          ref={ref}
          id="app-sidebar"
          data-mobile="true"
          data-open={mobileOpen ? 'true' : 'false'}
          aria-hidden={!mobileOpen}
          // `inert` keeps the closed drawer out of the tab order.
          {...(mobileOpen ? {} : { inert: '' as unknown as boolean })}
          className={cn(
            'fixed bottom-0 left-0 top-14 z-40 flex w-[min(18rem,85vw)] flex-col bg-background transition-transform duration-200 ease-out',
            mobileOpen ? 'translate-x-0 shadow-xl' : '-translate-x-full',
            className,
            // Pinned between the header (top-14) and the bottom edge: a `h-full` from the caller would make it a
            // full viewport tall and push the profile / Log out block off the bottom of the screen.
            'h-auto',
            // The drawer overlays content, so it must be opaque.
            'bg-background supports-[backdrop-filter]:bg-background',
          )}
          {...props}
          style={{ ...props.style, width: undefined }}
        >
          {children}
        </aside>
      </>
    );
  }

  return (
    <aside
      ref={ref}
      data-collapsed={collapsed ? 'true' : 'false'}
      className={cn(
        'flex h-full flex-shrink-0 flex-col transition-[width] duration-200 ease-out',
        collapsed ? `w-[${collapsedWidth}px]` : 'w-[var(--sidebar-width,16rem)]',
        className,
      )}
      style={{
        width: collapsed ? collapsedWidth : undefined,
        ...props.style,
      }}
      {...props}
    >
      {children}
    </aside>
  );
});
Sidebar.displayName = 'Sidebar';

export const SidebarInset = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn('flex min-h-0 min-w-0 flex-1 flex-col', className)}
      {...props}
    />
  ),
);
SidebarInset.displayName = 'SidebarInset';

export const SidebarContent = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn('flex min-h-0 flex-1 flex-col overflow-y-auto overflow-x-hidden', className)}
      {...props}
    />
  ),
);
SidebarContent.displayName = 'SidebarContent';

export const SidebarGroup = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn('flex flex-col', className)}
      {...props}
    />
  ),
);
SidebarGroup.displayName = 'SidebarGroup';

export const SidebarGroupLabel = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn('px-2 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground', className)}
      {...props}
    />
  ),
);
SidebarGroupLabel.displayName = 'SidebarGroupLabel';

export const SidebarGroupContent = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn('flex flex-col gap-1', className)}
      {...props}
    />
  ),
);
SidebarGroupContent.displayName = 'SidebarGroupContent';

export const SidebarMenu = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn('flex flex-col gap-1', className)}
      {...props}
    />
  ),
);
SidebarMenu.displayName = 'SidebarMenu';

export const SidebarMenuItem = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn('list-none', className)}
      {...props}
    />
  ),
);
SidebarMenuItem.displayName = 'SidebarMenuItem';

export const SidebarMenuButton = React.forwardRef<HTMLButtonElement, React.ButtonHTMLAttributes<HTMLButtonElement>>(
  ({ className, type = 'button', ...props }, ref) => (
    <button
      ref={ref}
      type={type}
      className={cn(
        'flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-sm transition-colors hover:bg-muted/60',
        className,
      )}
      {...props}
    />
  ),
);
SidebarMenuButton.displayName = 'SidebarMenuButton';

export function SidebarTrigger({
  className,
  ...props
}: React.ComponentProps<typeof Button>) {
  const { setOpen, isMobile, setMobileOpen, mobileOpen } = useSidebar();

  return (
    <Button
      variant="ghost"
      size="icon"
      className={cn('h-8 w-8', className)}
      aria-label={isMobile ? 'Toggle navigation' : 'Toggle sidebar'}
      aria-expanded={isMobile ? mobileOpen : undefined}
      aria-controls={isMobile ? 'app-sidebar' : undefined}
      onClick={() => (isMobile ? setMobileOpen((current) => !current) : setOpen((current) => !current))}
      {...props}
    >
      <PanelLeft className="h-4 w-4" />
    </Button>
  );
}

export default Sidebar;
