import { useEffect, useState } from "react";
import { Mic, MicOff, Phone, PhoneOff, Volume2 } from "lucide-react";
import type { ActiveCallState } from "../types/jarvis";
import { buildCallUri, triggerUri } from "../utils/androidBridge";

interface ActiveCallOverlayProps {
  call: ActiveCallState;
  onToggleMute: () => void;
  onToggleSpeaker: () => void;
  onEndCall: () => void;
}

export function ActiveCallOverlay({
  call,
  onToggleMute,
  onToggleSpeaker,
  onEndCall,
}: ActiveCallOverlayProps) {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setElapsed(Math.floor((Date.now() - call.startedAt) / 1000));
    }, 1000);
    return () => window.clearInterval(id);
  }, [call.startedAt]);

  const mins = String(Math.floor(elapsed / 60)).padStart(2, "0");
  const secs = String(elapsed % 60).padStart(2, "0");

  return (
    <div className="fixed top-14 md:top-20 right-4 left-4 md:left-auto md:w-96 z-50 rounded-2xl border border-slate-200 dark:border-white/12 bg-white/95 dark:bg-[#131822]/95 backdrop-blur-md shadow-2xl p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-blue-600 dark:text-blue-400">
            {call.callType === "video" ? "Video call" : "Voice call"} ·{" "}
            <span className="font-mono">{mins}:{secs}</span>
          </p>
          <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white truncate mt-0.5">
            {call.contactName}
          </h3>
          <p className="font-mono text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {call.phone || "Number unavailable"}
          </p>
        </div>

        <button
          type="button"
          onClick={onEndCall}
          aria-label="End call"
          className="h-11 w-11 rounded-full bg-rose-600 hover:bg-rose-700 text-white flex items-center justify-center shrink-0 transition-colors"
        >
          <PhoneOff className="h-5 w-5" />
        </button>
      </div>

      <div className="mt-4 flex items-center gap-2">
        <button
          type="button"
          onClick={onToggleMute}
          className={`flex-1 min-h-[44px] rounded-xl border text-xs font-medium flex items-center justify-center gap-1.5 transition-colors ${
            call.muted
              ? "bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-slate-900 dark:border-white"
              : "border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/5"
          }`}
        >
          {call.muted ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
          <span>{call.muted ? "Muted" : "Mute"}</span>
        </button>

        <button
          type="button"
          onClick={onToggleSpeaker}
          className={`flex-1 min-h-[44px] rounded-xl border text-xs font-medium flex items-center justify-center gap-1.5 transition-colors ${
            call.speaker
              ? "bg-blue-600 text-white border-blue-600"
              : "border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/5"
          }`}
        >
          <Volume2 className="h-4 w-4" />
          <span>Speaker</span>
        </button>

        {call.phone && (
          <button
            type="button"
            onClick={() => triggerUri(buildCallUri(call.phone))}
            className="flex-1 min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium flex items-center justify-center gap-1.5 transition-colors"
          >
            <Phone className="h-4 w-4" />
            <span>Dialer</span>
          </button>
        )}
      </div>
    </div>
  );
}
