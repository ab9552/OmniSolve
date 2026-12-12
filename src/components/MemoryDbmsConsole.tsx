import React, { useState, useEffect, useCallback } from "react";
import {
  Database,
  Brain,
  GitBranch,
  Search,
  Trash2,
  Plus,
  Download,
  RefreshCw,
} from "lucide-react";
import { DbmsOverview } from "../types";

interface MemoryDbmsConsoleProps {
  refreshSignal: number;
  onLoadSolve?: (item: {
    title: string;
    answer: string;
    explanation: string;
    mode: any;
    binaryTree?: any;
    decisionTree?: any;
  }) => void;
}

export const MemoryDbmsConsole: React.FC<MemoryDbmsConsoleProps> = ({
  refreshSignal,
  onLoadSolve,
}) => {
  const [overview, setOverview] = useState<DbmsOverview | null>(null);
  const [activeTable, setActiveTable] = useState<"solves" | "memory" | "trees">(
    "solves"
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);

  // Add Memory Form
  const [memTopic, setMemTopic] = useState("");
  const [memContent, setMemContent] = useState("");
  const [isSavingMem, setIsSavingMem] = useState(false);

  const fetchOverview = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/dbms/overview");
      const data = await res.json();
      setOverview(data);
    } catch (err) {
      console.error("Failed to load DBMS overview:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview, refreshSignal]);

  const handleAddMemory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!memContent.trim() || isSavingMem) return;
    setIsSavingMem(true);
    try {
      const res = await fetch("/api/dbms/memory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: memTopic.trim() || "Custom Rule",
          content: memContent.trim(),
        }),
      });
      if (res.ok) {
        setMemTopic("");
        setMemContent("");
        await fetchOverview();
      }
    } finally {
      setIsSavingMem(false);
    }
  };

  const handleDeleteRow = async (
    table: "solves" | "memory" | "trees",
    id: string
  ) => {
    await fetch(`/api/dbms/record/${table}/${id}`, { method: "DELETE" });
    fetchOverview();
  };

  const handleClearTable = async (table: "solves" | "memory" | "trees") => {
    await fetch("/api/dbms/clear", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ table }),
    });
    fetchOverview();
  };

  const handleExportJson = () => {
    if (!overview) return;
    const blob = new Blob([JSON.stringify(overview, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `omnisight-dbms-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const q = searchQuery.trim().toLowerCase();
  const filteredSolves = (overview?.solves || []).filter(
    (s) =>
      !q ||
      s.title.toLowerCase().includes(q) ||
      s.answer.toLowerCase().includes(q) ||
      s.mode.toLowerCase().includes(q)
  );
  const filteredMemory = (overview?.memory || []).filter(
    (m) =>
      !q ||
      m.topic.toLowerCase().includes(q) ||
      m.content.toLowerCase().includes(q) ||
      m.key.toLowerCase().includes(q)
  );
  const filteredTrees = (overview?.trees || []).filter(
    (t) =>
      !q ||
      t.name.toLowerCase().includes(q) ||
      t.kind.toLowerCase().includes(q)
  );

  return (
    <div className="space-y-6">
      {/* DBMS Metrics Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
        {[
          {
            label: "Solved Records",
            value: overview?.stats.totalSolves ?? 0,
          },
          {
            label: "Memory Entries",
            value: overview?.stats.totalMemoryEntries ?? 0,
          },
          {
            label: "Saved Trees",
            value: overview?.stats.totalTrees ?? 0,
          },
          {
            label: "L1 Cache Hits",
            value: overview?.stats.cacheHits ?? 0,
          },
          {
            label: "BST Index Depth",
            value: `${overview?.stats.bstIndexHeight ?? 0} (${
              overview?.stats.bstIndexNodes ?? 0
            } nodes)`,
          },
          {
            label: "Avg Solve Time",
            value: `${
              overview?.stats.avgLatencyMs
                ? (overview.stats.avgLatencyMs / 1000).toFixed(2) + "s"
                : "0.00s"
            }`,
          },
        ].map((stat) => (
          <div
            key={stat.label}
            className="bg-slate-900 border border-slate-800 rounded-xl p-3.5"
          >
            <div className="text-[11px] text-slate-400">{stat.label}</div>
            <div className="text-base font-semibold text-white font-mono tabular-nums mt-1">
              {stat.value}
            </div>
          </div>
        ))}
      </div>

      {/* Add to Memory Rule Form */}
      <form
        onSubmit={handleAddMemory}
        className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-3"
      >
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-200 shrink-0">
          <Brain className="w-4 h-4 text-indigo-400" />
          <span>Store Memory</span>
        </div>
        <input
          type="text"
          value={memTopic}
          onChange={(e) => setMemTopic(e.target.value)}
          placeholder="Topic (e.g. Decision Rule, BST, Formula)"
          className="sm:w-56 bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
        />
        <input
          type="text"
          value={memContent}
          onChange={(e) => setMemContent(e.target.value)}
          placeholder="Fact, rule, or preferred answer format to remember across solves..."
          className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
        />
        <button
          type="submit"
          disabled={!memContent.trim() || isSavingMem}
          className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-40 whitespace-nowrap shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          Save Memory
        </button>
      </form>

      {/* DBMS Table Switcher & Query Bar */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-950 border border-slate-800 rounded-lg">
            <button
              onClick={() => setActiveTable("solves")}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                activeTable === "solves"
                  ? "bg-indigo-600 text-white"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Database className="w-3.5 h-3.5" />
              Solves Table ({filteredSolves.length})
            </button>
            <button
              onClick={() => setActiveTable("memory")}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                activeTable === "memory"
                  ? "bg-indigo-600 text-white"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Brain className="w-3.5 h-3.5" />
              Memory Table ({filteredMemory.length})
            </button>
            <button
              onClick={() => setActiveTable("trees")}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                activeTable === "trees"
                  ? "bg-indigo-600 text-white"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <GitBranch className="w-3.5 h-3.5" />
              Trees Table ({filteredTrees.length})
            </button>
          </div>

          <div className="flex items-center gap-2 flex-1 sm:flex-initial justify-end">
            <div className="relative flex-1 sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Query DBMS records..."
                className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
              />
            </div>

            <button
              onClick={fetchOverview}
              className="p-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-400 hover:text-white"
              title="Refresh DBMS"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`}
              />
            </button>

            <button
              onClick={handleExportJson}
              className="p-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-400 hover:text-white"
              title="Export DBMS JSON"
            >
              <Download className="w-3.5 h-3.5" />
            </button>

            <button
              onClick={() => handleClearTable(activeTable)}
              className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-red-400 hover:text-red-300 whitespace-nowrap shrink-0"
            >
              Clear Table
            </button>
          </div>
        </div>

        {/* Table Content */}
        <div className="overflow-x-auto">
          {activeTable === "solves" && (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 bg-slate-950/60">
                  <th className="py-2.5 px-4 font-medium">Problem</th>
                  <th className="py-2.5 px-4 font-medium">Mode</th>
                  <th className="py-2.5 px-4 font-medium">Direct Answer</th>
                  <th className="py-2.5 px-4 font-medium text-right">Speed</th>
                  <th className="py-2.5 px-4 font-medium text-right">Hits</th>
                  <th className="py-2.5 px-4 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {filteredSolves.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-10 text-center text-slate-500"
                    >
                      No solve records stored yet. Run a solve to index it in
                      BST memory and DBMS.
                    </td>
                  </tr>
                ) : (
                  filteredSolves.map((row) => (
                    <tr
                      key={row.id}
                      className="hover:bg-slate-800/30 transition-colors"
                    >
                      <td className="py-2.5 px-4 font-medium text-slate-100 max-w-[200px] truncate">
                        {onLoadSolve ? (
                          <button
                            onClick={() =>
                              onLoadSolve({
                                title: row.title,
                                answer: row.answer,
                                explanation: row.explanation,
                                mode: row.mode,
                                binaryTree: row.binaryTree,
                                decisionTree: row.decisionTree,
                              })
                            }
                            className="hover:text-indigo-300 text-left truncate block w-full"
                          >
                            {row.title}
                          </button>
                        ) : (
                          row.title
                        )}
                      </td>
                      <td className="py-2.5 px-4 text-slate-400 font-mono">
                        {row.mode}
                      </td>
                      <td className="py-2.5 px-4 text-emerald-300 font-mono max-w-[320px] truncate">
                        {row.answer}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-300">
                        {row.latencyMs}ms
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-300">
                        {row.hitCount}
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <button
                          onClick={() => handleDeleteRow("solves", row.id)}
                          className="p-1 text-slate-500 hover:text-red-400"
                          title="Delete row"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}

          {activeTable === "memory" && (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 bg-slate-950/60">
                  <th className="py-2.5 px-4 font-medium">Topic</th>
                  <th className="py-2.5 px-4 font-medium">Key</th>
                  <th className="py-2.5 px-4 font-medium">Stored Memory</th>
                  <th className="py-2.5 px-4 font-medium text-right">
                    Recalls
                  </th>
                  <th className="py-2.5 px-4 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {filteredMemory.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="py-10 text-center text-slate-500"
                    >
                      Memory table is empty. Add a custom memory rule above.
                    </td>
                  </tr>
                ) : (
                  filteredMemory.map((row) => (
                    <tr
                      key={row.id}
                      className="hover:bg-slate-800/30 transition-colors"
                    >
                      <td className="py-2.5 px-4 font-medium text-indigo-300 whitespace-nowrap">
                        {row.topic}
                      </td>
                      <td className="py-2.5 px-4 font-mono text-slate-400 max-w-[160px] truncate">
                        {row.key}
                      </td>
                      <td className="py-2.5 px-4 text-slate-200 max-w-[420px]">
                        {row.content}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-300">
                        {row.accessCount}
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <button
                          onClick={() => handleDeleteRow("memory", row.id)}
                          className="p-1 text-slate-500 hover:text-red-400"
                          title="Delete memory"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}

          {activeTable === "trees" && (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 bg-slate-950/60">
                  <th className="py-2.5 px-4 font-medium">Tree Name</th>
                  <th className="py-2.5 px-4 font-medium">Kind</th>
                  <th className="py-2.5 px-4 font-medium">Summary</th>
                  <th className="py-2.5 px-4 font-medium text-right">Saved</th>
                  <th className="py-2.5 px-4 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {filteredTrees.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="py-10 text-center text-slate-500"
                    >
                      No saved Binary Trees or Decision Trees yet.
                    </td>
                  </tr>
                ) : (
                  filteredTrees.map((row) => (
                    <tr
                      key={row.id}
                      className="hover:bg-slate-800/30 transition-colors"
                    >
                      <td className="py-2.5 px-4 font-medium text-slate-100">
                        {row.name}
                      </td>
                      <td className="py-2.5 px-4 font-mono text-indigo-300">
                        {row.kind === "binary" ? "Binary Tree" : "Decision Tree"}
                      </td>
                      <td className="py-2.5 px-4 text-slate-300 max-w-[360px] truncate">
                        {row.kind === "binary"
                          ? (row.treeData as any).summary ||
                            `Height ${(row.treeData as any).height ?? "-"}`
                          : `${(row.treeData as any).recommendedOption} (${
                              (row.treeData as any).expectedValueOrScore || ""
                            })`}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-400">
                        {new Date(row.createdAt).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <button
                          onClick={() => handleDeleteRow("trees", row.id)}
                          className="p-1 text-slate-500 hover:text-red-400"
                          title="Delete tree"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};
