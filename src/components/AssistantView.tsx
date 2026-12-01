import { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  ExternalLink,
  Mic,
  MicOff,
  Phone,
  Send,
  SlidersHorizontal,
  Volume2,
  VolumeX,
} from "lucide-react";
import type {
  AndroidApp,
  ChatMessage,
  DeviceSettings,
  JarvisAction,
  JarvisStatus,
  ReminderItem,
  ScheduleEvent,
} from "../types/jarvis";
import { QUICK_PROMPTS } from "../data/defaults";
import {
  buildCallUri,
  buildMessageUri,
  buildSettingIntentUri,
  triggerUri,
} from "../utils/androidBridge";
import { AcousticOrb } from "./AcousticOrb";

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      [subIndex: number]: { transcript: string };
    };
  };
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface AssistantViewProps {
  messages: ChatMessage[];
  status: JarvisStatus;
  autoSpeak: boolean;
  onToggleAutoSpeak: () => void;
  onSendCommand: (text: string) => Promise<void>;
  settings: DeviceSettings;
  schedule: ScheduleEvent[];
  reminders: ReminderItem[];
  apps: AndroidApp[];
  onQuickToggleSetting: (key: keyof DeviceSettings) => void;
}

export function AssistantView({
  messages,
  status,
  autoSpeak,
  onToggleAutoSpeak,
  onSendCommand,
  settings,
  schedule,
  reminders,
  apps,
  onQuickToggleSetting,
}: AssistantViewProps) {
  const [input, setInput] = useState("");
  const [speechLang, setSpeechLang] = useState<"en-IN" | "hi-IN">("en-IN");
  const [isListening, setIsListening] = useState(false);
  const [speechError, setSpeechError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const threadEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, status]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const speechSupported =
    typeof window !== "undefined" &&
    ("SpeechRecognition" in window || "webkitSpeechRecognition" in window);

  const toggleVoiceInput = () => {
    setSpeechError(null);
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const RecognitionCtor =
      win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!RecognitionCtor) {
      setSpeechError(
        "Voice recognition is unavailable in this browser. Type your command below."
      );
      return;
    }

    const recognition = new RecognitionCtor();
    recognition.lang = speechLang;
    recognition.continuous = false;
    recognition.interimResults = true;

    let finalTranscript = "";
    recognition.onresult = (event) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const chunk = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += chunk;
        } else {
          interim += chunk;
        }
      }
      setInput((finalTranscript || interim).trim());
    };

    recognition.onerror = (event) => {
      setIsListening(false);
      if (event.error !== "aborted" && event.error !== "no-speech") {
        setSpeechError(`Microphone issue: ${event.error}`);
      }
    };

    recognition.onend = () => {
      setIsListening(false);
      const trimmed = finalTranscript.trim();
      if (trimmed) {
        setInput("");
        void onSendCommand(trimmed);
      }
    };

    recognitionRef.current = recognition;
    recognition.start();
    setIsListening(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || status === "thinking") return;
    setInput("");
    void onSendCommand(trimmed);
  };

  const handleActionLaunch = (action: JarvisAction) => {
    if (action.type === "make_call") {
      const phone = String(action.payload.phone ?? "");
      if (phone) triggerUri(buildCallUri(phone));
      return;
    }
    if (action.type === "send_message") {
      const platform = String(action.payload.platform ?? "whatsapp");
      const phone = String(action.payload.phone ?? "");
      const email = String(action.payload.email ?? "");
      const text = String(action.payload.messageText ?? "");
      triggerUri(buildMessageUri(platform, phone, email, text));
      return;
    }
    if (action.type === "open_app") {
      const appName = String(action.payload.appName ?? "").toLowerCase();
      const matched = apps.find((a) => a.name.toLowerCase() === appName);
      if (matched) {
        const isAndroid = /android/i.test(navigator.userAgent);
        triggerUri(isAndroid ? matched.intentUri : matched.webUrl);
      }
      return;
    }
    if (action.type === "control_setting") {
      const setting = String(action.payload.setting ?? "");
      triggerUri(buildSettingIntentUri(setting));
    }
  };

  const pendingReminders = reminders.filter((r) => !r.completed);
  const upcomingEvents = schedule.filter((s) => !s.completed);
  const effectiveStatus: JarvisStatus = isListening ? "listening" : status;

  return (
    <div className="mx-auto max-w-7xl px-4 md:px-6 pt-4 md:pt-6 pb-24 md:pb-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Main Voice & Command Conversation Column */}
        <section className="lg:col-span-8 flex flex-col rounded-2xl border border-slate-200 dark:border-white/8 bg-white dark:bg-[#131822] overflow-hidden">
          {/* Assistant Identity Header */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200/80 dark:border-white/8 px-4 md:px-6 py-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <AcousticOrb status={effectiveStatus} size="sm" />
              <div className="min-w-0">
                <h1 className="font-display text-base md:text-lg font-semibold text-slate-900 dark:text-white truncate">
                  Personal Phone Controller
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {effectiveStatus === "listening"
                    ? "Listening to your voice"
                    : effectiveStatus === "thinking"
                      ? "Processing command"
                      : effectiveStatus === "speaking"
                        ? "Speaking reply"
                        : "Ready for Hinglish, Hindi, or English commands"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {/* Language Switcher for Speech Recognition */}
              <div className="flex items-center rounded-xl bg-slate-100 dark:bg-[#0B0E14] p-1 border border-slate-200 dark:border-white/10">
                <button
                  type="button"
                  onClick={() => setSpeechLang("en-IN")}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                    speechLang === "en-IN"
                      ? "bg-white dark:bg-[#1E2634] text-slate-900 dark:text-white shadow-sm"
                      : "text-slate-500 dark:text-slate-400"
                  }`}
                >
                  Hinglish
                </button>
                <button
                  type="button"
                  onClick={() => setSpeechLang("hi-IN")}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                    speechLang === "hi-IN"
                      ? "bg-white dark:bg-[#1E2634] text-slate-900 dark:text-white shadow-sm"
                      : "text-slate-500 dark:text-slate-400"
                  }`}
                >
                  Hindi
                </button>
              </div>

              <button
                type="button"
                onClick={onToggleAutoSpeak}
                aria-label={autoSpeak ? "Mute voice replies" : "Enable voice replies"}
                className={`min-h-[40px] px-3 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                  autoSpeak
                    ? "border-blue-500/40 bg-blue-50 dark:bg-blue-500/10 text-blue-700 dark:text-blue-300"
                    : "border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-400"
                }`}
              >
                {autoSpeak ? (
                  <Volume2 className="h-4 w-4" />
                ) : (
                  <VolumeX className="h-4 w-4" />
                )}
                <span className="hidden sm:inline">
                  {autoSpeak ? "Voice On" : "Voice Off"}
                </span>
              </button>
            </div>
          </div>

          {/* Conversation Thread */}
          <div className="flex-1 min-h-[340px] max-h-[52vh] md:max-h-[520px] overflow-y-auto px-4 md:px-6 py-5 space-y-5">
            {messages.map((msg) => {
              const isUser = msg.role === "user";
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    isUser ? "items-end" : "items-start"
                  }`}
                >
                  <div
                    className={`max-w-[90%] md:max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                      isUser
                        ? "bg-blue-600 text-white"
                        : msg.isError
                          ? "bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-500/30 text-rose-800 dark:text-rose-200"
                          : "bg-slate-100 dark:bg-[#19202D] text-slate-800 dark:text-slate-100"
                    }`}
                  >
                    <p className="whitespace-pre-wrap">{msg.text}</p>
                  </div>

                  {/* Executed Action Cards */}
                  {msg.actions && msg.actions.length > 0 && (
                    <div className="mt-2.5 w-full max-w-[90%] md:max-w-[82%] space-y-2">
                      {msg.actions.map((action, idx) => {
                        const canLaunchUri =
                          action.type === "make_call" ||
                          action.type === "send_message" ||
                          action.type === "open_app" ||
                          action.type === "control_setting";
                        return (
                          <div
                            key={`${msg.id}-act-${idx}`}
                            className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0F141D] px-3.5 py-2.5"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                                  {action.label}
                                </p>
                                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                                  {action.detail}
                                </p>
                              </div>
                            </div>

                            {canLaunchUri && (
                              <button
                                type="button"
                                onClick={() => handleActionLaunch(action)}
                                className="min-h-[36px] px-3 rounded-lg bg-slate-900 dark:bg-white/10 hover:bg-slate-800 dark:hover:bg-white/15 text-xs font-medium text-white inline-flex items-center gap-1 shrink-0 transition-colors"
                              >
                                <span>Launch</span>
                                <ArrowUpRight className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <span className="mt-1.5 text-[11px] font-mono text-slate-400 dark:text-slate-500 px-1">
                    {isUser ? "You" : "Jarvis"} · {msg.timestamp}
                  </span>
                </div>
              );
            })}

            {status === "thinking" && (
              <div className="flex items-start">
                <div className="rounded-2xl bg-slate-100 dark:bg-[#19202D] px-4 py-3 text-sm text-slate-500 dark:text-slate-400">
                  Executing command...
                </div>
              </div>
            )}
            <div ref={threadEndRef} />
          </div>

          {/* Quick Suggested Hinglish / English Prompts */}
          <div className="border-t border-slate-200/80 dark:border-white/8 bg-slate-50/70 dark:bg-[#0F141D]/70 px-4 md:px-6 py-3">
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              {QUICK_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => void onSendCommand(prompt)}
                  disabled={status === "thinking"}
                  className="shrink-0 min-h-[36px] rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#171E2B] hover:border-blue-400 dark:hover:border-blue-500/50 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>

          {/* Command Composer */}
          <form
            onSubmit={handleSubmit}
            className="border-t border-slate-200/80 dark:border-white/8 p-3 md:p-4 bg-white dark:bg-[#131822]"
          >
            {speechError && (
              <p className="mb-2 text-xs text-amber-600 dark:text-amber-400 px-1">
                {speechError}
              </p>
            )}
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={toggleVoiceInput}
                disabled={!speechSupported && !isListening}
                aria-label={isListening ? "Stop listening" : "Speak to Jarvis"}
                className={`h-12 w-12 rounded-xl flex items-center justify-center shrink-0 transition-all active:scale-[0.97] ${
                  isListening
                    ? "bg-rose-600 text-white shadow-lg shadow-rose-600/25"
                    : "bg-blue-600 hover:bg-blue-700 text-white"
                }`}
              >
                {isListening ? (
                  <MicOff className="h-5 w-5" />
                ) : (
                  <Mic className="h-5 w-5" />
                )}
              </button>

              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={
                  isListening
                    ? "Sun raha hu... boliye"
                    : 'Bolo ya likho: "Mummy ko call karo", "Wi-Fi band karo"...'
                }
                className="flex-1 min-h-[48px] rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0B0E14] px-4 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />

              <button
                type="submit"
                disabled={!input.trim() || status === "thinking"}
                aria-label="Send command"
                className="h-12 px-4 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:opacity-90 disabled:opacity-40 font-medium text-sm inline-flex items-center gap-1.5 shrink-0 transition-opacity"
              >
                <Send className="h-4 w-4" />
                <span className="hidden sm:inline">Send</span>
              </button>
            </div>
          </form>
        </section>

        {/* Right Companion Column on Desktop (Live Device Snapshot) */}
        <aside className="lg:col-span-4 space-y-5">
          {/* Quick Device Toggles Summary */}
          <div className="rounded-2xl border border-slate-200 dark:border-white/8 bg-white dark:bg-[#131822] p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                Device Controls
              </h2>
              <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                Bri {settings.brightness}% · Vol {settings.volume}%
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {(
                [
                  { key: "wifi", label: "Wi-Fi" },
                  { key: "bluetooth", label: "Bluetooth" },
                  { key: "mobileData", label: "Mobile Data" },
                  { key: "dnd", label: "Do Not Disturb" },
                ] as const
              ).map((item) => {
                const active = Boolean(settings[item.key]);
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => onQuickToggleSetting(item.key)}
                    className={`min-h-[44px] rounded-xl border px-3 py-2 text-left transition-colors ${
                      active
                        ? "border-blue-500/40 bg-blue-50 dark:bg-blue-500/12 text-blue-900 dark:text-blue-100"
                        : "border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0B0E14] text-slate-600 dark:text-slate-400"
                    }`}
                  >
                    <p className="text-xs font-semibold truncate">{item.label}</p>
                    <p className="text-[11px] opacity-80">
                      {active ? "On" : "Off"}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Upcoming Schedule & Reminders Snapshot */}
          <div className="rounded-2xl border border-slate-200 dark:border-white/8 bg-white dark:bg-[#131822] p-5">
            <div className="flex items-center justify-between mb-3.5">
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                <CalendarClock className="h-4 w-4 text-blue-500" />
                <span>Next Up Today</span>
              </h2>
              <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                {upcomingEvents.length} events · {pendingReminders.length} tasks
              </span>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-white/8">
              {upcomingEvents.slice(0, 3).map((ev) => (
                <div key={ev.id} className="py-2.5 first:pt-0 last:pb-0">
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                    {ev.title}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono">
                    {ev.date} · {ev.time}
                  </p>
                </div>
              ))}
              {upcomingEvents.length === 0 && (
                <p className="text-xs text-slate-500 dark:text-slate-400 py-2">
                  No pending schedule items for today.
                </p>
              )}
            </div>

            {pendingReminders.length > 0 && (
              <div className="mt-4 pt-3.5 border-t border-slate-100 dark:border-white/8">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                  Active Reminders
                </p>
                <div className="space-y-2">
                  {pendingReminders.slice(0, 2).map((rem) => (
                    <div
                      key={rem.id}
                      className="flex items-center justify-between gap-2 text-xs"
                    >
                      <span className="text-slate-800 dark:text-slate-200 truncate">
                        {rem.title}
                      </span>
                      <span className="font-mono text-slate-500 dark:text-slate-400 shrink-0">
                        {rem.time}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Direct Android Quick Actions */}
          <div className="rounded-2xl border border-slate-200 dark:border-white/8 bg-white dark:bg-[#131822] p-5">
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white mb-3 flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-blue-500" />
              <span>Instant Phone Shortcuts</span>
            </h2>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => triggerUri("tel:")}
                className="min-h-[44px] rounded-xl border border-slate-200 dark:border-white/10 hover:bg-slate-50 dark:hover:bg-white/5 px-3 text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center justify-center gap-1.5"
              >
                <Phone className="h-3.5 w-3.5 text-blue-500" />
                <span>Phone Dialer</span>
              </button>
              <button
                type="button"
                onClick={() => triggerUri(buildSettingIntentUri("wifi"))}
                className="min-h-[44px] rounded-xl border border-slate-200 dark:border-white/10 hover:bg-slate-50 dark:hover:bg-white/5 px-3 text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center justify-center gap-1.5"
              >
                <ExternalLink className="h-3.5 w-3.5 text-blue-500" />
                <span>OS Settings</span>
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
