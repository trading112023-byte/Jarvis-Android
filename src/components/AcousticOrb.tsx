import { motion } from "motion/react";
import type { JarvisStatus } from "../types/jarvis";

interface AcousticOrbProps {
  status: JarvisStatus;
  size?: "sm" | "md";
}

export function AcousticOrb({ status, size = "md" }: AcousticOrbProps) {
  const isListening = status === "listening";
  const isThinking = status === "thinking";
  const isSpeaking = status === "speaking";

  const dimension = size === "sm" ? 44 : 76;
  const barHeights = [0.42, 0.72, 1, 0.68, 0.45];

  return (
    <div
      className="relative flex items-center justify-center shrink-0"
      style={{ width: dimension, height: dimension }}
      aria-hidden="true"
    >
      <motion.div
        animate={{
          scale: isListening ? [1, 1.16, 1] : isSpeaking ? [1, 1.1, 1] : 1,
          opacity: isListening ? [0.35, 0.7, 0.35] : isSpeaking ? [0.3, 0.55, 0.3] : 0.2,
        }}
        transition={{
          duration: isListening ? 1.4 : 1.1,
          repeat: isListening || isSpeaking ? Infinity : 0,
          ease: "easeInOut",
        }}
        className="absolute inset-0 rounded-full border border-blue-500/40 bg-blue-500/10"
      />

      <div
        className={`relative flex items-center justify-center rounded-full border transition-colors duration-200 ${
          isListening
            ? "bg-blue-600/20 border-blue-400/60"
            : isThinking
              ? "bg-amber-500/15 border-amber-400/50"
              : isSpeaking
                ? "bg-blue-500/20 border-blue-400/50"
                : "bg-slate-200/70 dark:bg-white/[0.04] border-slate-300 dark:border-white/10"
        }`}
        style={{ width: dimension - 10, height: dimension - 10 }}
      >
        <div className="flex items-center gap-[3px]">
          {barHeights.map((base, index) => (
            <motion.span
              key={index}
              animate={
                isListening || isSpeaking
                  ? {
                      scaleY: [base * 0.6, 1.15, base * 0.55, 0.95, base * 0.6],
                    }
                  : isThinking
                    ? {
                        opacity: [0.35, 1, 0.35],
                        scaleY: [0.5, 0.85, 0.5],
                      }
                    : { scaleY: base * 0.55, opacity: 0.75 }
              }
              transition={{
                duration: isThinking ? 0.9 : 0.65,
                delay: index * 0.08,
                repeat:
                  isListening || isSpeaking || isThinking ? Infinity : 0,
                ease: "easeInOut",
              }}
              className={`w-[3px] rounded-full origin-center ${
                isThinking
                  ? "bg-amber-500 dark:bg-amber-400"
                  : isListening || isSpeaking
                    ? "bg-blue-600 dark:bg-blue-400"
                    : "bg-slate-600 dark:bg-slate-300"
              }`}
              style={{ height: size === "sm" ? 16 : 26 }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
