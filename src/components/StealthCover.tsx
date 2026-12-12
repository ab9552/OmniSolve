import React, { useState } from "react";

interface StealthCoverProps {
  mode: "notes" | "blank";
  hotkeyLabel: string;
  onRestore: () => void;
}

export const StealthCover: React.FC<StealthCoverProps> = ({
  mode,
  hotkeyLabel,
  onRestore,
}) => {
  const [notesText, setNotesText] = useState(
    "Agenda\n- Review weekly priorities\n- Sync on delivery timeline\n- Follow up on action items\n"
  );

  if (mode === "blank") {
    return (
      <div
        onDoubleClick={onRestore}
        className="fixed inset-0 z-[100] bg-slate-950 flex items-end justify-end p-4 select-none"
      >
        <button
          onClick={onRestore}
          className="text-[11px] text-slate-800 hover:text-slate-500 transition-colors font-mono"
        >
          {hotkeyLabel}
        </button>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[100] bg-white text-slate-900 flex flex-col">
      <header className="h-12 border-b border-slate-200 px-6 flex items-center justify-between text-xs text-slate-500">
        <span className="font-semibold text-slate-800">Meeting Notes</span>
        <button
          onClick={onRestore}
          title={`Restore (${hotkeyLabel})`}
          className="text-[11px] text-slate-400 hover:text-slate-700 transition-colors font-mono"
        >
          Saved · {hotkeyLabel}
        </button>
      </header>
      <main className="flex-1 max-w-3xl w-full mx-auto p-8">
        <textarea
          value={notesText}
          onChange={(e) => setNotesText(e.target.value)}
          className="w-full h-full min-h-[420px] resize-none bg-transparent text-sm leading-relaxed text-slate-800 focus:outline-none"
          aria-label="Scratchpad notes"
        />
      </main>
    </div>
  );
};
