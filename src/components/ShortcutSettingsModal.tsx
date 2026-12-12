import React, { useEffect, useState } from "react";
import {
  X,
  Settings,
  Volume2,
  Copy,
  Check,
  Zap,
  EyeOff,
  Shield,
  Monitor,
} from "lucide-react";
import { ShortcutSettings } from "../types";

interface ShortcutSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: ShortcutSettings;
  onSaveSettings: (newSettings: ShortcutSettings) => void;
}

export const ShortcutSettingsModal: React.FC<ShortcutSettingsModalProps> = ({
  isOpen,
  onClose,
  settings,
  onSaveSettings,
}) => {
  const [isElectron, setIsElectron] = useState(false);
  const [contentProtection, setContentProtection] = useState(true);
  const [alwaysOnTop, setAlwaysOnTop] = useState(true);

  useEffect(() => {
    if (!isOpen) return;
    if (window.electronAPI?.isElectron) {
      setIsElectron(true);
      window.electronAPI
        .getState()
        .then((st) => {
          setContentProtection(st.contentProtection);
          setAlwaysOnTop(st.alwaysOnTop);
        })
        .catch(() => {});
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleToggleProtection = async (enabled: boolean) => {
    setContentProtection(enabled);
    if (window.electronAPI) {
      await window.electronAPI.setContentProtection(enabled);
    }
  };

  const handleToggleAlwaysOnTop = async (enabled: boolean) => {
    setAlwaysOnTop(enabled);
    if (window.electronAPI) {
      await window.electronAPI.setAlwaysOnTop(enabled);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 space-y-5 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2 text-white">
            <Settings className="w-5 h-5 text-indigo-400" />
            <h2 className="text-base font-bold">Preferences & Stealth Setup</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-4 text-xs">
          {/* Solve Hotkey */}
          <div className="space-y-2">
            <label className="font-semibold text-slate-300 block">
              Snap & Solve Hotkey
            </label>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={settings.modifier}
                onChange={(e) =>
                  onSaveSettings({
                    ...settings,
                    modifier: e.target.value as any,
                  })
                }
                className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
              >
                <option value="alt">Alt + (Option +)</option>
                <option value="cmd_shift">⌘ + Shift +</option>
                <option value="ctrl">Ctrl +</option>
                <option value="none">No modifier key</option>
              </select>

              <select
                value={settings.primaryKey}
                onChange={(e) =>
                  onSaveSettings({
                    ...settings,
                    primaryKey: e.target.value,
                  })
                }
                className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-indigo-500 font-mono"
              >
                {["s", "x", "q", "z", "space", "e", "c", "v", "a"].map((k) => (
                  <option key={k} value={k}>
                    Key [{k.toUpperCase()}]
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Quick-Hide Hotkey */}
          <div className="space-y-2 pt-2 border-t border-slate-800">
            <label className="font-semibold text-slate-300 flex items-center gap-1.5">
              <EyeOff className="w-3.5 h-3.5 text-amber-400" />
              <span>Quick-Hide / Stealth Hotkey</span>
            </label>
            <div className="grid grid-cols-3 gap-2">
              <select
                value={settings.hideModifier}
                onChange={(e) =>
                  onSaveSettings({
                    ...settings,
                    hideModifier: e.target.value as any,
                  })
                }
                className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
              >
                <option value="alt">Alt +</option>
                <option value="cmd_shift">⌘ + Shift +</option>
                <option value="ctrl">Ctrl +</option>
                <option value="none">Single Key</option>
              </select>

              <select
                value={settings.hideKey}
                onChange={(e) =>
                  onSaveSettings({
                    ...settings,
                    hideKey: e.target.value,
                  })
                }
                className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-indigo-500 font-mono"
              >
                {["h", "b", "k", "m", "escape", "x"].map((k) => (
                  <option key={k} value={k}>
                    Key [{k.toUpperCase()}]
                  </option>
                ))}
              </select>

              <select
                value={settings.stealthCoverMode}
                onChange={(e) =>
                  onSaveSettings({
                    ...settings,
                    stealthCoverMode: e.target.value as "notes" | "blank",
                  })
                }
                className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
              >
                <option value="notes">Cover: Meeting Notes</option>
                <option value="blank">Cover: Blank Screen</option>
              </select>
            </div>
            <p className="text-[11px] text-slate-400">
              In the browser, this swaps the view to a cover page. In the
              Electron desktop app, it hides the entire OS window instantly.
            </p>
          </div>

          {/* Electron Desktop Protection */}
          <div className="space-y-2.5 pt-2 border-t border-slate-800">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-200 flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-emerald-400" />
                Desktop Screen-Share Protection
              </span>
              <span className="text-[11px] font-mono text-slate-400">
                {isElectron ? "Electron Active" : "Browser Mode"}
              </span>
            </div>

            {isElectron ? (
              <div className="space-y-2">
                <label className="flex items-center justify-between cursor-pointer p-2.5 rounded-lg bg-slate-950/60 border border-slate-800">
                  <div>
                    <span className="font-semibold text-white block">
                      Hide from Screen Sharing & Recording
                    </span>
                    <span className="text-[11px] text-slate-400">
                      Excludes window from Zoom, Meet, Teams, and Entire Screen
                      capture
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={contentProtection}
                    onChange={(e) => handleToggleProtection(e.target.checked)}
                    className="w-4 h-4 rounded accent-emerald-500"
                  />
                </label>

                <label className="flex items-center justify-between cursor-pointer p-2.5 rounded-lg bg-slate-950/60 border border-slate-800">
                  <div>
                    <span className="font-semibold text-white block">
                      Keep Window Always on Top
                    </span>
                    <span className="text-[11px] text-slate-400">
                      Float above other applications while hidden from screen
                      shares
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={alwaysOnTop}
                    onChange={(e) => handleToggleAlwaysOnTop(e.target.checked)}
                    className="w-4 h-4 rounded accent-indigo-500"
                  />
                </label>
              </div>
            ) : (
              <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 space-y-2 text-[11px] text-slate-300">
                <div className="flex items-center gap-1.5 font-medium text-slate-200">
                  <Monitor className="w-3.5 h-3.5 text-indigo-400" />
                  <span>
                    Run in Electron Desktop to hide from Entire Screen shares:
                  </span>
                </div>
                <pre className="bg-slate-900 border border-slate-800 rounded p-2 font-mono text-[11px] text-emerald-300 overflow-x-auto">
                  npm i -D electron electron-builder && npm run dist:win
                </pre>
                <p className="text-slate-400">
                  Use <span className="font-mono">dist:win</span> (.exe),{" "}
                  <span className="font-mono">dist:mac</span> (.dmg), or{" "}
                  <span className="font-mono">dist:linux</span> (.AppImage).
                  Includes <span className="font-mono">setContentProtection(true)</span>{" "}
                  and global <span className="font-mono">Alt+H</span> hide.
                </p>
              </div>
            )}
          </div>

          {/* Behavior Toggles */}
          <div className="space-y-2.5 pt-2 border-t border-slate-800">
            <label className="flex items-center justify-between cursor-pointer p-2.5 rounded-lg bg-slate-950/60 border border-slate-800 hover:border-slate-700">
              <div className="flex items-center gap-2.5">
                <Zap className="w-4 h-4 text-emerald-400" />
                <div>
                  <span className="font-semibold text-white block">
                    Only Answer Mode (Fastest)
                  </span>
                  <span className="text-[11px] text-slate-400">
                    Return only the final direct answer without explanations
                  </span>
                </div>
              </div>
              <input
                type="checkbox"
                checked={settings.onlyAnswer}
                onChange={(e) =>
                  onSaveSettings({
                    ...settings,
                    onlyAnswer: e.target.checked,
                  })
                }
                className="w-4 h-4 rounded accent-emerald-500"
              />
            </label>

            <label className="flex items-center justify-between cursor-pointer p-2.5 rounded-lg bg-slate-950/60 border border-slate-800 hover:border-slate-700">
              <div className="flex items-center gap-2.5">
                <Volume2 className="w-4 h-4 text-indigo-400" />
                <div>
                  <span className="font-semibold text-white block">
                    Auto-Read Answer Aloud
                  </span>
                  <span className="text-[11px] text-slate-400">
                    Speak direct answer via browser voice on completion
                  </span>
                </div>
              </div>
              <input
                type="checkbox"
                checked={settings.autoSpeak}
                onChange={(e) =>
                  onSaveSettings({
                    ...settings,
                    autoSpeak: e.target.checked,
                  })
                }
                className="w-4 h-4 rounded accent-indigo-500"
              />
            </label>

            <label className="flex items-center justify-between cursor-pointer p-2.5 rounded-lg bg-slate-950/60 border border-slate-800 hover:border-slate-700">
              <div className="flex items-center gap-2.5">
                <Copy className="w-4 h-4 text-indigo-400" />
                <div>
                  <span className="font-semibold text-white block">
                    Auto-Copy Answer
                  </span>
                  <span className="text-[11px] text-slate-400">
                    Copy final answer to clipboard automatically
                  </span>
                </div>
              </div>
              <input
                type="checkbox"
                checked={settings.copyAnswerOnSolve}
                onChange={(e) =>
                  onSaveSettings({
                    ...settings,
                    copyAnswerOnSolve: e.target.checked,
                  })
                }
                className="w-4 h-4 rounded accent-indigo-500"
              />
            </label>
          </div>
        </div>

        <button
          onClick={onClose}
          className="w-full py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs transition-colors flex items-center justify-center gap-1.5"
        >
          <Check className="w-4 h-4" />
          <span>Save Preferences</span>
        </button>
      </div>
    </div>
  );
};
