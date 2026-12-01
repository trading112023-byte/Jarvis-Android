import "dotenv/config";
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";
import type { Content, FunctionDeclaration, Part } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

const aiBeta = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: "v1beta",
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

async function withRetry<T>(fn: () => Promise<T>, retries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isTransient = msg.includes("503") || msg.includes("UNAVAILABLE");
      if (!isTransient || attempt === retries) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 600 * (attempt + 1)));
    }
  }
  throw lastError;
}

interface ContactInput {
  id: string;
  name: string;
  relation?: string;
  phone: string;
  email?: string;
}

interface AppInput {
  id: string;
  name: string;
  packageName: string;
  category: string;
}

interface ScheduleInput {
  id: string;
  title: string;
  date: string;
  time: string;
  category: string;
  completed: boolean;
}

interface ReminderInput {
  id: string;
  title: string;
  time: string;
  priority: "low" | "medium" | "high";
  completed: boolean;
}

interface DeviceStateInput {
  settings: {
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
  };
  contacts: ContactInput[];
  apps: AppInput[];
  schedule: ScheduleInput[];
  reminders: ReminderInput[];
  localTime?: string;
}

interface ExecutedAction {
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

const jarvisTools: FunctionDeclaration[] = [
  {
    name: "open_app",
    description:
      "Open an Android application on the user's phone (e.g., WhatsApp, YouTube, Instagram, Maps, Camera, Gmail, Spotify, Chrome, Settings, Phone, Messages, Calendar, Clock).",
    parameters: {
      type: Type.OBJECT,
      properties: {
        appName: {
          type: Type.STRING,
          description: "The name of the app to open, e.g. WhatsApp, YouTube, Camera, Settings.",
        },
      },
      required: ["appName"],
    },
  },
  {
    name: "make_call",
    description:
      "Initiate a phone call to a contact by name or phone number.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        recipient: {
          type: Type.STRING,
          description: "Contact name (e.g., Mummy, Rohan) or phone number.",
        },
        callType: {
          type: Type.STRING,
          description: "voice or video",
        },
      },
      required: ["recipient"],
    },
  },
  {
    name: "send_message",
    description:
      "Send a message (SMS, WhatsApp, or Email) to a contact or phone number.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        recipient: {
          type: Type.STRING,
          description: "Name or phone number / email of the recipient.",
        },
        platform: {
          type: Type.STRING,
          description: "whatsapp, sms, or email",
        },
        messageText: {
          type: Type.STRING,
          description: "The exact message body to send.",
        },
      },
      required: ["recipient", "messageText"],
    },
  },
  {
    name: "control_setting",
    description:
      "Toggle or adjust Android phone settings such as Wi-Fi, Bluetooth, Mobile Data, Flashlight, Do Not Disturb, Location, Airplane Mode, Dark Mode, Brightness, or Volume.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        setting: {
          type: Type.STRING,
          description:
            "One of: wifi, bluetooth, mobileData, flashlight, dnd, location, airplaneMode, darkMode, brightness, volume",
        },
        enabled: {
          type: Type.BOOLEAN,
          description: "True to turn on, false to turn off (for boolean settings).",
        },
        level: {
          type: Type.NUMBER,
          description: "Numeric level 0-100 for brightness or volume.",
        },
      },
      required: ["setting"],
    },
  },
  {
    name: "manage_schedule",
    description:
      "Add, complete, delete, or list daily schedule events and meetings.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        action: {
          type: Type.STRING,
          description: "add, complete, delete, or list",
        },
        title: {
          type: Type.STRING,
          description: "Event title (required for add, complete, or delete).",
        },
        time: {
          type: Type.STRING,
          description: "Time string like '09:30 AM' or '18:00'.",
        },
        date: {
          type: Type.STRING,
          description: "Date label like 'Today', 'Tomorrow', or YYYY-MM-DD.",
        },
        category: {
          type: Type.STRING,
          description: "work, personal, health, or errands",
        },
      },
      required: ["action"],
    },
  },
  {
    name: "manage_reminder",
    description:
      "Create, complete, delete, or list reminders and alarms.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        action: {
          type: Type.STRING,
          description: "add, complete, delete, or list",
        },
        title: {
          type: Type.STRING,
          description: "Reminder text.",
        },
        time: {
          type: Type.STRING,
          description: "Time for reminder, e.g. '07:00 AM' or 'In 30 mins'.",
        },
        priority: {
          type: Type.STRING,
          description: "low, medium, or high",
        },
      },
      required: ["action"],
    },
  },
  {
    name: "get_daily_briefing",
    description:
      "Read out the user's current schedule, pending reminders, and phone status summary.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        focus: {
          type: Type.STRING,
          description: "all, schedule, reminders, or settings",
        },
      },
      required: ["focus"],
    },
  },
];

function findContact(
  query: string,
  contacts: ContactInput[]
): ContactInput | undefined {
  const normalized = query.trim().toLowerCase();
  return (
    contacts.find((c) => c.name.toLowerCase() === normalized) ??
    contacts.find((c) => c.relation?.toLowerCase() === normalized) ??
    contacts.find(
      (c) =>
        c.name.toLowerCase().includes(normalized) ||
        normalized.includes(c.name.toLowerCase()) ||
        (c.relation && c.relation.toLowerCase().includes(normalized))
    )
  );
}

function findApp(query: string, apps: AppInput[]): AppInput | undefined {
  const normalized = query.trim().toLowerCase();
  return (
    apps.find((a) => a.name.toLowerCase() === normalized) ??
    apps.find(
      (a) =>
        a.name.toLowerCase().includes(normalized) ||
        normalized.includes(a.name.toLowerCase())
    )
  );
}

function resolveFunctionCall(
  name: string,
  args: Record<string, unknown>,
  deviceState: DeviceStateInput
): { result: Record<string, unknown>; action: ExecutedAction } {
  switch (name) {
    case "open_app": {
      const requested = String(args.appName ?? "");
      const matched = findApp(requested, deviceState.apps);
      const appName = matched?.name ?? requested;
      return {
        result: {
          status: "launched",
          appName,
          packageName: matched?.packageName ?? "custom.intent",
        },
        action: {
          type: "open_app",
          label: `Open ${appName}`,
          detail: matched
            ? `${matched.category} · ${matched.packageName}`
            : "Android App Launch",
          payload: {
            appId: matched?.id ?? null,
            appName,
            packageName: matched?.packageName ?? null,
          },
        },
      };
    }

    case "make_call": {
      const recipient = String(args.recipient ?? "");
      const callType = String(args.callType ?? "voice");
      const contact = findContact(recipient, deviceState.contacts);
      const displayName = contact?.name ?? recipient;
      const phone =
        contact?.phone ??
        (/[\d+]/.test(recipient) ? recipient.replace(/[^\d+]/g, "") : "");
      return {
        result: {
          status: phone ? "dialing" : "contact_number_missing",
          contactName: displayName,
          phone,
          callType,
        },
        action: {
          type: "make_call",
          label: `Call ${displayName}`,
          detail: phone ? `${phone} · ${callType} call` : "Add phone number to dial",
          payload: {
            contactName: displayName,
            phone,
            callType,
          },
        },
      };
    }

    case "send_message": {
      const recipient = String(args.recipient ?? "");
      const platform = String(args.platform ?? "whatsapp").toLowerCase();
      const messageText = String(args.messageText ?? "");
      const contact = findContact(recipient, deviceState.contacts);
      const displayName = contact?.name ?? recipient;
      const phone =
        contact?.phone ??
        (/[\d+]/.test(recipient) ? recipient.replace(/[^\d+]/g, "") : "");
      const email = contact?.email ?? "";
      return {
        result: {
          status: "prepared",
          recipient: displayName,
          phone,
          email,
          platform,
          messageText,
        },
        action: {
          type: "send_message",
          label: `${platform === "sms" ? "SMS" : platform === "email" ? "Email" : "WhatsApp"} to ${displayName}`,
          detail: messageText,
          payload: {
            recipient: displayName,
            phone,
            email,
            platform,
            messageText,
          },
        },
      };
    }

    case "control_setting": {
      const setting = String(args.setting ?? "");
      const current = deviceState.settings;
      const settingLabels: Record<string, string> = {
        wifi: "Wi-Fi",
        bluetooth: "Bluetooth",
        mobileData: "Mobile Data",
        flashlight: "Flashlight",
        dnd: "Do Not Disturb",
        location: "Location",
        airplaneMode: "Airplane Mode",
        darkMode: "Dark Theme",
        brightness: "Brightness",
        volume: "Media Volume",
      };
      const label = settingLabels[setting] ?? setting;
      const isNumeric = setting === "brightness" || setting === "volume";
      let nextValue: boolean | number;
      if (isNumeric) {
        const raw = typeof args.level === "number" ? args.level : 60;
        nextValue = Math.max(0, Math.min(100, Math.round(raw)));
      } else {
        const prev = Boolean(
          current[setting as keyof DeviceStateInput["settings"]]
        );
        nextValue = typeof args.enabled === "boolean" ? args.enabled : !prev;
      }
      return {
        result: {
          status: "updated",
          setting,
          value: nextValue,
        },
        action: {
          type: "control_setting",
          label: `${label} ${
            typeof nextValue === "number"
              ? `${nextValue}%`
              : nextValue
                ? "On"
                : "Off"
          }`,
          detail: "Device setting updated",
          payload: {
            setting,
            value: nextValue,
          },
        },
      };
    }

    case "manage_schedule": {
      const action = String(args.action ?? "list").toLowerCase();
      const title = String(args.title ?? "").trim();
      const time = String(args.time ?? "09:00 AM").trim();
      const date = String(args.date ?? "Today").trim();
      const category = String(args.category ?? "personal").toLowerCase();

      if (action === "list") {
        return {
          result: { schedule: deviceState.schedule },
          action: {
            type: "manage_schedule",
            label: "Schedule checked",
            detail: `${deviceState.schedule.length} scheduled items`,
            payload: { action: "list" },
          },
        };
      }

      return {
        result: {
          status: "ok",
          action,
          title,
          time,
          date,
          category,
        },
        action: {
          type: "manage_schedule",
          label:
            action === "add"
              ? `Scheduled: ${title}`
              : action === "complete"
                ? `Completed: ${title}`
                : `Removed: ${title}`,
          detail: `${date} · ${time}`,
          payload: { action, title, time, date, category },
        },
      };
    }

    case "manage_reminder": {
      const action = String(args.action ?? "list").toLowerCase();
      const title = String(args.title ?? "").trim();
      const time = String(args.time ?? "Today").trim();
      const priority = String(args.priority ?? "medium").toLowerCase();

      if (action === "list") {
        return {
          result: { reminders: deviceState.reminders },
          action: {
            type: "manage_reminder",
            label: "Reminders checked",
            detail: `${deviceState.reminders.filter((r) => !r.completed).length} active reminders`,
            payload: { action: "list" },
          },
        };
      }

      return {
        result: {
          status: "ok",
          action,
          title,
          time,
          priority,
        },
        action: {
          type: "manage_reminder",
          label:
            action === "add"
              ? `Reminder: ${title}`
              : action === "complete"
                ? `Done: ${title}`
                : `Deleted: ${title}`,
          detail: `${time} · ${priority} priority`,
          payload: { action, title, time, priority },
        },
      };
    }

    case "get_daily_briefing":
    default: {
      const pendingReminders = deviceState.reminders.filter((r) => !r.completed);
      const upcomingEvents = deviceState.schedule.filter((s) => !s.completed);
      return {
        result: {
          upcomingSchedule: upcomingEvents,
          pendingReminders,
          settings: deviceState.settings,
        },
        action: {
          type: "briefing",
          label: "Daily Briefing",
          detail: `${upcomingEvents.length} events · ${pendingReminders.length} reminders`,
          payload: {
            upcomingCount: upcomingEvents.length,
            reminderCount: pendingReminders.length,
          },
        },
      };
    }
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "2mb" }));

  app.post("/api/jarvis/command", async (req, res) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        res.status(500).json({
          error:
            "GEMINI_API_KEY is missing. Please add it in Settings > Secrets.",
        });
        return;
      }

      const { message, history = [], deviceState } = req.body as {
        message?: string;
        history?: Array<{ role: "user" | "model"; text: string }>;
        deviceState?: DeviceStateInput;
      };

      if (!message || typeof message !== "string") {
        res.status(400).json({ error: "A command message is required." });
        return;
      }

      const safeState: DeviceStateInput = deviceState ?? {
        settings: {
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
        },
        contacts: [],
        apps: [],
        schedule: [],
        reminders: [],
      };

      const systemInstruction = `You are Jarvis, the user's personal Android phone assistant.
Language style: Mirror the user's language naturally. If the user writes in Hinglish (Hindi + English in Latin script, e.g., "Mummy ko call karo", "Wi-Fi band karo", "aaj ka schedule batao") or Hindi, respond in clear, friendly, concise Hinglish/Hindi. If the user writes in English, respond in crisp, natural English.
Role & capabilities:
- You directly control the user's phone actions using the provided tools: opening apps, making phone calls, sending WhatsApp/SMS/Email messages, changing settings (Wi-Fi, Bluetooth, Flashlight, DND, Mobile Data, Location, Airplane Mode, Dark Mode, Brightness, Volume), and managing their daily schedule and reminders.
- Always invoke the relevant tool(s) when the user asks to perform an action or check their schedule/reminders.
- Keep responses short, direct, and easy to listen to when spoken aloud (1-3 sentences max, no markdown clutter or robotic prefixes).
- Current local time: ${safeState.localTime ?? new Date().toISOString()}
- Known contacts: ${safeState.contacts.map((c) => `${c.name}${c.relation ? ` (${c.relation})` : ""}: ${c.phone}`).join("; ") || "None"}
- Available apps: ${safeState.apps.map((a) => a.name).join(", ") || "Standard Android apps"}
- Current settings: Wi-Fi ${safeState.settings.wifi ? "On" : "Off"}, Bluetooth ${safeState.settings.bluetooth ? "On" : "Off"}, Mobile Data ${safeState.settings.mobileData ? "On" : "Off"}, Flashlight ${safeState.settings.flashlight ? "On" : "Off"}, DND ${safeState.settings.dnd ? "On" : "Off"}, Brightness ${safeState.settings.brightness}%, Volume ${safeState.settings.volume}%.`;

      const contents: Content[] = [
        ...history.slice(-10).map((item) => ({
          role: item.role,
          parts: [{ text: item.text }],
        })),
        { role: "user", parts: [{ text: message }] },
      ];

      const firstResponse = await withRetry(() =>
        ai.models.generateContent({
          model: "gemini-4-hydrogen",
          contents,
          config: {
            systemInstruction,
            tools: [{ functionDeclarations: jarvisTools }],
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          },
        })
      );

      const functionCalls = firstResponse.functionCalls;
      if (!functionCalls || functionCalls.length === 0) {
        res.json({
          reply:
            firstResponse.text?.trim() ||
            "Done. Let me know what else you need.",
          actions: [],
        });
        return;
      }

      const actions: ExecutedAction[] = [];
      const responseParts: Part[] = [];

      for (const call of functionCalls) {
        const callName = call.name ?? "get_daily_briefing";
        const callArgs = (call.args ?? {}) as Record<string, unknown>;
        const resolved = resolveFunctionCall(callName, callArgs, safeState);
        actions.push(resolved.action);
        responseParts.push({
          functionResponse: {
            id: call.id,
            name: callName,
            response: resolved.result,
          },
        });
      }

      const modelContent = firstResponse.candidates?.[0]?.content;
      const followUpContents: Content[] = modelContent
        ? [
            ...contents,
            modelContent,
            { role: "user", parts: responseParts },
          ]
        : contents;

      const secondResponse = await withRetry(() =>
        ai.models.generateContent({
          model: "gemini-4-hydrogen",
          contents: followUpContents,
          config: {
            systemInstruction,
            tools: [{ functionDeclarations: jarvisTools }],
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          },
        })
      );

      res.json({
        reply:
          secondResponse.text?.trim() ||
          actions.map((a) => a.label).join(". "),
        actions,
      });
    } catch (error) {
      const msg =
        error instanceof Error ? error.message : "Failed to process command";
      console.error("Jarvis command error:", msg);
      res.status(500).json({ error: msg });
    }
  });

  app.post("/api/jarvis/speak", async (req, res) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        res.status(500).json({ error: "GEMINI_API_KEY is not configured." });
        return;
      }

      const { text } = req.body as { text?: string };
      if (!text || typeof text !== "string") {
        res.status(400).json({ error: "Text is required for speech." });
        return;
      }

      const interaction = await withRetry(() =>
        aiBeta.interactions.create({
          model: "gemini-3.8-flash-lite-tts",
          input: [
            {
              type: "text",
              text: text.slice(0, 600),
              annotations: [
                {
                  type: "speech_metadata",
                  style: "Warm, crisp, composed personal assistant voice",
                },
              ],
            },
          ],
          response_format: { type: "audio" },
          generation_config: {
            speech_config: [
              {
                voice: "Charon",
              },
            ],
          },
        })
      );

      const base64Audio = interaction.output_audio?.data;

      if (!base64Audio) {
        res.status(502).json({ error: "No audio generated by TTS model." });
        return;
      }

      res.json({
        audioBase64: base64Audio,
        mimeType: interaction.output_audio?.mime_type || "audio/wav",
      });
    } catch (error) {
      const msg =
        error instanceof Error ? error.message : "Speech generation failed";
      console.error("Jarvis TTS error:", msg);
      res.status(500).json({ error: msg });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, "0.0.0.0", () => {
    console.log(`Jarvis server running on http://0.0.0.0:${port}`);
  });
}

startServer();
