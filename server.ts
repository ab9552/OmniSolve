import express from "express";
import fs from "fs";
import path from "path";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";
import dotenv from "dotenv";
import { OmniSightDBMS } from "./server/dbms";

if (process.env.ENV_FILE && fs.existsSync(process.env.ENV_FILE)) {
  dotenv.config({ path: process.env.ENV_FILE });
}
dotenv.config();

const dbms = new OmniSightDBMS(
  process.env.DBMS_DIR || path.join(process.cwd(), ".data")
);

const getGenAI = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY environment variable is missing.");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
};

const treeNodeSchema: any = {
  type: Type.OBJECT,
  properties: {
    id: { type: Type.STRING },
    value: { type: Type.STRING },
    label: { type: Type.STRING },
    highlight: { type: Type.BOOLEAN },
  },
  required: ["id", "value"],
};

// 3-level nested binary tree schema for structured Gemini JSON output
const makeBinaryNodeSchema = (depth: number): any => {
  if (depth <= 0) {
    return {
      type: Type.OBJECT,
      properties: {
        id: { type: Type.STRING },
        value: { type: Type.STRING },
        label: { type: Type.STRING },
        highlight: { type: Type.BOOLEAN },
      },
      required: ["id", "value"],
    };
  }
  const childSchema = makeBinaryNodeSchema(depth - 1);
  return {
    type: Type.OBJECT,
    properties: {
      id: { type: Type.STRING },
      value: { type: Type.STRING },
      label: { type: Type.STRING },
      highlight: { type: Type.BOOLEAN },
      left: childSchema,
      right: childSchema,
    },
    required: ["id", "value"],
  };
};

const makeDecisionNodeSchema = (depth: number): any => {
  if (depth <= 0) {
    return {
      type: Type.OBJECT,
      properties: {
        id: { type: Type.STRING },
        label: { type: Type.STRING },
        type: { type: Type.STRING },
        probability: { type: Type.NUMBER },
        weight: { type: Type.NUMBER },
        value: { type: Type.NUMBER },
        valueLabel: { type: Type.STRING },
        selected: { type: Type.BOOLEAN },
      },
      required: ["id", "label", "type"],
    };
  }
  const childSchema = makeDecisionNodeSchema(depth - 1);
  return {
    type: Type.OBJECT,
    properties: {
      id: { type: Type.STRING },
      label: { type: Type.STRING },
      type: { type: Type.STRING },
      probability: { type: Type.NUMBER },
      weight: { type: Type.NUMBER },
      value: { type: Type.NUMBER },
      valueLabel: { type: Type.STRING },
      selected: { type: Type.BOOLEAN },
      children: {
        type: Type.ARRAY,
        items: childSchema,
      },
    },
    required: ["id", "label", "type"],
  };
};

const solveResponseSchema = {
  type: Type.OBJECT,
  properties: {
    answer: {
      type: Type.STRING,
      description:
        "The exact, direct final answer ONLY. No filler, no preamble, no full explanation. E.g. 'B) 20 N' or 'In-Order: 20, 30, 40, 50, 60, 70, 80 | Height: 3 | LCA(20,40): 30' or 'Option A (EV = +$156K)'.",
    },
    problemSummary: {
      type: Type.STRING,
      description: "Very short 5-10 word title of the problem.",
    },
    explanation: {
      type: Type.STRING,
      description:
        "Concise markdown breakdown. Empty string when onlyAnswer mode is requested.",
    },
    confidence: {
      type: Type.STRING,
      description: "Confidence percentage string e.g. '99%'.",
    },
    detectedMode: {
      type: Type.STRING,
      description:
        "One of: exam, coding, math, binary-tree, decision, general.",
    },
    memoryTags: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "2-4 short tags for DBMS indexing.",
    },
    binaryTree: {
      type: Type.OBJECT,
      description:
        "Populate ONLY when the problem involves a binary tree, BST, heap, or hierarchical binary breakdown.",
      properties: {
        title: { type: Type.STRING },
        root: makeBinaryNodeSchema(4),
        traversal: {
          type: Type.OBJECT,
          properties: {
            inorder: { type: Type.ARRAY, items: { type: Type.STRING } },
            preorder: { type: Type.ARRAY, items: { type: Type.STRING } },
            postorder: { type: Type.ARRAY, items: { type: Type.STRING } },
            levelorder: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
        },
        height: { type: Type.INTEGER },
        nodeCount: { type: Type.INTEGER },
        isBST: { type: Type.BOOLEAN },
        summary: { type: Type.STRING },
      },
    },
    decisionTree: {
      type: Type.OBJECT,
      description:
        "Populate ONLY when the problem involves decision making, comparing choices, expected value, or trade-off analysis.",
      properties: {
        title: { type: Type.STRING },
        recommendedOption: { type: Type.STRING },
        expectedValueOrScore: { type: Type.STRING },
        rationale: { type: Type.STRING },
        root: makeDecisionNodeSchema(3),
      },
    },
  },
  required: ["answer", "problemSummary", "confidence", "detectedMode"],
};

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: "25mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  });

  // Preset Scenarios (includes Binary Tree & Decision Making)
  app.get("/api/sample-scenarios", (_req, res) => {
    res.json([
      {
        id: "binary-tree-bst",
        title: "BST Traversal & LCA",
        category: "Binary Tree",
        type: "Tree Problem",
        recommendedMode: "binary-tree",
        problemText:
          "Insert [50, 30, 70, 20, 40, 60, 80] into a Binary Search Tree (BST).\n\nFind:\n1) In-Order Traversal\n2) Tree Height\n3) Lowest Common Ancestor (LCA) of nodes 20 and 40.",
        imageBgColor: "#0c1428",
        imageTextColor: "#38bdf8",
      },
      {
        id: "decision-ev",
        title: "Architecture EV Decision",
        category: "Decision Making",
        type: "Decision Tree",
        recommendedMode: "decision",
        problemText:
          "Choose the optimal system rollout:\n\nOption A (Serverless): 70% probability of +$240K ROI, 30% probability of -$40K cost overrun.\nOption B (Cluster): 60% probability of +$180K ROI, 40% probability of +$20K gain.\n\nWhich option maximizes Expected Value (EV)?",
        imageBgColor: "#111b27",
        imageTextColor: "#34d399",
      },
      {
        id: "mcq-physics",
        title: "Physics - Newton's Law",
        category: "Online Exam",
        type: "Multiple Choice",
        recommendedMode: "exam",
        problemText:
          "A 5kg block accelerates at 4 m/s² on a frictionless surface. What is the net horizontal force applied?\n\nA) 10 N\nB) 20 N\nC) 0.8 N\nD) 40 N",
        imageBgColor: "#1e1b4b",
        imageTextColor: "#a78bfa",
      },
      {
        id: "math-calculus",
        title: "Calculus - Product Rule",
        category: "Math & STEM",
        type: "Free Response",
        recommendedMode: "math",
        problemText:
          "Find the derivative of f(x) = x³ · sin(2x) with respect to x.",
        imageBgColor: "#0f172a",
        imageTextColor: "#38bdf8",
      },
      {
        id: "code-error",
        title: "React Undefined Map Fix",
        category: "Code & Bugs",
        type: "Debugging",
        recommendedMode: "coding",
        problemText:
          "Uncaught TypeError: Cannot read properties of undefined (reading 'map')\n  at UserList.tsx:24:18\n\nconst users = data?.result;\nreturn users.map(u => <UserCard key={u.id} {...u} />);",
        imageBgColor: "#18181b",
        imageTextColor: "#4ade80",
      },
    ]);
  });

  // Fast Solve Endpoint (< 20s target, < 5ms on Memory/DBMS hit)
  app.post("/api/solve", async (req, res) => {
    const startTime = Date.now();
    try {
      const {
        imageBase64,
        mode = "auto",
        prompt = "",
        onlyAnswer = true,
        bypassCache = false,
        titleHint = "",
      } = req.body;

      if (!imageBase64 && !prompt.trim()) {
        return res.status(400).json({ error: "No image or prompt provided" });
      }

      const signature = OmniSightDBMS.computeSignature(
        imageBase64 || "",
        `${mode}:${onlyAnswer ? "ans" : "full"}`,
        prompt
      );

      // 1. L1 Memory / BST Index Lookup (< 5ms)
      if (!bypassCache) {
        const cached = dbms.lookupSolveBySignature(signature);
        if (cached) {
          const latencyMs = Math.max(1, Date.now() - startTime);
          return res.json({
            success: true,
            answer: cached.answer,
            solution: onlyAnswer
              ? cached.answer
              : cached.explanation
              ? `**Answer:** ${cached.answer}\n\n${cached.explanation}`
              : cached.answer,
            explanation: cached.explanation,
            confidence: cached.confidence,
            latencyMs,
            cacheHit: true,
            memoryUsedCount: 1,
            detectedMode: cached.mode,
            binaryTree: cached.binaryTree || null,
            decisionTree: cached.decisionTree || null,
            memoryTags: cached.memoryTags || [],
            timestamp: new Date().toISOString(),
          });
        }
      }

      // 2. Recall relevant facts from DBMS Memory
      const recalledMemories = dbms.recallRelevantMemory(
        `${titleHint} ${prompt} ${mode}`,
        mode,
        3
      );
      const memoryContext =
        recalledMemories.length > 0
          ? `\nRelevant Saved Memory:\n${recalledMemories
              .map((m) => `- [${m.topic}] ${m.content}`)
              .join("\n")}`
          : "";

      const ai = getGenAI();

      let modeInstruction = "";
      if (mode === "binary-tree") {
        modeInstruction = `Treat this as a Binary Tree / BST / hierarchical binary problem. Populate 'binaryTree' with the exact node structure, traversals, height, and nodeCount.`;
      } else if (mode === "decision") {
        modeInstruction = `Treat this as a Decision Making problem. Evaluate options, probabilities, or weights, compute Expected Value / utility, populate 'decisionTree' with selected=true on the winning branch, and state the optimal choice.`;
      } else if (mode === "exam") {
        modeInstruction = `Multiple choice / exam mode: put the exact winning choice letter and value in 'answer' (e.g. 'B) 20 N').`;
      } else if (mode === "coding") {
        modeInstruction = `Code/bug mode: put the exact corrected line or concise fix in 'answer'.`;
      } else if (mode === "math") {
        modeInstruction = `Math mode: put the exact simplified mathematical final result in 'answer'.`;
      } else {
        modeInstruction = `Auto-detect problem type. If it involves a binary tree/BST, populate 'binaryTree'. If it involves comparing choices or decision analysis, populate 'decisionTree'.`;
      }

      const answerStyleInstruction = onlyAnswer
        ? `STRICT ONLY-ANSWER MODE: Put ONLY the final direct answer in 'answer' (single line or compact result, zero filler). Leave 'explanation' as an empty string "" to minimize latency.`
        : `Put the direct final answer in 'answer', and a crisp 2-4 bullet step-by-step markdown breakdown in 'explanation'.`;

      const systemInstruction = `You are a high-speed problem solver optimized for sub-5-second responses.
${answerStyleInstruction}
${modeInstruction}
${memoryContext}
${prompt ? `User query: "${prompt}"` : ""}`;

      const parts: any[] = [];
      if (imageBase64) {
        const base64Data = imageBase64.replace(
          /^data:image\/(png|jpeg|jpg|webp);base64,/,
          ""
        );
        const mimeTypeMatch = imageBase64.match(
          /^data:(image\/[a-zA-Z]+);base64,/
        );
        const mimeType = mimeTypeMatch ? mimeTypeMatch[1] : "image/png";
        parts.push({
          inlineData: {
            mimeType,
            data: base64Data,
          },
        });
      }
      parts.push({
        text: prompt.trim()
          ? `Solve this quickly: ${prompt}`
          : "Read this screen capture and return the exact JSON solution quickly.",
      });

      // Fast Gemini 4 Hydrogen with ThinkingLevel.LOW + 17s safety deadline
      const timeoutPromise = new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error("Request exceeded 17s fast budget")), 17000)
      );

      const apiPromise = ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: { parts },
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: "application/json",
          responseSchema: solveResponseSchema,
        },
      });

      const response = await Promise.race([apiPromise, timeoutPromise]);
      const rawJson = (response.text ?? "{}").trim();

      let parsed: any = {};
      try {
        parsed = JSON.parse(rawJson);
      } catch {
        parsed = {
          answer: rawJson || "Unable to extract answer.",
          problemSummary: titleHint || "Screen Problem",
          explanation: "",
          confidence: "92%",
          detectedMode: mode,
        };
      }

      const answerText = (parsed.answer || "No answer returned").trim();
      const explanationText = onlyAnswer ? "" : (parsed.explanation || "").trim();
      const fullSolution =
        onlyAnswer || !explanationText
          ? answerText
          : `**${answerText}**\n\n${explanationText}`;

      const latencyMs = Date.now() - startTime;

      // Persist to Memory & DBMS
      dbms.saveSolve({
        signature,
        title: parsed.problemSummary || titleHint || "Screen Capture",
        mode: parsed.detectedMode || mode,
        onlyAnswer,
        answer: answerText,
        explanation: explanationText,
        confidence: parsed.confidence || "98%",
        latencyMs,
        memoryTags: Array.isArray(parsed.memoryTags) ? parsed.memoryTags : [],
        binaryTree: parsed.binaryTree?.root ? parsed.binaryTree : null,
        decisionTree: parsed.decisionTree?.root ? parsed.decisionTree : null,
      });

      res.json({
        success: true,
        answer: answerText,
        solution: fullSolution,
        explanation: explanationText,
        confidence: parsed.confidence || "98%",
        latencyMs,
        cacheHit: false,
        memoryUsedCount: recalledMemories.length,
        detectedMode: parsed.detectedMode || mode,
        binaryTree: parsed.binaryTree?.root ? parsed.binaryTree : null,
        decisionTree: parsed.decisionTree?.root ? parsed.decisionTree : null,
        memoryTags: parsed.memoryTags || [],
        timestamp: new Date().toISOString(),
      });
    } catch (err: any) {
      console.error("Error in /api/solve:", err);
      res.status(500).json({
        error: err?.message || "Failed to solve screen problem.",
        latencyMs: Date.now() - startTime,
      });
    }
  });

  // Follow-up chat on captured screenshot context
  app.post("/api/chat-followup", async (req, res) => {
    try {
      const {
        imageBase64,
        previousSolution,
        message,
        chatHistory = [],
        onlyAnswer = false,
      } = req.body;

      if (!message) {
        return res.status(400).json({ error: "Message is required" });
      }

      const ai = getGenAI();
      const parts: any[] = [];

      if (imageBase64) {
        const base64Data = imageBase64.replace(
          /^data:image\/(png|jpeg|jpg|webp);base64,/,
          ""
        );
        const mimeTypeMatch = imageBase64.match(
          /^data:(image\/[a-zA-Z]+);base64,/
        );
        const mimeType = mimeTypeMatch ? mimeTypeMatch[1] : "image/png";
        parts.push({
          inlineData: {
            mimeType,
            data: base64Data,
          },
        });
      }

      const historyContext = chatHistory
        .slice(-6)
        .map(
          (item: any) =>
            `${item.role === "user" ? "User" : "AI"}: ${item.content}`
        )
        .join("\n");

      const promptText = `Previous Answer: ${previousSolution || "N/A"}
History:
${historyContext}
Question: "${message}"
${onlyAnswer ? "Provide ONLY the direct concise answer in 1 sentence." : "Respond concisely and directly."}`;

      parts.push({ text: promptText });

      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: { parts },
        config: {
          systemInstruction:
            "Provide fast, concise, direct answers to follow-up questions.",
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      res.json({
        success: true,
        reply: response.text || "Could not process follow-up.",
      });
    } catch (err: any) {
      console.error("Error in /api/chat-followup:", err);
      res.status(500).json({
        error: err?.message || "Failed to process follow-up chat.",
      });
    }
  });

  // --- Memory & DBMS API Routes ---
  app.get("/api/dbms/overview", (_req, res) => {
    res.json(dbms.getOverview());
  });

  app.get("/api/dbms/query", (req, res) => {
    const table = (req.query.table as "solves" | "memory" | "trees") || "solves";
    const q = (req.query.q as string) || "";
    const mode = (req.query.mode as string) || "";
    res.json({
      table,
      rows: dbms.query(table, q, mode),
    });
  });

  app.post("/api/dbms/memory", (req, res) => {
    const { key, topic, content, weight } = req.body;
    if (!content || !content.trim()) {
      return res.status(400).json({ error: "Memory content is required" });
    }
    const cleanKey =
      (key && key.trim()) ||
      `${(topic || "custom").toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Date.now()}`;
    const entry = dbms.addMemory({
      key: cleanKey,
      topic: topic || "Custom Rule",
      content: content.trim(),
      weight: typeof weight === "number" ? weight : 90,
    });
    res.json({ success: true, entry });
  });

  app.post("/api/dbms/trees", (req, res) => {
    const { name, kind, treeData } = req.body;
    if (!name || !kind || !treeData) {
      return res.status(400).json({ error: "name, kind, and treeData required" });
    }
    const record = dbms.saveTree({ name, kind, treeData });
    res.json({ success: true, record });
  });

  app.delete("/api/dbms/record/:table/:id", (req, res) => {
    const table = req.params.table as "solves" | "memory" | "trees";
    const id = req.params.id;
    const deleted = dbms.deleteRecord(table, id);
    res.json({ success: deleted });
  });

  app.post("/api/dbms/clear", (req, res) => {
    const table = (req.body?.table as "solves" | "memory" | "trees" | "all") || "all";
    dbms.clearTable(table);
    res.json({ success: true });
  });

  // Vite middleware for dev or static server for production
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const candidateDist = process.env.DIST_DIR || __dirname;
    const distPath = fs.existsSync(path.join(candidateDist, "index.html"))
      ? candidateDist
      : path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`ScreenSolve AI server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
