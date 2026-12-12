export type SolverMode =
  | "auto"
  | "exam"
  | "coding"
  | "math"
  | "binary-tree"
  | "decision"
  | "general";

export type WorkspaceTab = "solver" | "trees" | "dbms";

export interface CropRegion {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface SampleScenario {
  id: string;
  title: string;
  category: string;
  type: string;
  recommendedMode?: SolverMode;
  problemText: string;
  imageBgColor: string;
  imageTextColor: string;
}

export interface BinaryTreeNode {
  id: string;
  value: string | number;
  label?: string;
  highlight?: boolean;
  left?: BinaryTreeNode | null;
  right?: BinaryTreeNode | null;
}

export interface BinaryTreeData {
  title: string;
  root: BinaryTreeNode | null;
  traversal?: {
    inorder: string[];
    preorder: string[];
    postorder: string[];
    levelorder: string[];
  };
  height?: number;
  nodeCount?: number;
  isBST?: boolean;
  highlightPath?: string[];
  summary?: string;
}

export interface DecisionTreeNode {
  id: string;
  label: string;
  type: "root" | "decision" | "chance" | "outcome";
  probability?: number; // 0-1
  weight?: number; // 0-100
  value?: number; // numeric payoff or score
  valueLabel?: string; // formatted e.g. "+$240K" or "88 pts"
  selected?: boolean;
  children?: DecisionTreeNode[];
}

export interface DecisionTreeData {
  title: string;
  recommendedOption: string;
  expectedValueOrScore: string;
  criteria?: { name: string; weight: number }[];
  root: DecisionTreeNode;
  rationale?: string;
}

export interface SolveResponse {
  success: boolean;
  answer: string;
  solution: string;
  explanation?: string;
  confidence: string;
  latencyMs: number;
  cacheHit: boolean;
  memoryUsedCount: number;
  detectedMode?: SolverMode;
  binaryTree?: BinaryTreeData | null;
  decisionTree?: DecisionTreeData | null;
  memoryTags?: string[];
  timestamp: string;
  error?: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
}

export interface HistoryItem {
  id: string;
  title: string;
  timestamp: string;
  mode: SolverMode;
  onlyAnswer: boolean;
  imageBase64: string;
  answer: string;
  solution: string;
  confidence: string;
  latencyMs?: number;
  cacheHit?: boolean;
  binaryTree?: BinaryTreeData | null;
  decisionTree?: DecisionTreeData | null;
  bookmarked?: boolean;
}

export interface ShortcutSettings {
  primaryKey: string;
  modifier: "alt" | "cmd_shift" | "ctrl" | "none";
  hideKey: string;
  hideModifier: "alt" | "cmd_shift" | "ctrl" | "none";
  stealthCoverMode: "notes" | "blank";
  autoSpeak: boolean;
  autoSnapInterval: number; // in seconds (0 = disabled)
  copyAnswerOnSolve: boolean;
  onlyAnswer: boolean;
  activeMode: SolverMode;
}

export interface ElectronAPI {
  isElectron: boolean;
  getState: () => Promise<{
    isElectron: boolean;
    contentProtection: boolean;
    alwaysOnTop: boolean;
  }>;
  setContentProtection: (
    enabled: boolean
  ) => Promise<{ contentProtection: boolean }>;
  setAlwaysOnTop: (enabled: boolean) => Promise<{ alwaysOnTop: boolean }>;
  toggleHide: () => Promise<{ visible: boolean }>;
  onGlobalSolve: (callback: () => void) => () => void;
}

declare global {
  interface Window {
    electronAPI?: ElectronAPI;
  }
}

export interface DbmsSolveRecord {
  id: string;
  hash: string;
  title: string;
  mode: SolverMode;
  onlyAnswer: boolean;
  answer: string;
  explanation: string;
  confidence: string;
  latencyMs: number;
  hitCount: number;
  memoryTags: string[];
  binaryTree?: BinaryTreeData | null;
  decisionTree?: DecisionTreeData | null;
  createdAt: string;
  lastAccessedAt: string;
}

export interface DbmsMemoryEntry {
  id: string;
  key: string;
  topic: string;
  content: string;
  sourceSolveId?: string;
  weight: number;
  accessCount: number;
  createdAt: string;
  lastAccessedAt: string;
}

export interface DbmsTreeRecord {
  id: string;
  name: string;
  kind: "binary" | "decision";
  treeData: BinaryTreeData | DecisionTreeData;
  solveId?: string;
  createdAt: string;
}

export interface DbmsOverview {
  stats: {
    totalSolves: number;
    totalMemoryEntries: number;
    totalTrees: number;
    cacheHits: number;
    avgLatencyMs: number;
    bstIndexNodes: number;
    bstIndexHeight: number;
    dbSizeBytes: number;
  };
  solves: DbmsSolveRecord[];
  memory: DbmsMemoryEntry[];
  trees: DbmsTreeRecord[];
}
