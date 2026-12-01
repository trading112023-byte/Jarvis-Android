import { useState } from "react";
import {
  BellRing,
  Check,
  Copy,
  Send,
  Smartphone,
  Webhook,
} from "lucide-react";
import { dispatchWebhook, isAndroidDevice } from "../utils/androidBridge";

interface AndroidBridgeViewProps {
  webhookUrl: string;
  onSaveWebhookUrl: (url: string) => void;
}

const KOTLIN_BRIDGE_SNIPPET = `// MainActivity.kt (Android Companion Bridge for Jarvis)
package com.personal.jarvis

import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.provider.Settings
import android.webkit.JavascriptInterface
import android.webkit.WebView
import androidx.appcompat.app.AppCompatActivity

class MainActivity : AppCompatActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val webView = WebView(this)
        webView.settings.javaScriptEnabled = true
        webView.settings.domStorageEnabled = true
        webView.addJavascriptInterface(JarvisAndroidBridge(), "AndroidJarvis")
        webView.loadUrl("YOUR_DEPLOYED_JARVIS_APP_URL")
        setContentView(webView)
    }

    inner class JarvisAndroidBridge {
        @JavascriptInterface
        fun openApp(packageName: String) {
            val launch = packageManager.getLaunchIntentForPackage(packageName)
            if (launch != null) startActivity(launch)
        }

        @JavascriptInterface
        fun callNumber(phone: String) {
            val intent = Intent(Intent.ACTION_CALL, Uri.parse("tel:$phone"))
            startActivity(intent)
        }

        @JavascriptInterface
        fun openSystemSetting(action: String) {
            startActivity(Intent(action))
        }
    }
}`;

export function AndroidBridgeView({
  webhookUrl,
  onSaveWebhookUrl,
}: AndroidBridgeViewProps) {
  const [draftUrl, setDraftUrl] = useState(webhookUrl);
  const [testResult, setTestResult] = useState<string | null>(null);
  const [testing, setTesting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [notifStatus, setNotifStatus] = useState<string>(
    typeof Notification !== "undefined" ? Notification.permission : "unsupported"
  );

  const onAndroid = isAndroidDevice();

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveWebhookUrl(draftUrl.trim());
    setTestResult("Webhook URL saved.");
  };

  const handleTestWebhook = async () => {
    setTesting(true);
    setTestResult(null);
    const res = await dispatchWebhook(draftUrl, "test_ping", {
      message: "Jarvis Android Bridge test ping",
    });
    setTesting(false);
    setTestResult(
      res.ok ? `Success: ${res.statusText}` : `Failed: ${res.statusText}`
    );
  };

  const handleEnableNotifications = async () => {
    if (typeof Notification === "undefined") {
      setNotifStatus("unsupported");
      return;
    }
    const perm = await Notification.requestPermission();
    setNotifStatus(perm);
    if (perm === "granted") {
      new Notification("Jarvis Reminders Ready", {
        body: "Schedule and reminder alerts are active.",
      });
    }
  };

  const handleCopyKotlin = async () => {
    try {
      await navigator.clipboard.writeText(KOTLIN_BRIDGE_SNIPPET);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 md:px-6 pt-4 md:pt-6 pb-24 md:pb-8 space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Real Android Setup & MacroDroid Webhook */}
        <div className="lg:col-span-6 space-y-6">
          <section className="rounded-2xl border border-slate-200 dark:border-white/8 bg-white dark:bg-[#131822] p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                  <Smartphone className="h-4 w-4 text-blue-500" />
                  <span>Direct Android Phone Integration</span>
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                  {onAndroid
                    ? "Android Chrome detected. Calls, SMS, WhatsApp, and OS Settings links trigger native Android intents directly."
                    : "Open this app in Chrome on your Android phone and tap Add to Home Screen so voice commands trigger native Dialer, WhatsApp, SMS, and Settings intents."}
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0B0E14] p-4 space-y-2 text-xs text-slate-600 dark:text-slate-300">
              <p className="font-semibold text-slate-900 dark:text-white">
                How to use on your Android phone right now:
              </p>
              <p>
                1. Open this URL in Android Chrome and tap Menu → Add to Home
                screen.
              </p>
              <p>
                2. Allow Microphone access when prompted so Jarvis listens to
                your Hinglish/Hindi voice commands.
              </p>
              <p>
                3. Commands like &ldquo;Mummy ko call karo&rdquo; or
                &ldquo;Rohan ko WhatsApp bhejo&rdquo; generate instant native
                Android launch actions.
              </p>
            </div>

            <div className="flex items-center justify-between gap-3 pt-1">
              <div>
                <p className="text-xs font-medium text-slate-900 dark:text-white">
                  Reminder Alerts
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Browser permission: {notifStatus}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleEnableNotifications()}
                className="min-h-[44px] px-4 rounded-xl border border-slate-200 dark:border-white/10 hover:bg-slate-50 dark:hover:bg-white/5 text-xs font-medium text-slate-800 dark:text-slate-200 inline-flex items-center gap-1.5"
              >
                <BellRing className="h-4 w-4 text-blue-500" />
                <span>Enable Alerts</span>
              </button>
            </div>
          </section>

          {/* MacroDroid / Tasker Automation Webhook */}
          <section className="rounded-2xl border border-slate-200 dark:border-white/8 bg-white dark:bg-[#131822] p-5 space-y-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                <Webhook className="h-4 w-4 text-blue-500" />
                <span>MacroDroid / Tasker Automation Webhook</span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                Android browsers block silent Wi-Fi/Bluetooth toggles for
                security. Connect a MacroDroid Webhook URL below so Jarvis
                automatically sends hardware toggle events to your phone.
              </p>
            </div>

            <form onSubmit={handleSave} className="space-y-3">
              <input
                type="url"
                value={draftUrl}
                onChange={(e) => setDraftUrl(e.target.value)}
                placeholder="https://trigger.macrodroid.com/your-device-id/jarvis"
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0B0E14] px-3.5 text-xs font-mono text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <div className="flex items-center gap-2.5">
                <button
                  type="submit"
                  className="min-h-[44px] px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-xs font-medium text-white"
                >
                  Save Webhook
                </button>
                <button
                  type="button"
                  onClick={() => void handleTestWebhook()}
                  disabled={!draftUrl.trim() || testing}
                  className="min-h-[44px] px-4 rounded-xl border border-slate-200 dark:border-white/10 hover:bg-slate-50 dark:hover:bg-white/5 disabled:opacity-50 text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>{testing ? "Sending..." : "Test Ping"}</span>
                </button>
              </div>
              {testResult && (
                <p className="text-xs text-slate-600 dark:text-slate-300 font-mono">
                  {testResult}
                </p>
              )}
            </form>
          </section>
        </div>

        {/* Right Column: Native Android Kotlin Companion Starter */}
        <section className="lg:col-span-6 rounded-2xl border border-slate-200 dark:border-white/8 bg-white dark:bg-[#131822] p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Android Native APK Bridge (Kotlin)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Optional WebView wrapper if you want to compile your own APK
              </p>
            </div>
            <button
              type="button"
              onClick={() => void handleCopyKotlin()}
              className="min-h-[40px] px-3.5 rounded-xl border border-slate-200 dark:border-white/10 hover:bg-slate-50 dark:hover:bg-white/5 text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 shrink-0"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-500" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy Code</span>
                </>
              )}
            </button>
          </div>

          <pre className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-950 text-slate-200 p-4 text-[11px] font-mono leading-relaxed overflow-x-auto max-h-[420px]">
            <code>{KOTLIN_BRIDGE_SNIPPET}</code>
          </pre>
        </section>
      </div>
    </div>
  );
}
