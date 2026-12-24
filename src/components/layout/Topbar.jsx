import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, ChevronRight, LogOut, Menu } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../common/ToastContext.jsx';
import StatusBadge from '../common/StatusBadge.jsx';
import {
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../../services/notificationService.js';

const ROUTE_TITLES = {
  '/dashboard': 'Dashboard',
  '/companies': 'Companies & Branches',
  '/vehicles': 'Vehicles',
  '/drivers': 'Drivers',
  '/trips': 'Trips',
  '/fuel': 'Fuel',
  '/maintenance': 'Maintenance',
  '/expenses': 'Expenses',
  '/documents': 'Documents',
  '/reports': 'Reports',
  '/users': 'Users',
  '/settings': 'Settings',
};

function getInitials(name, email) {
  const source = (name || email || 'U').trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function Topbar({ onMenuClick }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, userProfile, logout } = useAuth();
  const toast = useToast();

  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const notifRef = useRef(null);

  const pageTitle = ROUTE_TITLES[location.pathname] || 'FleetFlow';
  const displayName =
    userProfile?.fullName ||
    userProfile?.displayName ||
    user?.displayName ||
    userProfile?.email ||
    user?.email ||
    'Authenticated User';
  const role = userProfile?.role || null;
  const initials = getInitials(displayName, userProfile?.email || user?.email);

  const fetchNotifications = useCallback(async () => {
    if (!userProfile) return;
    try {
      const res = await getNotifications({ limit: 10 });
      const items = res?.data?.notifications || res?.data || [];
      setNotifications(Array.isArray(items) ? items : []);
      const metaUnread = res?.meta?.unreadCount;
      setUnreadCount(
        typeof metaUnread === 'number'
          ? metaUnread
          : typeof res?.data?.unreadCount === 'number'
            ? res.data.unreadCount
            : (Array.isArray(items) ? items.filter((n) => !n.isRead).length : 0)
      );
    } catch {
      // Silently ignore background notification polling errors
    }
  }, [userProfile]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleMarkRead = async (id) => {
    try {
      await markNotificationRead(id);
      setNotifications((prev) => prev.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch (err) {
      toast.error(err?.message || 'Could not mark notification as read.');
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllNotificationsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch (err) {
      toast.error(err?.message || 'Could not mark all notifications as read.');
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
      toast.info('You have been signed out.');
      navigate('/login', { replace: true });
    } catch (err) {
      toast.error(err?.message || 'Failed to sign out. Please try again.');
    }
  };

  return (
    <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur-xs sm:px-6 lg:px-8">
      {/* Left: mobile menu + breadcrumb/title */}
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          className="inline-flex items-center justify-center rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700 lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-sm">
          <span className="hidden font-medium text-slate-400 sm:inline">FleetFlow</span>
          <ChevronRight className="hidden h-4 w-4 text-slate-300 sm:inline" aria-hidden="true" />
          <h1 className="truncate font-semibold text-slate-900">{pageTitle}</h1>
        </nav>
      </div>

      {/* Right: notifications, profile, logout */}
      <div className="flex items-center gap-2 sm:gap-4">
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => {
              setNotifOpen((prev) => !prev);
              fetchNotifications();
            }}
            className="relative rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700"
            aria-label="Notifications"
            title="Notifications"
          >
            <Bell className="h-5 w-5" />
            {unreadCount > 0 && (
              <span className="absolute right-1 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-[min(20rem,calc(100vw-2rem))] rounded-xl border border-slate-200 bg-white shadow-lg">
              <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                <span className="text-sm font-semibold text-slate-900">Notifications</span>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={handleMarkAllRead}
                    className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700"
                  >
                    <CheckCheck className="h-3.5 w-3.5" />
                    Mark all read
                  </button>
                )}
              </div>

              <div className="max-h-72 divide-y divide-slate-100 overflow-y-auto">
                {notifications.length === 0 ? (
                  <p className="px-4 py-6 text-center text-xs text-slate-500">
                    No notifications yet.
                  </p>
                ) : (
                  notifications.map((n) => (
                    <button
                      key={n._id}
                      type="button"
                      onClick={() => !n.isRead && handleMarkRead(n._id)}
                      className={`w-full px-4 py-3 text-left transition-colors hover:bg-slate-50 ${
                        n.isRead ? 'opacity-70' : 'bg-indigo-50/40'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs font-semibold text-slate-900">{n.title}</p>
                        {!n.isRead && <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-indigo-600" />}
                      </div>
                      <p className="mt-0.5 text-xs text-slate-600">{n.message}</p>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        <div className="hidden h-6 w-px bg-slate-200 sm:block" aria-hidden="true" />

        <div className="flex items-center gap-2.5">
          <div
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-xs font-semibold text-white ring-2 ring-indigo-100"
            aria-hidden="true"
          >
            {initials}
          </div>
          <div className="hidden min-w-0 sm:block">
            <p className="max-w-[160px] truncate text-sm font-medium leading-tight text-slate-900">
              {displayName}
            </p>
            <div className="mt-0.5">{role ? <StatusBadge status={role} /> : null}</div>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 shadow-xs transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">Logout</span>
        </button>
      </div>
    </header>
  );
}

export default Topbar;
