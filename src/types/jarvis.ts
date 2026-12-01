export type TabId = "assistant" | "controls" | "schedule" | "bridge";

export type JarvisStatus = "idle" | "listening" | "thinking" | "speaking";

export interface DeviceSettings {
  wifi: boolean;
  bluetooth: boolean;
  mobileData: boolean;
  flashlight: boolean;
  dnd: boolean;
  location: boolean;
  airplaneMode: boolean;
  darkMode: boolean;
  brightness: number;
  volume: number;
}

export interface Contact {
  id: string;
  name: string;
  relation?: string;
  phone: string;
  email?: string;
}

export interface AndroidApp {
  id: string;
  name: string;
  packageName: string;
  category: string;
  webUrl: string;
  intentUri: string;
  accentClass: string;
}

export interface ScheduleEvent {
  id: string;
  title: string;
  date: string;
  time: string;
  category: "work" | "personal" | "health" | "errands";
  completed: boolean;
}

export interface ReminderItem {
  id: string;
  title: string;
  time: string;
  priority: "low" | "medium" | "high";
  completed: boolean;
}

export interface ActivityLog {
  id: string;
  type: "call" | "message" | "app" | "setting";
  title: string;
  subtitle: string;
  timestamp: string;
  actionUri?: string;
}

export interface JarvisAction {
  type:
    | "open_app"
    | "make_call"
    | "send_message"
    | "control_setting"
    | "manage_schedule"
    | "manage_reminder"
    | "briefing";
  label: string;
  detail: string;
  payload: Record<string, unknown>;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  timestamp: string;
  actions?: JarvisAction[];
  isError?: boolean;
}

export interface ActiveCallState {
  contactName: string;
  phone: string;
  callType: "voice" | "video";
  startedAt: number;
  muted: boolean;
  speaker: boolean;
}
