import React from "react";
import { Zap } from "lucide-react";
import { WorkspaceTab } from "../types";

interface HeaderProps {
  activeTab: WorkspaceTab;
  onTabChange: (tab: WorkspaceTab) => void;
  onToggleHistory: () => void;
  onOpenSettings: () => void;
  onTriggerSolve: () => void;
  isSolving: boolean;
  historyCount: number;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onTabChange,
  onToggleHistory,
  onOpenSettings,
  onTriggerSolve,
  isSolving,
  historyCount,
}) => {
  return (
    <header className="h-16 border-b border-slate-800 bg-slate-950/95 backdrop-blur-md px-4 lg:px-8 shrink-0 sticky top-0 z-30">
      <div className="max-w-7xl mx-auto h-full flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          onClick={() => onTabChange("solver")}
          className="text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 hover:text-indigo-300 transition-colors"
        >
          ScreenSolve
        </button>

        {/* Zone 2: Clean single-line navigation links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
          <button
            onClick={() => onTabChange("solver")}
            className={`whitespace-nowrap shrink-0 transition-colors py-1 border-b-2 ${
              activeTab === "solver"
                ? "text-white border-indigo-500"
                : "text-slate-400 border-transparent hover:text-slate-200"
            }`}
          >
            Solver
          </button>
          <button
            onClick={() => onTabChange("trees")}
            className={`whitespace-nowrap shrink-0 transition-colors py-1 border-b-2 ${
              activeTab === "trees"
                ? "text-white border-indigo-500"
                : "text-slate-400 border-transparent hover:text-slate-200"
            }`}
          >
            Trees & Decisions
          </button>
          <button
            onClick={() => onTabChange("dbms")}
            className={`whitespace-nowrap shrink-0 transition-colors py-1 border-b-2 ${
              activeTab === "dbms"
                ? "text-white border-indigo-500"
                : "text-slate-400 border-transparent hover:text-slate-200"
            }`}
          >
            Memory & DBMS
          </button>
          <button
            onClick={onToggleHistory}
            className="whitespace-nowrap shrink-0 text-slate-400 hover:text-slate-200 transition-colors py-1 border-b-2 border-transparent"
          >
            History{historyCount > 0 ? ` (${historyCount})` : ""}
          </button>
          <button
            onClick={onOpenSettings}
            className="whitespace-nowrap shrink-0 text-slate-400 hover:text-slate-200 transition-colors py-1 border-b-2 border-transparent"
          >
            Preferences
          </button>
        </nav>

        {/* Zone 3: 1 Primary Action */}
        <div className="flex items-center shrink-0">
          <button
            onClick={onTriggerSolve}
            disabled={isSolving}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <Zap className="w-3.5 h-3.5" />
            <span>{isSolving ? "Solving..." : "Snap & Solve"}</span>
          </button>
        </div>
      </div>
    </header>
  );
};
