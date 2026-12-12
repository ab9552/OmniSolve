import React, { useState } from "react";
import {
  X,
  Trash2,
  Bookmark,
  Clock,
  Search,
  Layers,
} from "lucide-react";
import { HistoryItem } from "../types";

interface HistorySidebarProps {
  isOpen: boolean;
  onClose: () => void;
  history: HistoryItem[];
  onSelectHistoryItem: (item: HistoryItem) => void;
  onToggleBookmark: (id: string) => void;
  onClearHistory: () => void;
}

export const HistorySidebar: React.FC<HistorySidebarProps> = ({
  isOpen,
  onClose,
  history,
  onSelectHistoryItem,
  onToggleBookmark,
  onClearHistory,
}) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [filterBookmark, setFilterBookmark] = useState(false);

  if (!isOpen) return null;

  const filtered = history.filter((item) => {
    const matchesSearch =
      item.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.solution.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesBookmark = filterBookmark ? item.bookmarked : true;
    return matchesSearch && matchesBookmark;
  });

  return (
    <div className="fixed inset-y-0 right-0 z-50 w-full sm:w-96 bg-slate-950 border-l border-slate-800 shadow-2xl flex flex-col transition-all">
      {/* Drawer Header */}
      <div className="p-4 border-b border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Clock className="w-5 h-5 text-indigo-400" />
          <h2 className="text-sm font-bold text-white">Capture History</h2>
          <span className="text-xs text-slate-500 font-mono">({history.length})</span>
        </div>
        <button
          onClick={onClose}
          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Search & Filter Controls */}
      <div className="p-3 border-b border-slate-800/80 space-y-2">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search solved questions or concepts..."
            className="w-full bg-slate-900 border border-slate-800 rounded-lg pl-9 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
          />
        </div>

        <div className="flex items-center justify-between text-xs pt-1">
          <button
            onClick={() => setFilterBookmark(!filterBookmark)}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-medium transition-all ${
              filterBookmark
                ? "bg-amber-500/20 border-amber-500/40 text-amber-300"
                : "bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200"
            }`}
          >
            <Bookmark className="w-3 h-3 text-amber-400" />
            <span>Bookmarked Only</span>
          </button>

          {history.length > 0 && (
            <button
              onClick={onClearHistory}
              className="text-red-400 hover:text-red-300 text-[11px] flex items-center gap-1"
            >
              <Trash2 className="w-3 h-3" />
              <span>Clear All</span>
            </button>
          )}
        </div>
      </div>

      {/* History Items List */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {filtered.length === 0 ? (
          <div className="text-center py-12 space-y-2 text-slate-500">
            <Layers className="w-8 h-8 mx-auto opacity-40" />
            <p className="text-xs">No captured problems found</p>
          </div>
        ) : (
          filtered.map((item) => (
            <div
              key={item.id}
              className="bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-lg p-3 space-y-2 transition-all group"
            >
              <div className="flex items-center justify-between text-[10px] font-bold">
                <span className="uppercase text-indigo-400 px-2 py-0.5 rounded bg-indigo-950 border border-indigo-800/60">
                  {item.mode}
                </span>
                <div className="flex items-center gap-2 text-slate-400 font-mono">
                  <span>{new Date(item.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                  <button
                    onClick={() => onToggleBookmark(item.id)}
                    className="p-1 hover:text-amber-400"
                  >
                    <Bookmark
                      className={`w-3.5 h-3.5 ${
                        item.bookmarked ? "fill-amber-400 text-amber-400" : "text-slate-500"
                      }`}
                    />
                  </button>
                </div>
              </div>

              <div
                onClick={() => {
                  onSelectHistoryItem(item);
                  onClose();
                }}
                className="cursor-pointer space-y-1"
              >
                <div className="text-xs font-bold text-white line-clamp-1 group-hover:text-indigo-300">
                  {item.title}
                </div>
                <div className="text-[11px] text-slate-400 line-clamp-2 leading-relaxed">
                  {item.solution.replace(/[*_#`\-]/g, " ")}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
