import React from "react";
import { Command, Monitor, Eye, EyeOff, Send } from "lucide-react";
import { ShortcutSettings, SolverMode } from "../types";

interface ShortcutBarProps {
  settings: ShortcutSettings;
  mode: SolverMode;
  onModeChange: (m: SolverMode) => void;
  onlyAnswer: boolean;
  onToggleOnlyAnswer: (val: boolean) => void;
  quickPrompt: string;
  onQuickPromptChange: (val: string) => void;
  onTriggerCapture: () => void;
  onSelectScreenStream: () => void;
  isStreamActive: boolean;
  isSolving: boolean;
  isFloatingHudActive: boolean;
  onToggleFloatingHud: () => void;
  onTriggerQuickHide: () => void;
}

const MODES: { id: SolverMode; label: string }[] = [
  { id: "auto", label: "Auto" },
  { id: "binary-tree", label: "Binary Tree" },
  { id: "decision", label: "Decision" },
  { id: "exam", label: "Exam / MCQ" },
  { id: "math", label: "Math" },
  { id: "coding", label: "Code" },
];

export const ShortcutBar: React.FC<ShortcutBarProps> = ({
  settings,
  mode,
  onModeChange,
  onlyAnswer,
  onToggleOnlyAnswer,
  quickPrompt,
  onQuickPromptChange,
  onTriggerCapture,
  onSelectScreenStream,
  isStreamActive,
  isSolving,
  isFloatingHudActive,
  onToggleFloatingHud,
  onTriggerQuickHide,
}) => {
  const formatHotkey = (
    mod: ShortcutSettings["modifier"],
    key: string
  ): string => {
    const prefix =
      mod === "alt"
        ? "Alt+"
        : mod === "cmd_shift"
        ? "⌘+Shift+"
        : mod === "ctrl"
        ? "Ctrl+"
        : "";
    return `${prefix}${key.toUpperCase()}`;
  };

  const solveHotkey = formatHotkey(settings.modifier, settings.primaryKey);
  const hideHotkey = formatHotkey(settings.hideModifier, settings.hideKey);

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
      {/* Row 1: Modes, Only-Answer Toggle, Screen, HUD & Quick-Hide */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Solver Mode Segmented Bar */}
        <div className="flex items-center gap-1 p-1 bg-slate-950 border border-slate-800 rounded-lg overflow-x-auto max-w-full">
          {MODES.map((m) => (
            <button
              key={m.id}
              onClick={() => onModeChange(m.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                mode === m.id
                  ? "bg-indigo-600 text-white font-semibold"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        {/* Right Controls: Only Answer Toggle + Stream + HUD + Quick Hide */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1 p-1 bg-slate-950 border border-slate-800 rounded-lg">
            <button
              onClick={() => onToggleOnlyAnswer(true)}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                onlyAnswer
                  ? "bg-emerald-600 text-white font-semibold"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Only Answer
            </button>
            <button
              onClick={() => onToggleOnlyAnswer(false)}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                !onlyAnswer
                  ? "bg-slate-800 text-white font-semibold"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Detailed
            </button>
          </div>

          <button
            onClick={onSelectScreenStream}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
              isStreamActive
                ? "bg-emerald-950/60 border-emerald-500/50 text-emerald-300"
                : "bg-slate-950 border-slate-800 text-slate-300 hover:text-white"
            }`}
          >
            <Monitor className="w-3.5 h-3.5 text-emerald-400" />
            <span>{isStreamActive ? "Screen Live" : "Share Screen"}</span>
          </button>

          <button
            onClick={onToggleFloatingHud}
            className={`hidden sm:flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
              isFloatingHudActive
                ? "bg-indigo-950/60 border-indigo-500/50 text-indigo-300"
                : "bg-slate-950 border-slate-800 text-slate-400 hover:text-white"
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>HUD</span>
          </button>

          <button
            onClick={onTriggerQuickHide}
            title={`Quick Hide (${hideHotkey})`}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border bg-slate-950 border-slate-800 text-slate-300 hover:text-white hover:border-slate-700 transition-colors whitespace-nowrap shrink-0"
          >
            <EyeOff className="w-3.5 h-3.5 text-amber-400" />
            <span>Hide ({hideHotkey})</span>
          </button>
        </div>
      </div>

      {/* Row 2: Optional Quick Problem / Question Input + Hotkey Indicator */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onTriggerCapture();
        }}
        className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-2 border-t border-slate-800/80"
      >
        <div className="flex items-center gap-2 px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-slate-300 shrink-0">
          <Command className="w-3.5 h-3.5 text-indigo-400" />
          <span>{solveHotkey}</span>
        </div>

        <input
          type="text"
          value={quickPrompt}
          onChange={(e) => onQuickPromptChange(e.target.value)}
          placeholder="Optional question or paste problem text directly (e.g., BST [50,30,70] LCA of 20 and 40)..."
          className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-3.5 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
        />

        <button
          type="submit"
          disabled={isSolving}
          className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
        >
          <Send className="w-3.5 h-3.5" />
          <span>{isSolving ? "Solving..." : "Solve Fast"}</span>
        </button>
      </form>
    </div>
  );
};
