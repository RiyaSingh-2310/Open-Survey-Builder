import { LayoutDashboard, Settings, Shield, type LucideIcon } from 'lucide-react';

export type SidebarNavItemId = 'dashboard' | 'admin' | 'settings';

export interface SidebarNavItem {
  id: SidebarNavItemId;
  label: string;
  /** Accessible name when it should be more specific than the visible label. */
  ariaLabel?: string;
  icon: LucideIcon;
  /** Route to open; items without one run `onSelect` instead. */
  to?: string;
  onSelect?: () => void;
}

/** Which items to show for the current account. Dashboard is always first; Admin only for administrators. */
export const buildSidebarNavItems = (options: { isAdmin: boolean; onOpenSettings: () => void }): SidebarNavItem[] => [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, to: '/dashboard' },
  ...(options.isAdmin ? [{ id: 'admin' as const, label: 'Admin', icon: Shield, to: '/admin' }] : []),
  { id: 'settings', label: 'Settings', ariaLabel: 'Account settings', icon: Settings, onSelect: options.onOpenSettings },
];
