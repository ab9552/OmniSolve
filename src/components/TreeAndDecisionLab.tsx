import React, { useState, useMemo } from "react";
import { GitBranch, Scale, Plus, Search, Database, Check } from "lucide-react";
import {
  buildBSTFromValues,
  highlightBSTSearchPath,
  findBSTLCA,
  evaluateDecisionTree,
} from "../utils/treeEngine";
import { TreeVisualizer } from "./TreeVisualizer";

interface TreeAndDecisionLabProps {
  onTreeSaved: () => void;
}

export const TreeAndDecisionLab: React.FC<TreeAndDecisionLabProps> = ({
  onTreeSaved,
}) => {
  const [activeTool, setActiveTool] = useState<"binary" | "decision">("binary");

  // Binary Tree State
  const [bstInput, setBstInput] = useState("50, 30, 70, 20, 40, 60, 80");
  const [searchTarget, setSearchTarget] = useState("40");
  const [lcaInputs, setLcaInputs] = useState({ a: "20", b: "40" });
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const parsedValues = useMemo(
    () =>
      bstInput
        .split(/[,\s]+/)
        .map((v) => Number(v.trim()))
        .filter((n) => !Number.isNaN(n)),
    [bstInput]
  );

  const baseTree = useMemo(
    () => buildBSTFromValues(parsedValues, "Interactive Binary Search Tree"),
    [parsedValues]
  );

  const searchResult = useMemo(() => {
    const targetNum = Number(searchTarget);
    if (searchTarget.trim() === "" || Number.isNaN(targetNum)) {
      return { tree: baseTree.root, found: false, path: [] };
    }
    return highlightBSTSearchPath(baseTree.root, targetNum);
  }, [baseTree.root, searchTarget]);

  const lcaResult = useMemo(() => {
    const a = Number(lcaInputs.a);
    const b = Number(lcaInputs.b);
    if (Number.isNaN(a) || Number.isNaN(b)) return null;
    return findBSTLCA(baseTree.root, a, b);
  }, [baseTree.root, lcaInputs]);

  // Decision Making State
  const [decisionTitle, setDecisionTitle] = useState(
    "System Architecture Choice"
  );
  const [options, setOptions] = useState([
    {
      name: "Option A: Serverless Cloud",
      outcomes: [
        { label: "High Adoption", probability: 0.7, payoff: 240 },
        { label: "Cold-Start Overrun", probability: 0.3, payoff: -40 },
      ],
    },
    {
      name: "Option B: Dedicated Cluster",
      outcomes: [
        { label: "Steady Load", probability: 0.6, payoff: 180 },
        { label: "Baseline Fallback", probability: 0.4, payoff: 20 },
      ],
    },
  ]);

  const evaluatedDecision = useMemo(
    () => evaluateDecisionTree(options, decisionTitle),
    [options, decisionTitle]
  );

  const handleSaveToDbms = async (kind: "binary" | "decision") => {
    const payload =
      kind === "binary"
        ? {
            name: baseTree.title,
            kind: "binary",
            treeData: { ...baseTree, root: searchResult.tree },
          }
        : {
            name: evaluatedDecision.title,
            kind: "decision",
            treeData: evaluatedDecision,
          };

    try {
      const res = await fetch("/api/dbms/trees", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        setSavedNotice(
          kind === "binary"
            ? "Binary tree saved to DBMS"
            : "Decision tree saved to DBMS"
        );
        onTreeSaved();
        setTimeout(() => setSavedNotice(null), 2500);
      }
    } catch (err) {
      console.error("Failed to save tree:", err);
    }
  };

  const handleUpdateOutcome = (
    optIdx: number,
    outIdx: number,
    field: "probability" | "payoff" | "label",
    val: string
  ) => {
    setOptions((prev) =>
      prev.map((opt, i) => {
        if (i !== optIdx) return opt;
        return {
          ...opt,
          outcomes: opt.outcomes.map((out, j) => {
            if (j !== outIdx) return out;
            if (field === "label") return { ...out, label: val };
            const num = Number(val);
            return { ...out, [field]: Number.isNaN(num) ? 0 : num };
          }),
        };
      })
    );
  };

  return (
    <div className="space-y-6">
      {/* Sub-navigation & Save Action */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div className="flex items-center gap-1 p-1 bg-slate-900 border border-slate-800 rounded-lg">
          <button
            onClick={() => setActiveTool("binary")}
            className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
              activeTool === "binary"
                ? "bg-indigo-600 text-white"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <GitBranch className="w-3.5 h-3.5" />
            Binary Tree Engine
          </button>
          <button
            onClick={() => setActiveTool("decision")}
            className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
              activeTool === "decision"
                ? "bg-indigo-600 text-white"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <Scale className="w-3.5 h-3.5" />
            Decision Making Engine
          </button>
        </div>

        <div className="flex items-center gap-3">
          {savedNotice && (
            <span className="text-xs text-emerald-400 flex items-center gap-1 font-medium">
              <Check className="w-3.5 h-3.5" />
              {savedNotice}
            </span>
          )}
          <button
            onClick={() => handleSaveToDbms(activeTool)}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-100 transition-colors whitespace-nowrap shrink-0"
          >
            <Database className="w-3.5 h-3.5 text-indigo-400" />
            Save to DBMS
          </button>
        </div>
      </div>

      {activeTool === "binary" ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Controls Column */}
          <div className="lg:col-span-4 bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
            <div>
              <h2 className="text-sm font-semibold text-white">
                Binary Search Tree Builder
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Sub-millisecond local traversals, path search, and LCA solver.
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-300 block">
                Insert Nodes (comma-separated)
              </label>
              <input
                type="text"
                value={bstInput}
                onChange={(e) => setBstInput(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-300 flex items-center gap-1.5">
                <Search className="w-3.5 h-3.5 text-indigo-400" />
                Search & Highlight Path
              </label>
              <input
                type="text"
                value={searchTarget}
                onChange={(e) => setSearchTarget(e.target.value)}
                placeholder="e.g. 40"
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-indigo-500"
              />
              {searchResult.path.length > 0 && (
                <div className="text-[11px] font-mono text-slate-400 pt-1">
                  Path: {searchResult.path.join(" -> ")}{" "}
                  <span
                    className={
                      searchResult.found ? "text-emerald-400" : "text-amber-400"
                    }
                  >
                    ({searchResult.found ? "Found" : "Not Found"})
                  </span>
                </div>
              )}
            </div>

            <div className="space-y-1.5 pt-2 border-t border-slate-800">
              <label className="text-xs font-medium text-slate-300 block">
                Lowest Common Ancestor (LCA)
              </label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={lcaInputs.a}
                  onChange={(e) =>
                    setLcaInputs((p) => ({ ...p, a: e.target.value }))
                  }
                  placeholder="Node A"
                  className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-indigo-500"
                />
                <input
                  type="text"
                  value={lcaInputs.b}
                  onChange={(e) =>
                    setLcaInputs((p) => ({ ...p, b: e.target.value }))
                  }
                  placeholder="Node B"
                  className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div className="text-xs font-mono text-emerald-400 pt-1">
                Only Answer — LCA({lcaInputs.a}, {lcaInputs.b}):{" "}
                <span className="font-bold">
                  {lcaResult !== null ? lcaResult : "N/A"}
                </span>
              </div>
            </div>
          </div>

          {/* Visualizer Column */}
          <div className="lg:col-span-8 bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-200">
                Direct Answer: In-Order [{baseTree.traversal?.inorder.join(", ")}]
                · Height {baseTree.height} · LCA {lcaResult ?? "N/A"}
              </span>
              <span className="text-[11px] font-mono text-emerald-400 tabular-nums">
                &lt; 1ms local
              </span>
            </div>
            <TreeVisualizer
              binaryTree={{ ...baseTree, root: searchResult.tree }}
            />
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Decision Inputs */}
          <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-white">
                  Expected Value Decision Model
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Adjust probabilities and payoffs to compute the optimal decision.
                </p>
              </div>
              <button
                onClick={() =>
                  setOptions((prev) => [
                    ...prev,
                    {
                      name: `Option ${String.fromCharCode(65 + prev.length)}`,
                      outcomes: [
                        { label: "Best Case", probability: 0.5, payoff: 200 },
                        { label: "Base Case", probability: 0.5, payoff: 40 },
                      ],
                    },
                  ])
                }
                className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 flex items-center gap-1 whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Option
              </button>
            </div>

            <input
              type="text"
              value={decisionTitle}
              onChange={(e) => setDecisionTitle(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs font-semibold text-white focus:outline-none focus:border-indigo-500"
            />

            <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
              {options.map((opt, optIdx) => (
                <div
                  key={optIdx}
                  className="bg-slate-950 border border-slate-800 rounded-lg p-3 space-y-2"
                >
                  <input
                    type="text"
                    value={opt.name}
                    onChange={(e) =>
                      setOptions((prev) =>
                        prev.map((o, i) =>
                          i === optIdx ? { ...o, name: e.target.value } : o
                        )
                      )
                    }
                    className="w-full bg-transparent text-xs font-semibold text-indigo-300 focus:outline-none border-b border-slate-800 pb-1"
                  />
                  {opt.outcomes.map((out, outIdx) => (
                    <div
                      key={outIdx}
                      className="grid grid-cols-12 gap-2 items-center text-[11px]"
                    >
                      <input
                        type="text"
                        value={out.label}
                        onChange={(e) =>
                          handleUpdateOutcome(
                            optIdx,
                            outIdx,
                            "label",
                            e.target.value
                          )
                        }
                        className="col-span-6 bg-slate-900 border border-slate-800 rounded px-2 py-1 text-slate-200"
                      />
                      <input
                        type="number"
                        step="0.05"
                        min="0"
                        max="1"
                        value={out.probability}
                        onChange={(e) =>
                          handleUpdateOutcome(
                            optIdx,
                            outIdx,
                            "probability",
                            e.target.value
                          )
                        }
                        title="Probability (0 to 1)"
                        className="col-span-3 bg-slate-900 border border-slate-800 rounded px-2 py-1 font-mono text-slate-200"
                      />
                      <input
                        type="number"
                        value={out.payoff}
                        onChange={(e) =>
                          handleUpdateOutcome(
                            optIdx,
                            outIdx,
                            "payoff",
                            e.target.value
                          )
                        }
                        title="Payoff Value"
                        className="col-span-3 bg-slate-900 border border-slate-800 rounded px-2 py-1 font-mono text-emerald-300"
                      />
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>

          {/* Decision Visualizer */}
          <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-emerald-300">
                Only Answer: {evaluatedDecision.recommendedOption} (EV{" "}
                {evaluatedDecision.expectedValueOrScore})
              </span>
              <span className="text-[11px] font-mono text-emerald-400 tabular-nums">
                &lt; 1ms local
              </span>
            </div>
            <TreeVisualizer decisionTree={evaluatedDecision} />
          </div>
        </div>
      )}
    </div>
  );
};
