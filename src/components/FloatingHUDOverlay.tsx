import React, { useState } from "react";
import { Eye, Zap, X, Minimize2, Copy, Check } from "lucide-react";
import { ShortcutSettings } from "../types";

interface FloatingHUDOverlayProps {
  settings: ShortcutSettings;
  onTriggerSnap: () => void;
  answer: string | null;
  latencyMs: number | null;
  isSolving: boolean;
  onClose: () => void;
}

export const FloatingHUDOverlay: React.FC<FloatingHUDOverlayProps> = ({
  settings,
  onTriggerSnap,
  answer,
  latencyMs,
  isSolving,
  onClose,
}) => {
  const [isMinimized, setIsMinimized] = useState(false);
  const [isCopied, setIsCopied] = useState(false);

  const hotkeyText =
    settings.modifier === "alt"
      ? "Alt+" + settings.primaryKey.toUpperCase()
      : settings.modifier === "cmd_shift"
      ? "⌘+Shift+" + settings.primaryKey.toUpperCase()
      : settings.primaryKey.toUpperCase();

  const handleCopy = () => {
    if (!answer) return;
    navigator.clipboard.writeText(answer);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 1800);
  };

  if (isMinimized) {
    return (
      <div className="fixed bottom-5 right-5 z-50">
        <button
          onClick={() => setIsMinimized(false)}
          className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-indigo-600 text-white font-semibold text-xs shadow-xl border border-indigo-400/40 hover:bg-indigo-500 transition-colors"
        >
          <Eye className="w-4 h-4" />
          <span>HUD</span>
        </button>
      </div>
    );
  }

  return (
    <div className="fixed bottom-5 right-5 z-50 w-80 bg-slate-900 border border-slate-800 rounded-xl shadow-2xl p-4 space-y-3">
      <div className="flex items-center justify-between border-b border-slate-800 pb-2">
        <div>
          <span className="text-xs font-semibold text-white">Quick HUD</span>
          <span className="block text-[11px] text-slate-400 font-mono">
            {hotkeyText}
          </span>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={() => setIsMinimized(true)}
            className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800"
            title="Minimize HUD"
          >
            <Minimize2 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={onClose}
            className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800"
            title="Close HUD"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <button
        onClick={onTriggerSnap}
        disabled={isSolving}
        className="w-full py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
      >
        <Zap className="w-3.5 h-3.5" />
        <span>{isSolving ? "Solving..." : "Snap & Answer"}</span>
      </button>

      {answer ? (
        <div className="bg-slate-950 border border-slate-800 rounded-lg p-3 text-xs space-y-1.5">
          <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono">
            <span className="text-emerald-400">
              {latencyMs !== null
                ? latencyMs < 1000
                  ? `${latencyMs}ms`
                  : `${(latencyMs / 1000).toFixed(2)}s`
                : "Ready"}
            </span>
            <button
              onClick={handleCopy}
              className="hover:text-white flex items-center gap-1"
            >
              {isCopied ? (
                <Check className="w-3 h-3 text-emerald-400" />
              ) : (
                <Copy className="w-3 h-3 text-indigo-400" />
              )}
              {isCopied ? "Copied" : "Copy"}
            </button>
          </div>
          <div className="text-slate-100 font-medium line-clamp-4 leading-relaxed">
            {answer}
          </div>
        </div>
      ) : (
        <p className="text-[11px] text-slate-400 text-center">
          Press {hotkeyText} anywhere to solve fast.
        </p>
      )}
    </div>
  );
};
