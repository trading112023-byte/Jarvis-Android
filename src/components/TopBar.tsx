import {
  CalendarClock,
  Cpu,
  MessageSquare,
  Plus,
  SlidersHorizontal,
} from "lucide-react";
import type { TabId } from "../types/jarvis";

interface TopBarProps {
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
  onOpenQuickReminder: () => void;
}

const NAV_ITEMS: Array<{
  id: TabId;
  label: string;
  mobileLabel: string;
  icon: typeof MessageSquare;
}> = [
  { id: "assistant", label: "Assistant", mobileLabel: "Assistant", icon: MessageSquare },
  { id: "controls", label: "Controls", mobileLabel: "Controls", icon: SlidersHorizontal },
  { id: "schedule", label: "Schedule", mobileLabel: "Schedule", icon: CalendarClock },
  { id: "bridge", label: "Android Bridge", mobileLabel: "Bridge", icon: Cpu },
];

export function TopBar({
  activeTab,
  onTabChange,
  onOpenQuickReminder,
}: TopBarProps) {
  return (
    <>
      <header className="sticky top-0 z-30 h-12 md:h-16 border-b border-slate-200/80 dark:border-white/8 bg-white/85 dark:bg-[#0B0E14]/85 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-8 px-4 md:px-6">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => onTabChange("assistant")}
            className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-md px-1"
          >
            Jarvis
          </button>

          {/* Zone 2: Desktop Single-Line Text Nav Links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6"
          >
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onTabChange(item.id)}
                  className={`relative py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-md ${
                    active
                      ? "text-slate-900 dark:text-white"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute inset-x-0 -bottom-[17px] h-[2px] bg-blue-600 dark:bg-blue-500" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={onOpenQuickReminder}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-[0.98] px-3.5 py-2 text-xs md:text-sm font-medium text-white transition-all whitespace-nowrap shrink-0 min-h-[36px] md:min-h-[40px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
            >
              <Plus className="h-4 w-4" />
              <span>Add Reminder</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Fixed Thumb-Zone Navigation (56px height, keeping total sticky <= 13% viewport height) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 left-0 right-0 z-40 md:hidden border-t border-slate-200/90 dark:border-white/10 bg-white/95 dark:bg-[#0B0E14]/95 backdrop-blur-md pb-safe"
      >
        <div className="grid grid-cols-4 h-14">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] transition-colors ${
                  active
                    ? "text-blue-600 dark:text-blue-400"
                    : "text-slate-500 dark:text-slate-400"
                }`}
              >
                <Icon className="h-5 w-5" strokeWidth={active ? 2.25 : 1.8} />
                <span className="text-[11px] font-medium tracking-tight whitespace-nowrap">
                  {item.mobileLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
