import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

export interface DashboardNavItem<T extends string> {
  id: T;
  label: string;
  icon: LucideIcon;
}

interface DashboardSidebarProps<T extends string> {
  kicker: string;
  title: string;
  activeTab: T;
  items: DashboardNavItem<T>[];
  onSelect: (tab: NoInfer<T>) => void;
}

export function DashboardSidebar<T extends string>({
  kicker,
  title,
  activeTab,
  items,
  onSelect,
}: DashboardSidebarProps<T>) {
  const [menuOpen, setMenuOpen] = useState(false);
  const activeItem = items.find((i) => i.id === activeTab) || items[0];
  const ActiveIcon = activeItem?.icon;

  const handleSelect = (id: T) => {
    onSelect(id);
    setMenuOpen(false);
  };

  return (
    <aside className="lg:col-span-3 rounded-2xl border border-zinc-200 bg-white shadow-sm overflow-hidden">
      {/* Compact Header with 3-Line Menu Toggle on the Left for Mobile/Tablet */}
      <div className="px-4 py-3.5 lg:px-5 lg:py-4 flex items-center gap-3.5 border-b border-zinc-100">
        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-expanded={menuOpen}
          aria-label={menuOpen ? 'Close dashboard menu' : 'Open dashboard menu'}
          className="lg:hidden inline-flex h-10 w-10 items-center justify-center rounded-xl border border-zinc-200 bg-[#FAF9F6] text-zinc-800 hover:bg-emerald-50 hover:border-emerald-200 hover:text-emerald-900 transition-colors shrink-0 cursor-pointer"
        >
          {menuOpen ? (
            <X className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Menu className="h-5 w-5" aria-hidden="true" />
          )}
        </button>

        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold text-emerald-800 uppercase tracking-wide truncate">
            {kicker}
          </p>
          <h1 className="font-display text-lg font-semibold text-zinc-900 truncate mt-0.5">
            {title}
          </h1>
          {ActiveIcon && !menuOpen && (
            <p className="lg:hidden mt-0.5 flex items-center gap-1.5 text-xs font-medium text-emerald-900">
              <ActiveIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{activeItem.label}</span>
            </p>
          )}
        </div>
      </div>

      {/* Desktop Always-Visible Vertical Menu */}
      <nav aria-label={`${title} navigation`} className="hidden lg:flex flex-col gap-1 p-3">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                isActive
                  ? 'bg-emerald-900 text-white shadow-sm'
                  : 'text-zinc-700 hover:bg-zinc-50 hover:text-zinc-900'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Mobile/Tablet Collapsible 3-Line Menu Drawer */}
      <AnimatePresence initial={false}>
        {menuOpen && (
          <motion.nav
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            aria-label={`${title} mobile menu`}
            className="lg:hidden overflow-hidden border-t border-zinc-100 bg-[#FAF9F6]/60"
          >
            <div className="p-2.5 flex flex-col gap-1">
              {items.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelect(item.id)}
                    className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-emerald-900 text-white shadow-sm'
                        : 'text-zinc-700 hover:bg-white hover:text-zinc-900'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </aside>
  );
}
