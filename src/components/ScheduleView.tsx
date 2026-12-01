import { useState } from "react";
import {
  Bell,
  Calendar,
  Check,
  Plus,
  Trash2,
} from "lucide-react";
import type { ReminderItem, ScheduleEvent } from "../types/jarvis";

interface ScheduleViewProps {
  schedule: ScheduleEvent[];
  reminders: ReminderItem[];
  onAddEvent: (event: Omit<ScheduleEvent, "id" | "completed">) => void;
  onToggleEvent: (id: string) => void;
  onDeleteEvent: (id: string) => void;
  onAddReminder: (reminder: Omit<ReminderItem, "id" | "completed">) => void;
  onToggleReminder: (id: string) => void;
  onDeleteReminder: (id: string) => void;
}

export function ScheduleView({
  schedule,
  reminders,
  onAddEvent,
  onToggleEvent,
  onDeleteEvent,
  onAddReminder,
  onToggleReminder,
  onDeleteReminder,
}: ScheduleViewProps) {
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [eventTitle, setEventTitle] = useState("");
  const [eventTime, setEventTime] = useState("04:00 PM");
  const [eventDate, setEventDate] = useState("Today");
  const [eventCategory, setEventCategory] =
    useState<ScheduleEvent["category"]>("work");

  const [remTitle, setRemTitle] = useState("");
  const [remTime, setRemTime] = useState("08:30 PM");
  const [remPriority, setRemPriority] =
    useState<ReminderItem["priority"]>("medium");

  const filteredSchedule =
    categoryFilter === "all"
      ? schedule
      : schedule.filter((s) => s.category === categoryFilter);

  const handleAddEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!eventTitle.trim()) return;
    onAddEvent({
      title: eventTitle.trim(),
      time: eventTime.trim() || "09:00 AM",
      date: eventDate.trim() || "Today",
      category: eventCategory,
    });
    setEventTitle("");
  };

  const handleAddReminder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!remTitle.trim()) return;
    onAddReminder({
      title: remTitle.trim(),
      time: remTime.trim() || "Today",
      priority: remPriority,
    });
    setRemTitle("");
  };

  return (
    <div className="mx-auto max-w-7xl px-4 md:px-6 pt-4 md:pt-6 pb-24 md:pb-8">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Daily Schedule */}
        <section className="rounded-2xl border border-slate-200 dark:border-white/8 bg-white dark:bg-[#131822] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                <Calendar className="h-4 w-4 text-blue-500" />
                <span>Daily Schedule</span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {schedule.filter((s) => !s.completed).length} upcoming events
              </p>
            </div>

            <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10">
              {(["all", "work", "personal", "health"] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-lg capitalize transition-colors ${
                    categoryFilter === cat
                      ? "bg-white dark:bg-[#1E2634] text-slate-900 dark:text-white shadow-sm"
                      : "text-slate-500 dark:text-slate-400"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <form
            onSubmit={handleAddEvent}
            className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0B0E14] p-3 space-y-2.5"
          >
            <input
              type="text"
              value={eventTitle}
              onChange={(e) => setEventTitle(e.target.value)}
              placeholder="Add schedule event (or tell Jarvis by voice)"
              className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#131822] px-3.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <div className="grid grid-cols-3 gap-2">
              <input
                type="text"
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                placeholder="Today"
                className="min-h-[40px] rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#131822] px-3 text-xs text-slate-900 dark:text-white"
              />
              <input
                type="text"
                value={eventTime}
                onChange={(e) => setEventTime(e.target.value)}
                placeholder="04:00 PM"
                className="min-h-[40px] rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#131822] px-3 text-xs font-mono text-slate-900 dark:text-white"
              />
              <div className="flex gap-1.5">
                <select
                  value={eventCategory}
                  onChange={(e) =>
                    setEventCategory(
                      e.target.value as ScheduleEvent["category"]
                    )
                  }
                  className="flex-1 min-w-0 min-h-[40px] rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#131822] px-2 text-xs text-slate-900 dark:text-white"
                >
                  <option value="work">Work</option>
                  <option value="personal">Personal</option>
                  <option value="health">Health</option>
                  <option value="errands">Errands</option>
                </select>
                <button
                  type="submit"
                  aria-label="Add event"
                  className="min-h-[40px] min-w-[40px] rounded-xl bg-blue-600 hover:bg-blue-700 text-white flex items-center justify-center shrink-0"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>
          </form>

          <div className="divide-y divide-slate-100 dark:divide-white/8">
            {filteredSchedule.map((item) => (
              <div
                key={item.id}
                className="py-3 flex items-center justify-between gap-3"
              >
                <button
                  type="button"
                  onClick={() => onToggleEvent(item.id)}
                  className="flex items-start gap-3 text-left min-w-0 flex-1 min-h-[44px]"
                >
                  <span
                    className={`mt-0.5 h-5 w-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                      item.completed
                        ? "bg-blue-600 border-blue-600 text-white"
                        : "border-slate-300 dark:border-white/20"
                    }`}
                  >
                    {item.completed && <Check className="h-3.5 w-3.5" />}
                  </span>
                  <div className="min-w-0">
                    <p
                      className={`text-sm font-medium ${
                        item.completed
                          ? "line-through text-slate-400 dark:text-slate-500"
                          : "text-slate-900 dark:text-white"
                      }`}
                    >
                      {item.title}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 capitalize">
                      {item.date} · <span className="font-mono">{item.time}</span> ·{" "}
                      {item.category}
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onDeleteEvent(item.id)}
                  aria-label={`Delete ${item.title}`}
                  className="min-h-[44px] min-w-[44px] rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 flex items-center justify-center shrink-0 transition-colors"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}

            {filteredSchedule.length === 0 && (
              <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                No schedule events in this view.
              </p>
            )}
          </div>
        </section>

        {/* Reminders */}
        <section className="rounded-2xl border border-slate-200 dark:border-white/8 bg-white dark:bg-[#131822] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                <Bell className="h-4 w-4 text-amber-500" />
                <span>Reminders</span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {reminders.filter((r) => !r.completed).length} active reminders
              </p>
            </div>
          </div>

          <form
            onSubmit={handleAddReminder}
            className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0B0E14] p-3 space-y-2.5"
          >
            <input
              type="text"
              value={remTitle}
              onChange={(e) => setRemTitle(e.target.value)}
              placeholder="Add a reminder (e.g., Pay electricity bill)"
              className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#131822] px-3.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={remTime}
                onChange={(e) => setRemTime(e.target.value)}
                placeholder="08:30 PM"
                className="min-h-[40px] rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#131822] px-3 text-xs font-mono text-slate-900 dark:text-white"
              />
              <div className="flex gap-1.5">
                <select
                  value={remPriority}
                  onChange={(e) =>
                    setRemPriority(e.target.value as ReminderItem["priority"])
                  }
                  className="flex-1 min-w-0 min-h-[40px] rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#131822] px-2 text-xs text-slate-900 dark:text-white"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
                <button
                  type="submit"
                  aria-label="Add reminder"
                  className="min-h-[40px] min-w-[40px] rounded-xl bg-blue-600 hover:bg-blue-700 text-white flex items-center justify-center shrink-0"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>
          </form>

          <div className="divide-y divide-slate-100 dark:divide-white/8">
            {reminders.map((rem) => (
              <div
                key={rem.id}
                className="py-3 flex items-center justify-between gap-3"
              >
                <button
                  type="button"
                  onClick={() => onToggleReminder(rem.id)}
                  className="flex items-start gap-3 text-left min-w-0 flex-1 min-h-[44px]"
                >
                  <span
                    className={`mt-0.5 h-5 w-5 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
                      rem.completed
                        ? "bg-emerald-600 border-emerald-600 text-white"
                        : "border-slate-300 dark:border-white/20"
                    }`}
                  >
                    {rem.completed && <Check className="h-3.5 w-3.5" />}
                  </span>
                  <div className="min-w-0">
                    <p
                      className={`text-sm font-medium ${
                        rem.completed
                          ? "line-through text-slate-400 dark:text-slate-500"
                          : "text-slate-900 dark:text-white"
                      }`}
                    >
                      {rem.title}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 capitalize">
                      <span className="font-mono">{rem.time}</span> ·{" "}
                      <span
                        className={
                          rem.priority === "high"
                            ? "text-rose-500 font-medium"
                            : rem.priority === "medium"
                              ? "text-amber-500 font-medium"
                              : ""
                        }
                      >
                        {rem.priority} priority
                      </span>
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onDeleteReminder(rem.id)}
                  aria-label={`Delete ${rem.title}`}
                  className="min-h-[44px] min-w-[44px] rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 flex items-center justify-center shrink-0 transition-colors"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}

            {reminders.length === 0 && (
              <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                No reminders right now.
              </p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
