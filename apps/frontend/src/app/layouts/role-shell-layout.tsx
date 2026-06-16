import { PropsWithChildren, useEffect } from 'react';
import { NavLink, useLocation } from 'react-router-dom';

import { useRootState } from '@/app/store/root-state';
import { LogoutButton } from '@/features/auth/components/logout-button';
import { useAuthStore } from '@/features/auth/state/auth.store';
import { NotificationBell } from '@/features/notifications/components/notification-bell';
import { getRoleLabel } from '@/shared/constants/roles';
import type { RoleCode } from '@/shared/constants/roles';
import { resolveApiAssetUrl } from '@/shared/lib/api-assets';

interface RoleNavItem {
  label: string;
  to: string;
  end?: boolean;
}

interface RoleShellLayoutProps extends PropsWithChildren {
  role: RoleCode;
  title: string;
  subtitle: string;
  navItems: RoleNavItem[];
}

export function RoleShellLayout({
  role,
  title,
  subtitle,
  navItems,
  children
}: RoleShellLayoutProps) {
  const setActiveRoleShell = useRootState((state) => state.setActiveRoleShell);
  const user = useAuthStore((state) => state.user);
  const roleLabel = getRoleLabel(role);
  const location = useLocation();
  const activeNavItem = navItems.find((item) =>
    item.end
      ? location.pathname === item.to
      : location.pathname.startsWith(item.to)
  );
  const isProfileScreen = location.pathname === '/technician/profile';
  const isManagerSettingsScreen = location.pathname === '/manager/settings';
  const usesProfileShell = isProfileScreen || isManagerSettingsScreen;
  const topbarTitle = isManagerSettingsScreen
    ? 'System Settings'
    : activeNavItem?.label ?? title;

  useEffect(() => {
    setActiveRoleShell(role);

    return () => setActiveRoleShell(null);
  }, [role, setActiveRoleShell]);

  return (
    <div
      className={`role-shell${usesProfileShell ? ' role-shell--profile' : ''}${
        isManagerSettingsScreen ? ' role-shell--settings' : ''
      }`}
    >
      <aside className="role-shell__sidebar">
        <div>
          <div className="role-shell__brand">FacilityOS</div>
          <div className="role-shell__role">{roleLabel}</div>
        </div>

        <nav className="role-shell__nav">
          {navItems.map((item) => (
            <NavLink
              end={item.end}
              key={item.to}
              className={({ isActive }) =>
                `role-shell__nav-link${isActive ? ' is-active' : ''}`
              }
              to={item.to}
            >
              <RoleNavIcon label={item.label} />
              {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="role-shell__main">
        <div className="role-shell__topbar">
          <span className="role-shell__topbar-title">{topbarTitle}</span>
          <div className="role-shell__user">
            <span className="role-shell__user-name">
              {user?.fullName ?? 'Signed in user'}
            </span>
            <span className="role-shell__user-role">{roleLabel}</span>
          </div>
          {usesProfileShell ? (
            <span className="role-shell__topbar-avatar" aria-hidden="true">
              {user?.avatarUrl ? (
                <img alt="" src={resolveApiAssetUrl(user.avatarUrl)} />
              ) : (
                getInitials(user?.fullName)
              )}
            </span>
          ) : null}
          <NotificationBell role={role} />
          <LogoutButton />
        </div>

        <header className="role-shell__header">
          <div>
            <p className="eyebrow">{roleLabel} workspace</p>
            <h1>{title}</h1>
            <p>{subtitle}</p>
          </div>
        </header>

        <main className="role-shell__content">{children}</main>
      </div>
    </div>
  );
}

function getInitials(name?: string | null) {
  const initials = name
    ?.split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();

  return initials || 'U';
}

function RoleNavIcon({ label }: { label: string }) {
  if (label.toLowerCase().includes('dashboard')) {
    return (
      <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
        <path
          d="M4 5h6v6H4V5ZM14 5h6v4h-6V5ZM14 13h6v6h-6v-6ZM4 15h6v4H4v-4Z"
          stroke="currentColor"
          strokeLinejoin="round"
          strokeWidth="1.8"
        />
      </svg>
    );
  }

  if (label.toLowerCase().includes('task')) {
    return (
      <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
        <path
          d="M8.5 5.5h7M8 4h8l1 2h2v14H5V6h2l1-2Z"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.8"
        />
        <path
          d="M8 11h8M8 15h5"
          stroke="currentColor"
          strokeLinecap="round"
          strokeWidth="1.8"
        />
      </svg>
    );
  }

  if (label.toLowerCase().includes('notification')) {
    return (
      <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
        <path
          d="M18 9.7c0-3.1-2.3-5.7-5.2-6.1V2.4a.8.8 0 0 0-1.6 0v1.2C8.3 4 6 6.6 6 9.7v3.1l-1.7 3.1A1.4 1.4 0 0 0 5.5 18h13a1.4 1.4 0 0 0 1.2-2.1L18 12.8V9.7Z"
          stroke="currentColor"
          strokeLinejoin="round"
          strokeWidth="1.8"
        />
        <path
          d="M9.6 19.2a2.5 2.5 0 0 0 4.8 0"
          stroke="currentColor"
          strokeLinecap="round"
          strokeWidth="1.8"
        />
      </svg>
    );
  }

  return (
    <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
      <path
        d="M16.4 18.5a4.4 4.4 0 0 0-8.8 0M12 12.8a3.4 3.4 0 1 0 0-6.8 3.4 3.4 0 0 0 0 6.8Z"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
    </svg>
  );
}
