import fs from "fs";
import path from "path";
import crypto from "crypto";

export interface BinaryTreeNodeRecord {
  id: string;
  value: string | number;
  label?: string;
  highlight?: boolean;
  left?: BinaryTreeNodeRecord | null;
  right?: BinaryTreeNodeRecord | null;
}

export interface BinaryTreeRecord {
  title: string;
  root: BinaryTreeNodeRecord | null;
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

export interface DecisionTreeNodeRecord {
  id: string;
  label: string;
  type: "root" | "decision" | "chance" | "outcome";
  probability?: number;
  weight?: number;
  value?: number;
  valueLabel?: string;
  selected?: boolean;
  children?: DecisionTreeNodeRecord[];
}

export interface DecisionTreeRecord {
  title: string;
  recommendedOption: string;
  expectedValueOrScore: string;
  criteria?: { name: string; weight: number }[];
  root: DecisionTreeNodeRecord;
  rationale?: string;
}

export interface DbmsSolveRecord {
  id: string;
  hash: string;
  title: string;
  mode: string;
  onlyAnswer: boolean;
  answer: string;
  explanation: string;
  confidence: string;
  latencyMs: number;
  hitCount: number;
  memoryTags: string[];
  binaryTree?: BinaryTreeRecord | null;
  decisionTree?: DecisionTreeRecord | null;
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
  treeData: BinaryTreeRecord | DecisionTreeRecord;
  solveId?: string;
  createdAt: string;
}

interface PersistedDatabase {
  version: number;
  cacheHits: number;
  solves: DbmsSolveRecord[];
  memory: DbmsMemoryEntry[];
  trees: DbmsTreeRecord[];
}

/**
 * In-Memory Binary Search Tree (BST) Index for O(log n) problem lookup by hash key.
 */
class BSTIndexNode {
  key: string;
  recordId: string;
  left: BSTIndexNode | null = null;
  right: BSTIndexNode | null = null;

  constructor(key: string, recordId: string) {
    this.key = key;
    this.recordId = recordId;
  }
}

class ProblemBSTIndex {
  private root: BSTIndexNode | null = null;
  public nodeCount = 0;

  clear() {
    this.root = null;
    this.nodeCount = 0;
  }

  insert(key: string, recordId: string) {
    if (!this.root) {
      this.root = new BSTIndexNode(key, recordId);
      this.nodeCount = 1;
      return;
    }
    let current: BSTIndexNode | null = this.root;
    while (current) {
      if (key === current.key) {
        current.recordId = recordId;
        return;
      }
      if (key < current.key) {
        if (!current.left) {
          current.left = new BSTIndexNode(key, recordId);
          this.nodeCount++;
          return;
        }
        current = current.left;
      } else {
        if (!current.right) {
          current.right = new BSTIndexNode(key, recordId);
          this.nodeCount++;
          return;
        }
        current = current.right;
      }
    }
  }

  search(key: string): string | null {
    let current = this.root;
    while (current) {
      if (key === current.key) return current.recordId;
      current = key < current.key ? current.left : current.right;
    }
    return null;
  }

  getHeight(node: BSTIndexNode | null = this.root): number {
    if (!node) return 0;
    return 1 + Math.max(this.getHeight(node.left), this.getHeight(node.right));
  }
}

export class OmniSightDBMS {
  private dbDir: string;
  private dbFile: string;
  private data: PersistedDatabase;

  // L1 Fast Memory Maps & Binary Search Tree Index
  private solveById = new Map<string, DbmsSolveRecord>();
  private bstIndex = new ProblemBSTIndex();
  private flushTimer: NodeJS.Timeout | null = null;

  constructor(baseDir = path.join(process.cwd(), ".data")) {
    this.dbDir = baseDir;
    this.dbFile = path.join(this.dbDir, "omnisight-dbms.json");
    this.data = {
      version: 1,
      cacheHits: 0,
      solves: [],
      memory: [],
      trees: [],
    };
    this.init();
  }

  private init() {
    try {
      if (!fs.existsSync(this.dbDir)) {
        fs.mkdirSync(this.dbDir, { recursive: true });
      }
      if (fs.existsSync(this.dbFile)) {
        const raw = fs.readFileSync(this.dbFile, "utf-8");
        const parsed = JSON.parse(raw) as PersistedDatabase;
        if (parsed && Array.isArray(parsed.solves)) {
          this.data = {
            version: parsed.version || 1,
            cacheHits: parsed.cacheHits || 0,
            solves: parsed.solves || [],
            memory: parsed.memory || [],
            trees: parsed.trees || [],
          };
        }
      } else {
        this.seedDefaults();
        this.flushSync();
      }
    } catch (err) {
      console.error("DBMS init fallback to empty state:", err);
      this.seedDefaults();
    }

    this.rebuildIndexes();
  }

  private seedDefaults() {
    const now = new Date().toISOString();
    this.data.memory = [
      {
        id: "mem-seed-bst",
        key: "binary-search-tree-inorder",
        topic: "Binary Tree",
        content: "In-order traversal (Left, Root, Right) of any valid Binary Search Tree yields sorted ascending keys.",
        weight: 95,
        accessCount: 1,
        createdAt: now,
        lastAccessedAt: now,
      },
      {
        id: "mem-seed-ev",
        key: "decision-expected-value",
        topic: "Decision Making",
        content: "Expected Value (EV) = sum(probability_i * payoff_i). Choose the option with highest EV when risk-neutral.",
        weight: 95,
        accessCount: 1,
        createdAt: now,
        lastAccessedAt: now,
      },
    ];
  }

  private rebuildIndexes() {
    this.solveById.clear();
    this.bstIndex.clear();
    for (const s of this.data.solves) {
      this.solveById.set(s.id, s);
      this.bstIndex.insert(s.hash, s.id);
    }
  }

  private scheduleFlush() {
    if (this.flushTimer) return;
    this.flushTimer = setTimeout(() => {
      this.flushTimer = null;
      this.flushSync();
    }, 150);
  }

  private flushSync() {
    try {
      if (!fs.existsSync(this.dbDir)) {
        fs.mkdirSync(this.dbDir, { recursive: true });
      }
      fs.writeFileSync(this.dbFile, JSON.stringify(this.data, null, 2), "utf-8");
    } catch (err) {
      console.error("DBMS flush error:", err);
    }
  }

  static computeSignature(imageBase64: string, mode: string, prompt: string): string {
    const hash = crypto.createHash("sha256");
    hash.update(mode);
    hash.update("|");
    hash.update(prompt.trim().toLowerCase());
    hash.update("|");
    hash.update(imageBase64);
    return hash.digest("hex").slice(0, 32);
  }

  lookupSolveBySignature(signature: string): DbmsSolveRecord | null {
    const id = this.bstIndex.search(signature);
    if (!id) return null;
    const record = this.solveById.get(id) || null;
    if (record) {
      record.hitCount += 1;
      record.lastAccessedAt = new Date().toISOString();
      this.data.cacheHits += 1;
      this.scheduleFlush();
    }
    return record;
  }

  recallRelevantMemory(queryText: string, mode: string, limit = 4): DbmsMemoryEntry[] {
    const terms = queryText
      .toLowerCase()
      .split(/\W+/)
      .filter((t) => t.length > 2);

    const scored = this.data.memory.map((entry) => {
      const hay = `${entry.key} ${entry.topic} ${entry.content}`.toLowerCase();
      let score = entry.weight * 0.2;
      if (hay.includes(mode.toLowerCase())) score += 25;
      for (const term of terms) {
        if (hay.includes(term)) score += 15;
      }
      return { entry, score };
    });

    scored.sort((a, b) => b.score - a.score);
    const top = scored.slice(0, limit).map((s) => {
      s.entry.accessCount += 1;
      s.entry.lastAccessedAt = new Date().toISOString();
      return s.entry;
    });

    if (top.length > 0) this.scheduleFlush();
    return top;
  }

  saveSolve(input: {
    signature: string;
    title: string;
    mode: string;
    onlyAnswer: boolean;
    answer: string;
    explanation: string;
    confidence: string;
    latencyMs: number;
    memoryTags: string[];
    binaryTree?: BinaryTreeRecord | null;
    decisionTree?: DecisionTreeRecord | null;
  }): DbmsSolveRecord {
    const now = new Date().toISOString();
    const existingId = this.bstIndex.search(input.signature);

    if (existingId && this.solveById.has(existingId)) {
      const existing = this.solveById.get(existingId)!;
      existing.answer = input.answer;
      existing.explanation = input.explanation;
      existing.onlyAnswer = input.onlyAnswer;
      existing.latencyMs = input.latencyMs;
      existing.binaryTree = input.binaryTree ?? existing.binaryTree;
      existing.decisionTree = input.decisionTree ?? existing.decisionTree;
      existing.lastAccessedAt = now;
      this.scheduleFlush();
      return existing;
    }

    const solveId = `solve-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const record: DbmsSolveRecord = {
      id: solveId,
      hash: input.signature,
      title: input.title || "Screen Capture",
      mode: input.mode,
      onlyAnswer: input.onlyAnswer,
      answer: input.answer,
      explanation: input.explanation,
      confidence: input.confidence,
      latencyMs: input.latencyMs,
      hitCount: 0,
      memoryTags: input.memoryTags || [],
      binaryTree: input.binaryTree || null,
      decisionTree: input.decisionTree || null,
      createdAt: now,
      lastAccessedAt: now,
    };

    this.data.solves.unshift(record);
    // Keep up to 250 latest solves to preserve sub-millisecond performance
    if (this.data.solves.length > 250) {
      this.data.solves = this.data.solves.slice(0, 250);
    }
    this.solveById.set(record.id, record);
    this.bstIndex.insert(record.hash, record.id);

    // Automatically index key knowledge into Memory table
    if (record.answer && record.title) {
      this.addMemory({
        key: `${record.mode}:${record.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 40)}`,
        topic: record.mode,
        content: `${record.title} -> ${record.answer}`.slice(0, 280),
        sourceSolveId: record.id,
        weight: 80,
      });
    }

    // Automatically store generated trees in Trees table
    if (record.binaryTree && record.binaryTree.root) {
      this.data.trees.unshift({
        id: `tree-${Date.now()}-b`,
        name: record.binaryTree.title || record.title,
        kind: "binary",
        treeData: record.binaryTree,
        solveId: record.id,
        createdAt: now,
      });
    }
    if (record.decisionTree && record.decisionTree.root) {
      this.data.trees.unshift({
        id: `tree-${Date.now()}-d`,
        name: record.decisionTree.title || record.title,
        kind: "decision",
        treeData: record.decisionTree,
        solveId: record.id,
        createdAt: now,
      });
    }
    if (this.data.trees.length > 100) {
      this.data.trees = this.data.trees.slice(0, 100);
    }

    this.scheduleFlush();
    return record;
  }

  addMemory(input: {
    key: string;
    topic: string;
    content: string;
    sourceSolveId?: string;
    weight?: number;
  }): DbmsMemoryEntry {
    const now = new Date().toISOString();
    const existing = this.data.memory.find((m) => m.key === input.key);
    if (existing) {
      existing.content = input.content;
      existing.topic = input.topic;
      existing.weight = input.weight ?? existing.weight;
      existing.lastAccessedAt = now;
      this.scheduleFlush();
      return existing;
    }

    const entry: DbmsMemoryEntry = {
      id: `mem-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      key: input.key,
      topic: input.topic || "General",
      content: input.content,
      sourceSolveId: input.sourceSolveId,
      weight: input.weight ?? 85,
      accessCount: 1,
      createdAt: now,
      lastAccessedAt: now,
    };

    this.data.memory.unshift(entry);
    if (this.data.memory.length > 300) {
      this.data.memory = this.data.memory.slice(0, 300);
    }
    this.scheduleFlush();
    return entry;
  }

  saveTree(input: {
    name: string;
    kind: "binary" | "decision";
    treeData: BinaryTreeRecord | DecisionTreeRecord;
    solveId?: string;
  }): DbmsTreeRecord {
    const record: DbmsTreeRecord = {
      id: `tree-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: input.name,
      kind: input.kind,
      treeData: input.treeData,
      solveId: input.solveId,
      createdAt: new Date().toISOString(),
    };
    this.data.trees.unshift(record);
    if (this.data.trees.length > 100) {
      this.data.trees = this.data.trees.slice(0, 100);
    }
    this.scheduleFlush();
    return record;
  }

  deleteRecord(table: "solves" | "memory" | "trees", id: string): boolean {
    if (table === "solves") {
      const before = this.data.solves.length;
      this.data.solves = this.data.solves.filter((s) => s.id !== id);
      if (this.data.solves.length !== before) {
        this.rebuildIndexes();
        this.scheduleFlush();
        return true;
      }
      return false;
    }
    if (table === "memory") {
      const before = this.data.memory.length;
      this.data.memory = this.data.memory.filter((m) => m.id !== id);
      if (this.data.memory.length !== before) {
        this.scheduleFlush();
        return true;
      }
      return false;
    }
    if (table === "trees") {
      const before = this.data.trees.length;
      this.data.trees = this.data.trees.filter((t) => t.id !== id);
      if (this.data.trees.length !== before) {
        this.scheduleFlush();
        return true;
      }
      return false;
    }
    return false;
  }

  clearTable(table: "solves" | "memory" | "trees" | "all") {
    if (table === "solves" || table === "all") {
      this.data.solves = [];
      this.data.cacheHits = 0;
      this.rebuildIndexes();
    }
    if (table === "memory" || table === "all") {
      this.data.memory = [];
    }
    if (table === "trees" || table === "all") {
      this.data.trees = [];
    }
    this.flushSync();
  }

  query(table: "solves" | "memory" | "trees", q = "", mode = "") {
    const queryLower = q.trim().toLowerCase();
    const modeLower = mode.trim().toLowerCase();

    if (table === "solves") {
      return this.data.solves.filter((s) => {
        const matchMode = !modeLower || modeLower === "all" || s.mode.toLowerCase() === modeLower;
        const matchQ =
          !queryLower ||
          s.title.toLowerCase().includes(queryLower) ||
          s.answer.toLowerCase().includes(queryLower) ||
          s.memoryTags.some((t) => t.toLowerCase().includes(queryLower));
        return matchMode && matchQ;
      });
    }

    if (table === "memory") {
      return this.data.memory.filter((m) => {
        const matchMode = !modeLower || modeLower === "all" || m.topic.toLowerCase() === modeLower;
        const matchQ =
          !queryLower ||
          m.key.toLowerCase().includes(queryLower) ||
          m.topic.toLowerCase().includes(queryLower) ||
          m.content.toLowerCase().includes(queryLower);
        return matchMode && matchQ;
      });
    }

    return this.data.trees.filter((t) => {
      const matchMode = !modeLower || modeLower === "all" || t.kind === modeLower;
      const matchQ = !queryLower || t.name.toLowerCase().includes(queryLower);
      return matchMode && matchQ;
    });
  }

  getOverview() {
    let dbSizeBytes = 0;
    try {
      if (fs.existsSync(this.dbFile)) {
        dbSizeBytes = fs.statSync(this.dbFile).size;
      } else {
        dbSizeBytes = Buffer.byteLength(JSON.stringify(this.data));
      }
    } catch {
      dbSizeBytes = 0;
    }

    const avgLatencyMs =
      this.data.solves.length > 0
        ? Math.round(
            this.data.solves.reduce((sum, s) => sum + (s.latencyMs || 0), 0) /
              this.data.solves.length
          )
        : 0;

    return {
      stats: {
        totalSolves: this.data.solves.length,
        totalMemoryEntries: this.data.memory.length,
        totalTrees: this.data.trees.length,
        cacheHits: this.data.cacheHits,
        avgLatencyMs,
        bstIndexNodes: this.bstIndex.nodeCount,
        bstIndexHeight: this.bstIndex.getHeight(),
        dbSizeBytes,
      },
      solves: this.data.solves,
      memory: this.data.memory,
      trees: this.data.trees,
    };
  }
}
