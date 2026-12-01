import type {
  AndroidApp,
  Contact,
  DeviceSettings,
  ReminderItem,
  ScheduleEvent,
} from "../types/jarvis";

export const DEFAULT_SETTINGS: DeviceSettings = {
  wifi: true,
  bluetooth: true,
  mobileData: true,
  flashlight: false,
  dnd: false,
  location: true,
  airplaneMode: false,
  darkMode: true,
  brightness: 78,
  volume: 65,
};

export const DEFAULT_CONTACTS: Contact[] = [
  {
    id: "c-mummy",
    name: "Mummy",
    relation: "Mom",
    phone: "+91 98100 11223",
  },
  {
    id: "c-papa",
    name: "Papa",
    relation: "Dad",
    phone: "+91 98100 44556",
  },
  {
    id: "c-rohan",
    name: "Rohan Verma",
    relation: "Friend",
    phone: "+91 98201 77889",
    email: "rohan.verma@example.com",
  },
  {
    id: "c-priya",
    name: "Priya Sharma",
    relation: "Manager",
    phone: "+91 98330 22334",
    email: "priya.sharma@example.com",
  },
  {
    id: "c-office",
    name: "Office Desk",
    relation: "Work",
    phone: "+91 11 4050 9900",
    email: "desk@example.com",
  },
];

export const DEFAULT_APPS: AndroidApp[] = [
  {
    id: "whatsapp",
    name: "WhatsApp",
    packageName: "com.whatsapp",
    category: "Messaging",
    webUrl: "https://web.whatsapp.com",
    intentUri: "intent://send#Intent;package=com.whatsapp;scheme=whatsapp;end",
    accentClass: "text-emerald-500",
  },
  {
    id: "phone",
    name: "Phone",
    packageName: "com.android.dialer",
    category: "Communication",
    webUrl: "tel:",
    intentUri: "tel:",
    accentClass: "text-blue-500",
  },
  {
    id: "messages",
    name: "Messages",
    packageName: "com.google.android.apps.messaging",
    category: "SMS",
    webUrl: "sms:",
    intentUri: "sms:",
    accentClass: "text-sky-500",
  },
  {
    id: "youtube",
    name: "YouTube",
    packageName: "com.google.android.youtube",
    category: "Media",
    webUrl: "https://m.youtube.com",
    intentUri:
      "intent://www.youtube.com#Intent;package=com.google.android.youtube;scheme=https;end",
    accentClass: "text-rose-500",
  },
  {
    id: "maps",
    name: "Maps",
    packageName: "com.google.android.apps.maps",
    category: "Navigation",
    webUrl: "https://maps.google.com",
    intentUri:
      "intent://maps.google.com#Intent;package=com.google.android.apps.maps;scheme=https;end",
    accentClass: "text-amber-500",
  },
  {
    id: "gmail",
    name: "Gmail",
    packageName: "com.google.android.gm",
    category: "Email",
    webUrl: "https://mail.google.com",
    intentUri: "mailto:",
    accentClass: "text-red-500",
  },
  {
    id: "spotify",
    name: "Spotify",
    packageName: "com.spotify.music",
    category: "Music",
    webUrl: "https://open.spotify.com",
    intentUri: "intent://open#Intent;package=com.spotify.music;scheme=spotify;end",
    accentClass: "text-emerald-400",
  },
  {
    id: "camera",
    name: "Camera",
    packageName: "com.android.camera",
    category: "System",
    webUrl: "intent:#Intent;action=android.media.action.IMAGE_CAPTURE;end",
    intentUri: "intent:#Intent;action=android.media.action.IMAGE_CAPTURE;end",
    accentClass: "text-indigo-400",
  },
  {
    id: "instagram",
    name: "Instagram",
    packageName: "com.instagram.android",
    category: "Social",
    webUrl: "https://www.instagram.com",
    intentUri:
      "intent://instagram.com#Intent;package=com.instagram.android;scheme=https;end",
    accentClass: "text-pink-500",
  },
  {
    id: "chrome",
    name: "Chrome",
    packageName: "com.android.chrome",
    category: "Browser",
    webUrl: "https://www.google.com",
    intentUri:
      "intent://www.google.com#Intent;package=com.android.chrome;scheme=https;end",
    accentClass: "text-blue-400",
  },
  {
    id: "calendar",
    name: "Calendar",
    packageName: "com.google.android.calendar",
    category: "Productivity",
    webUrl: "https://calendar.google.com",
    intentUri:
      "intent://calendar.google.com#Intent;package=com.google.android.calendar;scheme=https;end",
    accentClass: "text-blue-500",
  },
  {
    id: "settings",
    name: "Settings",
    packageName: "com.android.settings",
    category: "System",
    webUrl: "intent:#Intent;action=android.settings.SETTINGS;end",
    intentUri: "intent:#Intent;action=android.settings.SETTINGS;end",
    accentClass: "text-slate-400",
  },
];

export const DEFAULT_SCHEDULE: ScheduleEvent[] = [
  {
    id: "ev-1",
    title: "Morning Standup with Product Team",
    date: "Today",
    time: "10:00 AM",
    category: "work",
    completed: false,
  },
  {
    id: "ev-2",
    title: "Client Sync & Prototype Demo",
    date: "Today",
    time: "02:30 PM",
    category: "work",
    completed: false,
  },
  {
    id: "ev-3",
    title: "Evening Gym & Cardio Session",
    date: "Today",
    time: "06:45 PM",
    category: "health",
    completed: false,
  },
];

export const DEFAULT_REMINDERS: ReminderItem[] = [
  {
    id: "rem-1",
    title: "Pay broadband bill before 8 PM",
    time: "05:30 PM",
    priority: "high",
    completed: false,
  },
  {
    id: "rem-2",
    title: "Call Mummy after dinner",
    time: "09:00 PM",
    priority: "medium",
    completed: false,
  },
  {
    id: "rem-3",
    title: "Pack charger & powerbank for tomorrow",
    time: "10:15 PM",
    priority: "low",
    completed: false,
  },
];

export const QUICK_PROMPTS = [
  "Aaj ka schedule aur reminders batao",
  "Mummy ko call karo",
  "Rohan ko WhatsApp par message bhejo ki main 10 min mein aa raha hu",
  "Wi-Fi off karo aur brightness 50% set karo",
  "Kal subah 7 AM gym ka reminder lagao",
  "YouTube open karo",
];
