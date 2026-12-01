import { useState } from "react";
import {
  Bluetooth,
  Compass,
  ExternalLink,
  Flashlight,
  MessageSquare,
  Moon,
  Phone,
  Plane,
  Plus,
  Search,
  Signal,
  Smartphone,
  Sun,
  UserPlus,
  Volume2,
  VolumeX,
  Wifi,
} from "lucide-react";
import type {
  ActivityLog,
  AndroidApp,
  Contact,
  DeviceSettings,
} from "../types/jarvis";
import {
  buildMessageUri,
  buildSettingIntentUri,
  launchAndroidApp,
  triggerUri,
} from "../utils/androidBridge";

interface PhoneControlsViewProps {
  settings: DeviceSettings;
  onUpdateSetting: <K extends keyof DeviceSettings>(
    key: K,
    value: DeviceSettings[K]
  ) => void;
  apps: AndroidApp[];
  contacts: Contact[];
  onAddContact: (contact: Omit<Contact, "id">) => void;
  onStartCall: (contactName: string, phone: string) => void;
  onLaunchApp: (app: AndroidApp) => void;
  logs: ActivityLog[];
}

export function PhoneControlsView({
  settings,
  onUpdateSetting,
  apps,
  contacts,
  onAddContact,
  onStartCall,
  onLaunchApp,
  logs,
}: PhoneControlsViewProps) {
  const [contactQuery, setContactQuery] = useState("");
  const [showAddContact, setShowAddContact] = useState(false);
  const [newName, setNewName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newRelation, setNewRelation] = useState("");

  const filteredContacts = contacts.filter((c) => {
    const q = contactQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      c.name.toLowerCase().includes(q) ||
      c.phone.toLowerCase().includes(q) ||
      (c.relation && c.relation.toLowerCase().includes(q))
    );
  });

  const handleCreateContact = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newPhone.trim()) return;
    onAddContact({
      name: newName.trim(),
      phone: newPhone.trim(),
      relation: newRelation.trim() || undefined,
    });
    setNewName("");
    setNewPhone("");
    setNewRelation("");
    setShowAddContact(false);
  };

  const toggleTiles: Array<{
    key: keyof DeviceSettings;
    label: string;
    icon: typeof Wifi;
    active: boolean;
  }> = [
    { key: "wifi", label: "Wi-Fi", icon: Wifi, active: settings.wifi },
    {
      key: "bluetooth",
      label: "Bluetooth",
      icon: Bluetooth,
      active: settings.bluetooth,
    },
    {
      key: "mobileData",
      label: "Mobile Data",
      icon: Signal,
      active: settings.mobileData,
    },
    {
      key: "flashlight",
      label: "Flashlight",
      icon: Flashlight,
      active: settings.flashlight,
    },
    {
      key: "dnd",
      label: "Do Not Disturb",
      icon: VolumeX,
      active: settings.dnd,
    },
    {
      key: "location",
      label: "Location",
      icon: Compass,
      active: settings.location,
    },
    {
      key: "airplaneMode",
      label: "Airplane Mode",
      icon: Plane,
      active: settings.airplaneMode,
    },
    {
      key: "darkMode",
      label: settings.darkMode ? "Dark Theme" : "Light Theme",
      icon: settings.darkMode ? Moon : Sun,
      active: settings.darkMode,
    },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 md:px-6 pt-4 md:pt-6 pb-24 md:pb-8 space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Quick Settings & Sliders */}
        <section className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-white/8 bg-white dark:bg-[#131822] p-5 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Quick Settings
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Toggle phone radios, display, and system theme
              </p>
            </div>
            <button
              type="button"
              onClick={() => triggerUri(buildSettingIntentUri("wifi"))}
              className="min-h-[36px] px-3 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 hover:bg-slate-50 dark:hover:bg-white/5"
            >
              <span>OS Panel</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {toggleTiles.map((tile) => {
              const Icon = tile.icon;
              return (
                <button
                  key={tile.key}
                  type="button"
                  onClick={() => onUpdateSetting(tile.key, !tile.active)}
                  className={`min-h-[56px] rounded-xl border px-3.5 py-2.5 flex items-center gap-3 text-left transition-colors ${
                    tile.active
                      ? "border-blue-500/40 bg-blue-600 text-white"
                      : "border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0B0E14] text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5"
                  }`}
                >
                  <Icon className="h-5 w-5 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold truncate">
                      {tile.label}
                    </p>
                    <p
                      className={`text-[11px] ${
                        tile.active
                          ? "text-blue-100"
                          : "text-slate-500 dark:text-slate-400"
                      }`}
                    >
                      {tile.active ? "On" : "Off"}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="space-y-4 pt-2 border-t border-slate-100 dark:border-white/8">
            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-medium text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                  <Sun className="h-3.5 w-3.5 text-amber-500" />
                  <span>Display Brightness</span>
                </span>
                <span className="font-mono text-slate-500 dark:text-slate-400">
                  {settings.brightness}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={settings.brightness}
                onChange={(e) =>
                  onUpdateSetting("brightness", Number(e.target.value))
                }
                className="w-full accent-blue-600 h-2 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-medium text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                  <Volume2 className="h-3.5 w-3.5 text-blue-500" />
                  <span>Media Volume</span>
                </span>
                <span className="font-mono text-slate-500 dark:text-slate-400">
                  {settings.volume}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={settings.volume}
                onChange={(e) =>
                  onUpdateSetting("volume", Number(e.target.value))
                }
                className="w-full accent-blue-600 h-2 cursor-pointer"
              />
            </div>
          </div>
        </section>

        {/* Android App Launcher & Contacts */}
        <div className="lg:col-span-7 space-y-6">
          {/* App Launcher */}
          <section className="rounded-2xl border border-slate-200 dark:border-white/8 bg-white dark:bg-[#131822] p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  Android App Launcher
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Tap any app to open via Android Intent or web fallback
                </p>
              </div>
              <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                {apps.length} apps
              </span>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
              {apps.map((app) => (
                <button
                  key={app.id}
                  type="button"
                  onClick={() => {
                    launchAndroidApp(app);
                    onLaunchApp(app);
                  }}
                  className="min-h-[76px] rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0B0E14] hover:border-blue-500/50 p-3 flex flex-col items-start justify-between text-left transition-colors"
                >
                  <Smartphone className={`h-5 w-5 ${app.accentClass}`} />
                  <div className="w-full mt-2">
                    <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                      {app.name}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {app.category}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </section>

          {/* Contacts Quick Dial & Message */}
          <section className="rounded-2xl border border-slate-200 dark:border-white/8 bg-white dark:bg-[#131822] p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  Contacts & Quick Actions
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Jarvis matches these names for voice calls and messages
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddContact((v) => !v)}
                className="min-h-[40px] px-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium inline-flex items-center gap-1.5"
              >
                <UserPlus className="h-4 w-4" />
                <span>Add Contact</span>
              </button>
            </div>

            {showAddContact && (
              <form
                onSubmit={handleCreateContact}
                className="mb-4 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0B0E14] p-3.5 grid grid-cols-1 sm:grid-cols-3 gap-2.5"
              >
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Name (e.g., Aman)"
                  className="min-h-[44px] rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#131822] px-3 text-sm text-slate-900 dark:text-white"
                />
                <input
                  type="tel"
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  placeholder="+91 98..."
                  className="min-h-[44px] rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#131822] px-3 text-sm font-mono text-slate-900 dark:text-white"
                />
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newRelation}
                    onChange={(e) => setNewRelation(e.target.value)}
                    placeholder="Relation"
                    className="flex-1 min-w-0 min-h-[44px] rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#131822] px-3 text-sm text-slate-900 dark:text-white"
                  />
                  <button
                    type="submit"
                    aria-label="Save contact"
                    className="min-h-[44px] px-3.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-medium inline-flex items-center gap-1"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Save</span>
                  </button>
                </div>
              </form>
            )}

            <div className="relative mb-3">
              <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={contactQuery}
                onChange={(e) => setContactQuery(e.target.value)}
                placeholder="Search contacts by name, relation, or phone"
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0B0E14] pl-10 pr-4 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="divide-y divide-slate-100 dark:divide-white/8">
              {filteredContacts.map((contact) => (
                <div
                  key={contact.id}
                  className="py-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                      {contact.name}
                      {contact.relation ? (
                        <span className="text-slate-500 dark:text-slate-400 font-normal">
                          {" "}
                          · {contact.relation}
                        </span>
                      ) : null}
                    </p>
                    <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
                      {contact.phone}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onStartCall(contact.name, contact.phone)}
                      aria-label={`Call ${contact.name}`}
                      className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-200 dark:border-white/10 hover:bg-emerald-50 dark:hover:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center transition-colors"
                    >
                      <Phone className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        triggerUri(
                          buildMessageUri("whatsapp", contact.phone, "", "")
                        )
                      }
                      aria-label={`WhatsApp ${contact.name}`}
                      className="min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-white/10 hover:bg-blue-50 dark:hover:bg-blue-500/10 text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 transition-colors"
                    >
                      <MessageSquare className="h-3.5 w-3.5 text-blue-500" />
                      <span>WhatsApp</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Recent Device Action Log */}
          {logs.length > 0 && (
            <section className="rounded-2xl border border-slate-200 dark:border-white/8 bg-white dark:bg-[#131822] p-5">
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white mb-3">
                Recent Phone Activity
              </h2>
              <div className="divide-y divide-slate-100 dark:divide-white/8">
                {logs.slice(0, 6).map((item) => (
                  <div
                    key={item.id}
                    className="py-2.5 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-slate-800 dark:text-slate-200 truncate">
                        {item.title}
                      </p>
                      <p className="text-slate-500 dark:text-slate-400 truncate">
                        {item.subtitle}
                      </p>
                    </div>
                    <span className="font-mono text-slate-400 shrink-0">
                      {item.timestamp}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
