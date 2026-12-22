import React from 'react';
import { LogOut, Loader2, Settings, Shield } from 'lucide-react';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useAccountActions } from '@/hooks/useAccountActions';
import { useAccountSummary } from '@/hooks/useAccountSummary';

interface UserProfileProps {
  compact?: boolean;
}

/** Sidebar profile: initials badge, name, email and a visible Log out button below them. */
const UserProfile = ({ compact = false }: UserProfileProps) => {
  const { user, loading, fullName, email, initials, avatarUrl, isAdmin } = useAccountSummary();
  const { logout, openProfileSettings, navigate } = useAccountActions();

  if (!user) return null;

  if (loading && !compact) {
    return (
      <div className="w-full flex items-center justify-center p-3">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const menuItems = (
    <DropdownMenuContent align="end" className="w-56">
      <DropdownMenuLabel>Account</DropdownMenuLabel>
      <DropdownMenuSeparator />
      <DropdownMenuItem onClick={openProfileSettings} className="flex items-center gap-2 cursor-pointer">
        <Settings className="h-4 w-4" />
        <span>Profile Settings</span>
      </DropdownMenuItem>
      {isAdmin && (
        <>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => navigate('/admin')} className="flex items-center gap-2 cursor-pointer">
            <Shield className="h-4 w-4" />
            <span>Admin Panel</span>
          </DropdownMenuItem>
        </>
      )}
      <DropdownMenuSeparator />
      <DropdownMenuItem onClick={() => void logout()} className="flex items-center gap-2 cursor-pointer text-destructive">
        <LogOut className="h-4 w-4" />
        <span>Log out</span>
      </DropdownMenuItem>
    </DropdownMenuContent>
  );

  if (compact) {
    return (
      <div className="w-full flex flex-col items-center gap-1 p-3 border-t" data-testid="sidebar-profile">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="p-0 h-auto hover:bg-transparent" aria-label={`Account: ${fullName}`}>
              <Avatar className="h-8 w-8 border-2 border-background">
                <AvatarImage src={avatarUrl || undefined} />
                <AvatarFallback className="bg-primary text-primary-foreground text-xs">{initials}</AvatarFallback>
              </Avatar>
            </Button>
          </DropdownMenuTrigger>
          {menuItems}
        </DropdownMenu>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-8 w-8 text-muted-foreground hover:text-destructive"
          onClick={() => void logout()}
          aria-label="Log out"
          title="Log out"
          data-testid="sidebar-logout"
        >
          <LogOut className="h-4 w-4" />
        </Button>
      </div>
    );
  }

  return (
    <div className="w-full p-3 border-t" data-testid="sidebar-profile">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="w-full flex items-center justify-start gap-3 px-2 hover:bg-muted">
            <Avatar className="h-9 w-9">
              <AvatarImage src={avatarUrl || undefined} />
              <AvatarFallback className="bg-primary text-primary-foreground">{initials}</AvatarFallback>
            </Avatar>
            <div className="flex-1 overflow-hidden text-left">
              <div className="flex items-center gap-2">
                <p className="text-sm font-medium truncate" data-testid="sidebar-profile-name">{fullName}</p>
                {isAdmin && <Badge variant="secondary" className="text-xs bg-green-100 text-green-800">Admin</Badge>}
              </div>
              <p className="text-xs text-muted-foreground truncate" data-testid="sidebar-profile-email">{email}</p>
            </div>
          </Button>
        </DropdownMenuTrigger>
        {menuItems}
      </DropdownMenu>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="mt-2 w-full justify-center gap-2 text-destructive hover:text-destructive"
        onClick={() => void logout()}
        data-testid="sidebar-logout"
      >
        <LogOut className="h-4 w-4" />
        Log out
      </Button>
    </div>
  );
};

export default UserProfile;
