import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  BarChart3,
  Building2,
  FileText,
  Fuel,
  LayoutDashboard,
  Receipt,
  Route,
  Settings,
  ShieldCheck,
  Truck,
  Users,
  UserSquare2,
  Wrench,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { getPermittedNavSections } from '../../config/permissions.js';

const MODULE_ICONS = {
  dashboard: LayoutDashboard,
  companies: Building2,
  vehicles: Truck,
  drivers: UserSquare2,
  trips: Route,
  fuel: Fuel,
  maintenance: Wrench,
  expenses: Receipt,
  documents: FileText,
  reports: BarChart3,
  users: Users,
  settings: Settings,
};

export function Sidebar({ isOpen = false, onClose }) {
  const { userProfile } = useAuth();
  const sections = getPermittedNavSections(userProfile?.role);

  const sidebarContent = (
    <div className="flex h-full flex-col bg-slate-900 text-slate-100">
      {/* Brand header */}
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-800 px-5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-sm">
            <Truck className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="leading-tight">
            <span className="block text-base font-semibold tracking-tight text-white">FleetFlow</span>
            <span className="block text-[11px] font-medium uppercase tracking-wider text-slate-400">
              Vehicle ERP
            </span>
          </div>
        </div>
        {onClose ? (
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-slate-400 transition-colors hover:bg-slate-800 hover:text-white lg:hidden"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </button>
        ) : null}
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-5" aria-label="FleetFlow navigation">
        {sections.map((section) => (
          <div key={section.title}>
            <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              {section.title}
            </p>
            <ul className="space-y-1">
              {section.items.map((item) => {
                const Icon = MODULE_ICONS[item.key] || LayoutDashboard;
                return (
                  <li key={item.path}>
                    <NavLink
                      to={item.path}
                      onClick={() => onClose?.()}
                      className={({ isActive }) =>
                        `group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-all duration-200 ease-out ${
                          isActive
                            ? 'translate-x-0.5 bg-indigo-600 text-white shadow-md shadow-indigo-900/40'
                            : 'text-slate-300 hover:translate-x-1 hover:bg-slate-800/90 hover:text-white'
                        }`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          <Icon
                            className={`h-4 w-4 shrink-0 ${
                              isActive ? 'text-white' : 'text-slate-400 group-hover:text-slate-200'
                            }`}
                            aria-hidden="true"
                          />
                          <span className="truncate">{item.name}</span>
                        </>
                      )}
                    </NavLink>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Footer */}
      <div className="shrink-0 border-t border-slate-800 p-4">
        <div className="flex items-center gap-2.5 rounded-lg bg-slate-800/70 px-3 py-2.5">
          <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
          <div className="min-w-0 leading-tight">
            <p className="truncate text-xs font-medium text-slate-200">FleetFlow ERP</p>
            <p className="truncate text-[11px] text-slate-400">Enterprise Fleet Suite</p>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop fixed sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-64 lg:flex-col">
        {sidebarContent}
      </aside>

      {/* Mobile drawer overlay */}
      {isOpen ? (
        <div className="fixed inset-0 z-40 flex lg:hidden" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs transition-opacity"
            onClick={onClose}
            aria-hidden="true"
          />
          <aside className="relative z-50 flex w-64 max-w-[80vw] flex-col shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      ) : null}
    </>
  );
}

export default Sidebar;
