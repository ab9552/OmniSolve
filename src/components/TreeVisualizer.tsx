import React from "react";
import {
  BinaryTreeData,
  BinaryTreeNode,
  DecisionTreeData,
  DecisionTreeNode,
} from "../types";

interface TreeVisualizerProps {
  binaryTree?: BinaryTreeData | null;
  decisionTree?: DecisionTreeData | null;
}

interface PositionedBinaryNode {
  node: BinaryTreeNode;
  x: number;
  y: number;
  parentX?: number;
  parentY?: number;
  parentHighlighted?: boolean;
}

function layoutBinaryTree(root: BinaryTreeNode | null): {
  nodes: PositionedBinaryNode[];
  width: number;
  height: number;
} {
  if (!root) return { nodes: [], width: 520, height: 220 };

  const depthMap = new Map<string, number>();
  let maxDepth = 0;

  const measureDepth = (n: BinaryTreeNode | null | undefined, d: number) => {
    if (!n) return;
    depthMap.set(n.id, d);
    if (d > maxDepth) maxDepth = d;
    measureDepth(n.left, d + 1);
    measureDepth(n.right, d + 1);
  };
  measureDepth(root, 0);

  const width = Math.max(540, Math.min(920, Math.pow(2, maxDepth) * 74 + 100));
  const levelHeight = 76;
  const height = Math.max(220, (maxDepth + 1) * levelHeight + 48);

  const positioned: PositionedBinaryNode[] = [];

  const place = (
    n: BinaryTreeNode | null | undefined,
    depth: number,
    minX: number,
    maxX: number,
    px?: number,
    py?: number,
    pHighlight?: boolean
  ) => {
    if (!n) return;
    const x = (minX + maxX) / 2;
    const y = 40 + depth * levelHeight;
    positioned.push({
      node: n,
      x,
      y,
      parentX: px,
      parentY: py,
      parentHighlighted: pHighlight,
    });
    place(n.left, depth + 1, minX, x, x, y, n.highlight);
    place(n.right, depth + 1, x, maxX, x, y, n.highlight);
  };

  place(root, 0, 24, width - 24);
  return { nodes: positioned, width, height };
}

const DecisionBranchCard: React.FC<{
  node: DecisionTreeNode;
  depth?: number;
}> = ({ node, depth = 0 }) => {
  const isSelected = Boolean(node.selected);
  const children = node.children || [];

  return (
    <div className="space-y-2.5">
      <div
        className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg border text-xs transition-colors ${
          isSelected
            ? "bg-emerald-950/40 border-emerald-500/50 text-emerald-100"
            : "bg-slate-950 border-slate-800 text-slate-300"
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className={`text-[11px] font-mono uppercase tracking-wider shrink-0 ${
              node.type === "root"
                ? "text-indigo-400"
                : node.type === "outcome"
                ? "text-slate-400"
                : isSelected
                ? "text-emerald-400"
                : "text-slate-500"
            }`}
          >
            {node.type}
          </span>
          <span className="font-semibold truncate">{node.label}</span>
        </div>

        <div className="flex items-center gap-3 shrink-0 font-mono tabular-nums text-[11px]">
          {typeof node.probability === "number" && (
            <span className="text-slate-400">
              {Math.round(node.probability * 100)}%
            </span>
          )}
          {node.valueLabel && (
            <span
              className={
                isSelected ? "text-emerald-300 font-semibold" : "text-slate-300"
              }
            >
              {node.valueLabel}
            </span>
          )}
          {!node.valueLabel && typeof node.value === "number" && (
            <span
              className={
                isSelected ? "text-emerald-300 font-semibold" : "text-slate-300"
              }
            >
              {node.value}
            </span>
          )}
          {isSelected && depth > 0 && (
            <span className="text-emerald-400 font-semibold">Optimal</span>
          )}
        </div>
      </div>

      {children.length > 0 && (
        <div className="pl-5 ml-3 border-l border-slate-800 space-y-2">
          {children.map((child) => (
            <DecisionBranchCard key={child.id} node={child} depth={depth + 1} />
          ))}
        </div>
      )}
    </div>
  );
};

export const TreeVisualizer: React.FC<TreeVisualizerProps> = ({
  binaryTree,
  decisionTree,
}) => {
  if (!binaryTree && !decisionTree) return null;

  const btLayout = binaryTree?.root ? layoutBinaryTree(binaryTree.root) : null;

  return (
    <div className="space-y-4">
      {binaryTree && btLayout && (
        <div className="bg-slate-950 border border-slate-800 rounded-lg p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
            <div className="text-xs font-semibold text-slate-100">
              {binaryTree.title || "Binary Tree Structure"}
            </div>
            <div className="flex items-center gap-2 text-[11px] font-mono tabular-nums text-slate-400">
              {typeof binaryTree.nodeCount === "number" && (
                <span>Nodes: {binaryTree.nodeCount}</span>
              )}
              {typeof binaryTree.height === "number" && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>Height: {binaryTree.height}</span>
                </>
              )}
              {typeof binaryTree.isBST === "boolean" && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className={binaryTree.isBST ? "text-emerald-400" : "text-amber-400"}>
                    {binaryTree.isBST ? "Valid BST" : "General Binary Tree"}
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="overflow-x-auto">
            <svg
              viewBox={`0 0 ${btLayout.width} ${btLayout.height}`}
              className="w-full h-auto min-w-[420px] max-h-[300px]"
            >
              {/* Edges */}
              {btLayout.nodes.map((item) => {
                if (item.parentX === undefined || item.parentY === undefined)
                  return null;
                const isEdgeHighlighted =
                  item.node.highlight && item.parentHighlighted;
                return (
                  <line
                    key={`edge-${item.node.id}`}
                    x1={item.parentX}
                    y1={item.parentY}
                    x2={item.x}
                    y2={item.y}
                    stroke={isEdgeHighlighted ? "#34d399" : "#334155"}
                    strokeWidth={isEdgeHighlighted ? 2.5 : 1.5}
                  />
                );
              })}

              {/* Nodes */}
              {btLayout.nodes.map((item) => {
                const isHighlight = Boolean(item.node.highlight);
                return (
                  <g key={item.node.id}>
                    <circle
                      cx={item.x}
                      cy={item.y}
                      r={20}
                      fill={isHighlight ? "#065f46" : "#0f172a"}
                      stroke={isHighlight ? "#34d399" : "#6366f1"}
                      strokeWidth={isHighlight ? 2.5 : 1.75}
                    />
                    <text
                      x={item.x}
                      y={item.y + 4}
                      textAnchor="middle"
                      fill="#f8fafc"
                      fontSize="12"
                      fontWeight="600"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {String(item.node.value).slice(0, 6)}
                    </text>
                    {item.node.label && (
                      <text
                        x={item.x}
                        y={item.y + 33}
                        textAnchor="middle"
                        fill="#94a3b8"
                        fontSize="10"
                        fontFamily="Plus Jakarta Sans, sans-serif"
                      >
                        {item.node.label}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>

          {binaryTree.traversal && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-slate-800 text-[11px] font-mono">
              {binaryTree.traversal.inorder?.length > 0 && (
                <div className="text-slate-300">
                  <span className="text-slate-500">In-Order: </span>
                  {binaryTree.traversal.inorder.join(" -> ")}
                </div>
              )}
              {binaryTree.traversal.preorder?.length > 0 && (
                <div className="text-slate-300">
                  <span className="text-slate-500">Pre-Order: </span>
                  {binaryTree.traversal.preorder.join(" -> ")}
                </div>
              )}
              {binaryTree.traversal.postorder?.length > 0 && (
                <div className="text-slate-300">
                  <span className="text-slate-500">Post-Order: </span>
                  {binaryTree.traversal.postorder.join(" -> ")}
                </div>
              )}
              {binaryTree.traversal.levelorder?.length > 0 && (
                <div className="text-slate-300">
                  <span className="text-slate-500">Level-Order: </span>
                  {binaryTree.traversal.levelorder.join(" -> ")}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {decisionTree && decisionTree.root && (
        <div className="bg-slate-950 border border-slate-800 rounded-lg p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
            <div className="text-xs font-semibold text-slate-100">
              {decisionTree.title || "Decision Making Tree"}
            </div>
            <div className="flex items-center gap-2 text-[11px] font-mono tabular-nums">
              <span className="text-emerald-400 font-semibold">
                {decisionTree.recommendedOption}
              </span>
              {decisionTree.expectedValueOrScore && (
                <>
                  <span className="text-slate-600" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-slate-300">
                    {decisionTree.expectedValueOrScore}
                  </span>
                </>
              )}
            </div>
          </div>

          <DecisionBranchCard node={decisionTree.root} />

          {decisionTree.rationale && (
            <p className="text-xs text-slate-400 pt-1">
              {decisionTree.rationale}
            </p>
          )}
        </div>
      )}
    </div>
  );
};
