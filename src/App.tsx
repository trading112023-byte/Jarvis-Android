import { useEffect, useRef, useState } from "react";
import {
  DEFAULT_APPS,
  DEFAULT_CONTACTS,
  DEFAULT_REMINDERS,
  DEFAULT_SCHEDULE,
  DEFAULT_SETTINGS,
} from "./data/defaults";
import type {
  ActiveCallState,
  ActivityLog,
  AndroidApp,
  ChatMessage,
  Contact,
  DeviceSettings,
  JarvisAction,
  JarvisStatus,
  ReminderItem,
  ScheduleEvent,
  TabId,
} from "./types/jarvis";
import {
  buildCallUri,
  buildMessageUri,
  dispatchWebhook,
  isAndroidDevice,
  launchAndroidApp,
  triggerUri,
} from "./utils/androidBridge";
import { TopBar } from "./components/TopBar";
import { AssistantView } from "./components/AssistantView";
import { PhoneControlsView } from "./components/PhoneControlsView";
import { ScheduleView } from "./components/ScheduleView";
import { AndroidBridgeView } from "./components/AndroidBridgeView";
import { ActiveCallOverlay } from "./components/ActiveCallOverlay";
import { QuickReminderModal } from "./components/QuickReminderModal";

function loadStored<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function nowTimeLabel(): string {
  return new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>("assistant");
  const [status, setStatus] = useState<JarvisStatus>("idle");
  const [autoSpeak, setAutoSpeak] = useState<boolean>(true);
  const [reminderModalOpen, setReminderModalOpen] = useState<boolean>(false);
  const [activeCall, setActiveCall] = useState<ActiveCallState | null>(null);

  const [settings, setSettings] = useState<DeviceSettings>(() =>
    loadStored("jarvis_settings_v1", DEFAULT_SETTINGS)
  );
  const [contacts, setContacts] = useState<Contact[]>(() =>
    loadStored("jarvis_contacts_v1", DEFAULT_CONTACTS)
  );
  const [apps] = useState<AndroidApp[]>(DEFAULT_APPS);
  const [schedule, setSchedule] = useState<ScheduleEvent[]>(() =>
    loadStored("jarvis_schedule_v1", DEFAULT_SCHEDULE)
  );
  const [reminders, setReminders] = useState<ReminderItem[]>(() =>
    loadStored("jarvis_reminders_v1", DEFAULT_REMINDERS)
  );
  const [logs, setLogs] = useState<ActivityLog[]>(() =>
    loadStored("jarvis_logs_v1", [])
  );
  const [webhookUrl, setWebhookUrl] = useState<string>(() =>
    loadStored("jarvis_webhook_v1", "")
  );

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome-1",
      role: "assistant",
      text: "Namaste! Main Jarvis hu. Aap mujhse bolkar ya likhkar apne phone ke apps open kara sakte hain, calls aur WhatsApp/SMS bhej sakte hain, settings badal sakte hain, aur apna daily schedule ya reminders manage kar sakte hain.",
      timestamp: nowTimeLabel(),
    },
  ]);

  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    window.localStorage.setItem("jarvis_settings_v1", JSON.stringify(settings));
    document.documentElement.classList.toggle("dark", settings.darkMode);
  }, [settings]);

  useEffect(() => {
    window.localStorage.setItem("jarvis_contacts_v1", JSON.stringify(contacts));
  }, [contacts]);

  useEffect(() => {
    window.localStorage.setItem("jarvis_schedule_v1", JSON.stringify(schedule));
  }, [schedule]);

  useEffect(() => {
    window.localStorage.setItem("jarvis_reminders_v1", JSON.stringify(reminders));
  }, [reminders]);

  useEffect(() => {
    window.localStorage.setItem("jarvis_logs_v1", JSON.stringify(logs));
  }, [logs]);

  useEffect(() => {
    window.localStorage.setItem("jarvis_webhook_v1", JSON.stringify(webhookUrl));
  }, [webhookUrl]);

  const appendLog = (entry: Omit<ActivityLog, "id" | "timestamp">) => {
    setLogs((prev) => [
      {
        ...entry,
        id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: nowTimeLabel(),
      },
      ...prev.slice(0, 29),
    ]);
  };

  const updateSetting = <K extends keyof DeviceSettings>(
    key: K,
    value: DeviceSettings[K]
  ) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
    appendLog({
      type: "setting",
      title: `Updated ${String(key)}`,
      subtitle:
        typeof value === "number" ? `${value}%` : value ? "Enabled" : "Disabled",
    });
    if (webhookUrl) {
      void dispatchWebhook(webhookUrl, "control_setting", {
        setting: key,
        value,
      });
    }
  };

  const startCall = (
    contactName: string,
    phone: string,
    callType: "voice" | "video" = "voice"
  ) => {
    setActiveCall({
      contactName,
      phone,
      callType,
      startedAt: Date.now(),
      muted: false,
      speaker: false,
    });
    appendLog({
      type: "call",
      title: `Called ${contactName}`,
      subtitle: phone || "No phone number",
      actionUri: phone ? buildCallUri(phone) : undefined,
    });
    if (isAndroidDevice() && phone) {
      triggerUri(buildCallUri(phone));
    }
  };

  const speakText = async (text: string) => {
    if (!autoSpeak || !text.trim()) return;
    setStatus("speaking");

    try {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }

      const res = await fetch("/api/jarvis/speak", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });

      if (res.ok) {
        const data = (await res.json()) as {
          audioBase64?: string;
          mimeType?: string;
        };
        if (data.audioBase64) {
          const audio = new Audio(
            `data:${data.mimeType || "audio/wav"};base64,${data.audioBase64}`
          );
          audioRef.current = audio;
          audio.onended = () => setStatus("idle");
          audio.onerror = () => setStatus("idle");
          await audio.play();
          return;
        }
      }
    } catch {
      // Fallback to browser SpeechSynthesis below
    }

    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        utter.lang = "en-IN";
        utter.rate = 1.02;
        utter.onend = () => setStatus("idle");
        utter.onerror = () => setStatus("idle");
        window.speechSynthesis.speak(utter);
        return;
      } catch {
        // Ignore TTS failure
      }
    }
    setStatus("idle");
  };

  const applyJarvisActions = (actions: JarvisAction[]) => {
    for (const action of actions) {
      const p = action.payload;

      if (action.type === "control_setting") {
        const settingKey = String(p.setting ?? "") as keyof DeviceSettings;
        if (settingKey in settings) {
          updateSetting(
            settingKey,
            p.value as DeviceSettings[typeof settingKey]
          );
        }
      } else if (action.type === "make_call") {
        const contactName = String(p.contactName ?? "Contact");
        const phone = String(p.phone ?? "");
        const callType = p.callType === "video" ? "video" : "voice";
        startCall(contactName, phone, callType);
      } else if (action.type === "send_message") {
        const recipient = String(p.recipient ?? "Contact");
        const platform = String(p.platform ?? "whatsapp");
        const phone = String(p.phone ?? "");
        const email = String(p.email ?? "");
        const messageText = String(p.messageText ?? "");
        const uri = buildMessageUri(platform, phone, email, messageText);
        appendLog({
          type: "message",
          title: `${platform.toUpperCase()} to ${recipient}`,
          subtitle: messageText,
          actionUri: uri,
        });
        if (isAndroidDevice()) {
          triggerUri(uri);
        }
        if (webhookUrl) {
          void dispatchWebhook(webhookUrl, "send_message", p);
        }
      } else if (action.type === "open_app") {
        const appName = String(p.appName ?? "");
        const matched = apps.find(
          (a) => a.name.toLowerCase() === appName.toLowerCase()
        );
        appendLog({
          type: "app",
          title: `Opened ${matched?.name || appName}`,
          subtitle: matched?.packageName || "Android App",
        });
        if (matched && isAndroidDevice()) {
          launchAndroidApp(matched);
        }
        if (webhookUrl) {
          void dispatchWebhook(webhookUrl, "open_app", p);
        }
      } else if (action.type === "manage_schedule") {
        const op = String(p.action ?? "");
        const title = String(p.title ?? "").trim();
        if (op === "add" && title) {
          const catRaw = String(p.category ?? "personal");
          const category: ScheduleEvent["category"] =
            catRaw === "work" ||
            catRaw === "health" ||
            catRaw === "errands" ||
            catRaw === "personal"
              ? catRaw
              : "personal";
          setSchedule((prev) => [
            {
              id: `ev-${Date.now()}`,
              title,
              date: String(p.date ?? "Today"),
              time: String(p.time ?? "09:00 AM"),
              category,
              completed: false,
            },
            ...prev,
          ]);
        } else if (op === "complete" && title) {
          const q = title.toLowerCase();
          setSchedule((prev) =>
            prev.map((ev) =>
              ev.title.toLowerCase().includes(q)
                ? { ...ev, completed: true }
                : ev
            )
          );
        } else if (op === "delete" && title) {
          const q = title.toLowerCase();
          setSchedule((prev) =>
            prev.filter((ev) => !ev.title.toLowerCase().includes(q))
          );
        }
      } else if (action.type === "manage_reminder") {
        const op = String(p.action ?? "");
        const title = String(p.title ?? "").trim();
        if (op === "add" && title) {
          const prioRaw = String(p.priority ?? "medium");
          const priority: ReminderItem["priority"] =
            prioRaw === "low" || prioRaw === "high" || prioRaw === "medium"
              ? prioRaw
              : "medium";
          setReminders((prev) => [
            {
              id: `rem-${Date.now()}`,
              title,
              time: String(p.time ?? "Today"),
              priority,
              completed: false,
            },
            ...prev,
          ]);
        } else if (op === "complete" && title) {
          const q = title.toLowerCase();
          setReminders((prev) =>
            prev.map((r) =>
              r.title.toLowerCase().includes(q) ? { ...r, completed: true } : r
            )
          );
        } else if (op === "delete" && title) {
          const q = title.toLowerCase();
          setReminders((prev) =>
            prev.filter((r) => !r.title.toLowerCase().includes(q))
          );
        }
      }
    }
  };

  const handleSendCommand = async (text: string) => {
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      text,
      timestamp: nowTimeLabel(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setStatus("thinking");

    try {
      const history = messages.slice(-10).map((m) => ({
        role: m.role === "user" ? ("user" as const) : ("model" as const),
        text: m.text,
      }));

      const res = await fetch("/api/jarvis/command", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          history,
          deviceState: {
            settings,
            contacts,
            apps: apps.map((a) => ({
              id: a.id,
              name: a.name,
              packageName: a.packageName,
              category: a.category,
            })),
            schedule,
            reminders,
            localTime: new Date().toLocaleString(),
          },
        }),
      });

      const data = (await res.json()) as {
        reply?: string;
        actions?: JarvisAction[];
        error?: string;
      };

      if (!res.ok) {
        throw new Error(data.error || "Command request failed");
      }

      const actions = data.actions ?? [];
      if (actions.length > 0) {
        applyJarvisActions(actions);
      }

      const replyText =
        data.reply || "Done. Your request has been processed.";
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          text: replyText,
          timestamp: nowTimeLabel(),
          actions,
        },
      ]);

      if (autoSpeak) {
        void speakText(replyText);
      } else {
        setStatus("idle");
      }
    } catch (err) {
      const errMsg =
        err instanceof Error ? err.message : "Could not reach Jarvis backend.";
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: "assistant",
          text: errMsg,
          timestamp: nowTimeLabel(),
          isError: true,
        },
      ]);
      setStatus("idle");
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0B0E14] text-slate-900 dark:text-slate-100">
      <TopBar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onOpenQuickReminder={() => setReminderModalOpen(true)}
      />

      {activeCall && (
        <ActiveCallOverlay
          call={activeCall}
          onToggleMute={() =>
            setActiveCall((c) => (c ? { ...c, muted: !c.muted } : null))
          }
          onToggleSpeaker={() =>
            setActiveCall((c) => (c ? { ...c, speaker: !c.speaker } : null))
          }
          onEndCall={() => setActiveCall(null)}
        />
      )}

      <main>
        {activeTab === "assistant" && (
          <AssistantView
            messages={messages}
            status={status}
            autoSpeak={autoSpeak}
            onToggleAutoSpeak={() => setAutoSpeak((v) => !v)}
            onSendCommand={handleSendCommand}
            settings={settings}
            schedule={schedule}
            reminders={reminders}
            apps={apps}
            onQuickToggleSetting={(key) =>
              updateSetting(key, !settings[key] as DeviceSettings[typeof key])
            }
          />
        )}

        {activeTab === "controls" && (
          <PhoneControlsView
            settings={settings}
            onUpdateSetting={updateSetting}
            apps={apps}
            contacts={contacts}
            onAddContact={(c) =>
              setContacts((prev) => [
                { ...c, id: `c-${Date.now()}` },
                ...prev,
              ])
            }
            onStartCall={(name, phone) => startCall(name, phone, "voice")}
            onLaunchApp={(app) =>
              appendLog({
                type: "app",
                title: `Opened ${app.name}`,
                subtitle: app.packageName,
              })
            }
            logs={logs}
          />
        )}

        {activeTab === "schedule" && (
          <ScheduleView
            schedule={schedule}
            reminders={reminders}
            onAddEvent={(ev) =>
              setSchedule((prev) => [
                { ...ev, id: `ev-${Date.now()}`, completed: false },
                ...prev,
              ])
            }
            onToggleEvent={(id) =>
              setSchedule((prev) =>
                prev.map((ev) =>
                  ev.id === id ? { ...ev, completed: !ev.completed } : ev
                )
              )
            }
            onDeleteEvent={(id) =>
              setSchedule((prev) => prev.filter((ev) => ev.id !== id))
            }
            onAddReminder={(rem) =>
              setReminders((prev) => [
                { ...rem, id: `rem-${Date.now()}`, completed: false },
                ...prev,
              ])
            }
            onToggleReminder={(id) =>
              setReminders((prev) =>
                prev.map((r) =>
                  r.id === id ? { ...r, completed: !r.completed } : r
                )
              )
            }
            onDeleteReminder={(id) =>
              setReminders((prev) => prev.filter((r) => r.id !== id))
            }
          />
        )}

        {activeTab === "bridge" && (
          <AndroidBridgeView
            webhookUrl={webhookUrl}
            onSaveWebhookUrl={setWebhookUrl}
          />
        )}
      </main>

      <QuickReminderModal
        isOpen={reminderModalOpen}
        onClose={() => setReminderModalOpen(false)}
        onAdd={(rem) => {
          setReminders((prev) => [
            { ...rem, id: `rem-${Date.now()}`, completed: false },
            ...prev,
          ]);
        }}
      />
    </div>
  );
}
