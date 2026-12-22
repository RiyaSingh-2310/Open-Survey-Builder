import React from 'react';
import { LogOut, Settings, Shield } from 'lucide-react';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useAccountActions } from '@/hooks/useAccountActions';
import { useAccountSummary } from '@/hooks/useAccountSummary';

/**
 * Top-right account menu: the avatar opens a dropdown with the account's initials / photo, full name and email,
 * Profile Settings, Admin Panel (admins) and Log out. Closes on an outside press, Escape or after choosing an item.
 */
export const AccountMenu: React.FC<{ align?: 'start' | 'center' | 'end'; testId?: string }> = ({ align = 'end', testId = 'account-menu-trigger' }) => {
  const { user, fullName, email, initials, avatarUrl, isAdmin } = useAccountSummary();
  const { logout, openProfileSettings, navigate } = useAccountActions();

  if (!user) return null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={`Account menu for ${fullName}`}
          data-testid={testId}
          className="relative rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          <Avatar className="h-8 w-8 border-2 border-white">
            <AvatarImage src={avatarUrl || undefined} alt="" />
            <AvatarFallback className="bg-foreground text-[11px] font-semibold uppercase text-background">
              {initials}
            </AvatarFallback>
          </Avatar>
          <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border border-white bg-green-400" aria-hidden="true" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align={align}
        sideOffset={8}
        collisionPadding={8}
        className="w-72 max-w-[calc(100vw-1rem)] rounded-2xl p-0 z-[60]"
        data-testid="account-menu"
      >
        <div className="flex items-center gap-3 p-4">
          <Avatar className="h-11 w-11">
            <AvatarImage src={avatarUrl || undefined} alt="" />
            <AvatarFallback className="bg-foreground text-sm font-semibold uppercase text-background">
              {initials}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <p className="truncate text-sm font-semibold" data-testid="account-menu-name">{fullName}</p>
              {isAdmin && <Badge variant="secondary" className="bg-green-100 text-xs text-green-800">Admin</Badge>}
            </div>
            <p className="truncate text-xs text-muted-foreground" data-testid="account-menu-email">{email}</p>
          </div>
        </div>
        <DropdownMenuSeparator className="my-0" />
        <div className="p-1">
          <DropdownMenuItem onClick={openProfileSettings} className="flex cursor-pointer items-center gap-2 rounded-xl">
            <Settings className="h-4 w-4" />
            <span>Profile Settings</span>
          </DropdownMenuItem>
          {isAdmin && (
            <DropdownMenuItem onClick={() => navigate('/admin')} className="flex cursor-pointer items-center gap-2 rounded-xl">
              <Shield className="h-4 w-4" />
              <span>Admin Panel</span>
            </DropdownMenuItem>
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onClick={() => void logout()}
            className="flex cursor-pointer items-center gap-2 rounded-xl text-destructive focus:text-destructive"
            data-testid="account-menu-logout"
          >
            <LogOut className="h-4 w-4" />
            <span>Log out</span>
          </DropdownMenuItem>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
