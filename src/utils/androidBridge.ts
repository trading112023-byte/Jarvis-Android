import type { AndroidApp } from "../types/jarvis";

export function isAndroidDevice(): boolean {
  if (typeof navigator === "undefined") return false;
  return /android/i.test(navigator.userAgent);
}

export function normalizePhoneForUri(phone: string): string {
  return phone.replace(/[^\d+]/g, "");
}

export function buildCallUri(phone: string): string {
  const clean = normalizePhoneForUri(phone);
  return clean ? `tel:${clean}` : "tel:";
}

export function buildMessageUri(
  platform: string,
  phone: string,
  email: string,
  text: string
): string {
  const cleanPhone = normalizePhoneForUri(phone).replace(/^\+/, "");
  const encoded = encodeURIComponent(text);

  if (platform === "sms") {
    return cleanPhone ? `sms:+${cleanPhone}?body=${encoded}` : `sms:?body=${encoded}`;
  }
  if (platform === "email") {
    return `mailto:${email || ""}?body=${encoded}`;
  }
  // WhatsApp deep link works seamlessly on Android & Web
  if (cleanPhone) {
    return `https://wa.me/${cleanPhone}?text=${encoded}`;
  }
  return `https://wa.me/?text=${encoded}`;
}

export function buildSettingIntentUri(setting: string): string {
  const map: Record<string, string> = {
    wifi: "intent:#Intent;action=android.settings.WIFI_SETTINGS;end",
    bluetooth: "intent:#Intent;action=android.settings.BLUETOOTH_SETTINGS;end",
    mobileData: "intent:#Intent;action=android.settings.DATA_ROAMING_SETTINGS;end",
    location: "intent:#Intent;action=android.settings.LOCATION_SOURCE_SETTINGS;end",
    airplaneMode: "intent:#Intent;action=android.settings.AIRPLANE_MODE_SETTINGS;end",
    dnd: "intent:#Intent;action=android.settings.ZEN_MODE_PRIORITY_SETTINGS;end",
    brightness: "intent:#Intent;action=android.settings.DISPLAY_SETTINGS;end",
    volume: "intent:#Intent;action=android.settings.SOUND_SETTINGS;end",
    darkMode: "intent:#Intent;action=android.settings.DISPLAY_SETTINGS;end",
    flashlight: "intent:#Intent;action=android.settings.SETTINGS;end",
  };
  return map[setting] ?? "intent:#Intent;action=android.settings.SETTINGS;end";
}

export function triggerUri(uri: string): boolean {
  if (!uri) return false;
  try {
    if (uri.startsWith("http://") || uri.startsWith("https://")) {
      const a = document.createElement("a");
      a.href = uri;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      return true;
    }

    // For tel:, sms:, mailto:, intent:// use hidden anchor click (avoids window.open popup blocks)
    const a = document.createElement("a");
    a.href = uri;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return true;
  } catch {
    return false;
  }
}

export function launchAndroidApp(app: AndroidApp): { launchedUri: string } {
  const target = isAndroidDevice() ? app.intentUri : app.webUrl;
  triggerUri(target);
  return { launchedUri: target };
}

export async function dispatchWebhook(
  webhookUrl: string,
  event: string,
  payload: Record<string, unknown>
): Promise<{ ok: boolean; statusText: string }> {
  if (!webhookUrl.trim()) {
    return { ok: false, statusText: "No webhook URL configured" };
  }
  try {
    const res = await fetch(webhookUrl.trim(), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        source: "jarvis-assistant",
        event,
        payload,
        sentAt: new Date().toISOString(),
      }),
    });
    return { ok: res.ok, statusText: `${res.status} ${res.statusText}` };
  } catch (err) {
    return {
      ok: false,
      statusText: err instanceof Error ? err.message : "Network error",
    };
  }
}
