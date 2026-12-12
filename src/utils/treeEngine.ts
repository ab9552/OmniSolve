import {
  BinaryTreeData,
  BinaryTreeNode,
  DecisionTreeData,
  DecisionTreeNode,
} from "../types";

/**
 * Build a Binary Search Tree from a list of numeric or string values in < 1ms
 */
export function buildBSTFromValues(
  values: number[],
  title = "Binary Search Tree"
): BinaryTreeData {
  let root: BinaryTreeNode | null = null;
  let counter = 1;

  const insertNode = (
    node: BinaryTreeNode | null,
    val: number
  ): BinaryTreeNode => {
    if (!node) {
      return {
        id: `n-${counter++}`,
        value: val,
      };
    }
    const numVal = Number(node.value);
    if (val < numVal) {
      node.left = insertNode(node.left ?? null, val);
    } else if (val > numVal) {
      node.right = insertNode(node.right ?? null, val);
    }
    return node;
  };

  for (const v of values) {
    if (!Number.isNaN(v)) {
      root = insertNode(root, v);
    }
  }

  return computeBinaryTreeMetrics(root, title);
}

/**
 * Compute In-Order, Pre-Order, Post-Order, Level-Order, height, nodeCount, and BST check
 */
export function computeBinaryTreeMetrics(
  root: BinaryTreeNode | null,
  title = "Binary Tree"
): BinaryTreeData {
  const inorder: string[] = [];
  const preorder: string[] = [];
  const postorder: string[] = [];
  const levelorder: string[] = [];

  const walk = (n: BinaryTreeNode | null | undefined) => {
    if (!n) return;
    preorder.push(String(n.value));
    walk(n.left);
    inorder.push(String(n.value));
    walk(n.right);
    postorder.push(String(n.value));
  };
  walk(root);

  if (root) {
    const queue: BinaryTreeNode[] = [root];
    while (queue.length > 0) {
      const curr = queue.shift()!;
      levelorder.push(String(curr.value));
      if (curr.left) queue.push(curr.left);
      if (curr.right) queue.push(curr.right);
    }
  }

  const getHeight = (n: BinaryTreeNode | null | undefined): number => {
    if (!n) return 0;
    return 1 + Math.max(getHeight(n.left), getHeight(n.right));
  };

  const checkBST = (
    n: BinaryTreeNode | null | undefined,
    min: number,
    max: number
  ): boolean => {
    if (!n) return true;
    const val = Number(n.value);
    if (Number.isNaN(val)) return false;
    if (val <= min || val >= max) return false;
    return checkBST(n.left, min, val) && checkBST(n.right, val, max);
  };

  const height = getHeight(root);
  const nodeCount = inorder.length;
  const isBST = checkBST(root, -Infinity, Infinity);

  return {
    title,
    root,
    traversal: { inorder, preorder, postorder, levelorder },
    height,
    nodeCount,
    isBST,
    summary: `Nodes: ${nodeCount} · Height: ${height} · In-Order: [${inorder.join(", ")}]`,
  };
}

/**
 * Search a value in a BST and mark the traversed nodes with highlight = true
 */
export function highlightBSTSearchPath(
  root: BinaryTreeNode | null,
  target: number
): { tree: BinaryTreeNode | null; found: boolean; path: string[] } {
  const path: string[] = [];
  let found = false;

  const cloneAndMark = (
    node: BinaryTreeNode | null | undefined
  ): BinaryTreeNode | null => {
    if (!node) return null;
    const val = Number(node.value);
    let highlight = false;

    if (!found) {
      if (val === target) {
        highlight = true;
        found = true;
        path.push(String(node.value));
      } else if (target < val) {
        highlight = true;
        path.push(String(node.value));
      } else {
        highlight = true;
        path.push(String(node.value));
      }
    }

    // Only recurse down the active search path for highlight, clone others cleanly
    const copy: BinaryTreeNode = {
      id: node.id,
      value: node.value,
      label: node.label,
      highlight: false,
      left: null,
      right: null,
    };

    return copy;
  };

  // Two-pass: find path IDs first, then deep clone marking path IDs
  const pathIds = new Set<string>();
  let curr = root;
  while (curr) {
    pathIds.add(curr.id);
    path.push(String(curr.value));
    const num = Number(curr.value);
    if (num === target) {
      found = true;
      break;
    }
    curr = target < num ? curr.left ?? null : curr.right ?? null;
  }

  const deepMark = (
    node: BinaryTreeNode | null | undefined
  ): BinaryTreeNode | null => {
    if (!node) return null;
    return {
      id: node.id,
      value: node.value,
      label: node.label,
      highlight: pathIds.has(node.id),
      left: deepMark(node.left),
      right: deepMark(node.right),
    };
  };

  void cloneAndMark;
  return { tree: deepMark(root), found, path };
}

/**
 * Find Lowest Common Ancestor in a BST
 */
export function findBSTLCA(
  root: BinaryTreeNode | null,
  a: number,
  b: number
): number | null {
  let curr = root;
  while (curr) {
    const val = Number(curr.value);
    if (Number.isNaN(val)) return null;
    if (a < val && b < val) {
      curr = curr.left ?? null;
    } else if (a > val && b > val) {
      curr = curr.right ?? null;
    } else {
      return val;
    }
  }
  return null;
}

/**
 * Evaluate a Decision Tree using Expected Value (EV) roll-up in < 1ms
 */
export function evaluateDecisionTree(
  options: {
    name: string;
    outcomes: { label: string; probability: number; payoff: number }[];
  }[],
  title = "Expected Value Decision Model"
): DecisionTreeData {
  let bestOption = options[0]?.name || "";
  let bestEV = -Infinity;

  const evaluatedOptions: DecisionTreeNode[] = options.map((opt, idx) => {
    const ev = opt.outcomes.reduce(
      (acc, o) => acc + o.probability * o.payoff,
      0
    );
    if (ev > bestEV) {
      bestEV = ev;
      bestOption = opt.name;
    }

    return {
      id: `opt-${idx}`,
      label: opt.name,
      type: "chance",
      value: Number(ev.toFixed(2)),
      valueLabel: `EV ${ev >= 0 ? "+" : ""}${ev.toLocaleString()}`,
      selected: false,
      children: opt.outcomes.map((o, oIdx) => ({
        id: `out-${idx}-${oIdx}`,
        label: o.label,
        type: "outcome",
        probability: o.probability,
        value: o.payoff,
        valueLabel: `${Math.round(o.probability * 100)}% · ${
          o.payoff >= 0 ? "+" : ""
        }${o.payoff.toLocaleString()}`,
        selected: false,
      })),
    };
  });

  // Mark winning branch
  for (const branch of evaluatedOptions) {
    if (branch.label === bestOption) {
      branch.selected = true;
      if (branch.children) {
        branch.children.forEach((c) => {
          c.selected = true;
        });
      }
    }
  }

  return {
    title,
    recommendedOption: bestOption,
    expectedValueOrScore: `${bestEV >= 0 ? "+" : ""}${bestEV.toLocaleString()}`,
    rationale: `${bestOption} achieves the highest Expected Value (${bestEV.toLocaleString()}).`,
    root: {
      id: "decision-root",
      label: title,
      type: "root",
      selected: true,
      children: evaluatedOptions,
    },
  };
}
