import React, { useState, useEffect, useCallback } from "react";
import { Header } from "./components/Header";
import { ShortcutBar } from "./components/ShortcutBar";
import { ScreenCaptureArea } from "./components/ScreenCaptureArea";
import { SolutionDisplay } from "./components/SolutionDisplay";
import { FloatingHUDOverlay } from "./components/FloatingHUDOverlay";
import { HistorySidebar } from "./components/HistorySidebar";
import { ShortcutSettingsModal } from "./components/ShortcutSettingsModal";
import { TreeAndDecisionLab } from "./components/TreeAndDecisionLab";
import { MemoryDbmsConsole } from "./components/MemoryDbmsConsole";
import { StealthCover } from "./components/StealthCover";
import {
  SolverMode,
  WorkspaceTab,
  ShortcutSettings,
  SampleScenario,
  HistoryItem,
  ChatMessage,
  BinaryTreeData,
  DecisionTreeData,
  SolveResponse,
} from "./types";
import {
  generateScenarioCanvasDataUrl,
  compressImageForFastSolve,
} from "./utils/canvasHelpers";

export default function App() {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>("solver");
  const [solverMode, setSolverMode] = useState<SolverMode>("auto");
  const [shortcutSettings, setShortcutSettings] = useState<ShortcutSettings>({
    primaryKey: "s",
    modifier: "alt",
    hideKey: "h",
    hideModifier: "alt",
    stealthCoverMode: "notes",
    autoSpeak: false,
    autoSnapInterval: 0,
    copyAnswerOnSolve: true,
    onlyAnswer: true,
    activeMode: "auto",
  });

  const [samples, setSamples] = useState<SampleScenario[]>([]);
  const [selectedSampleId, setSelectedSampleId] = useState<string | null>(null);
  const [currentImageDataUrl, setCurrentImageDataUrl] = useState<string | null>(
    null
  );
  const [quickPrompt, setQuickPrompt] = useState("");

  const [stream, setStream] = useState<MediaStream | null>(null);
  const [isSolving, setIsSolving] = useState(false);

  const [answer, setAnswer] = useState<string | null>(null);
  const [solution, setSolution] = useState<string | null>(null);
  const [explanation, setExplanation] = useState<string>("");
  const [confidence, setConfidence] = useState<string>("98%");
  const [latencyMs, setLatencyMs] = useState<number | null>(null);
  const [cacheHit, setCacheHit] = useState<boolean>(false);
  const [memoryUsedCount, setMemoryUsedCount] = useState<number>(0);
  const [binaryTree, setBinaryTree] = useState<BinaryTreeData | null>(null);
  const [decisionTree, setDecisionTree] = useState<DecisionTreeData | null>(
    null
  );

  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [history, setHistory] = useState<HistoryItem[]>([]);

  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isFloatingHudActive, setIsFloatingHudActive] = useState(false);
  const [isStealthHidden, setIsStealthHidden] = useState(false);
  const [dbmsRefreshSignal, setDbmsRefreshSignal] = useState(0);

  // Load Sample Scenarios on Mount
  useEffect(() => {
    fetch("/api/sample-scenarios")
      .then((res) => res.json())
      .then((data: SampleScenario[]) => {
        if (Array.isArray(data) && data.length > 0) {
          setSamples(data);
          const initial = data[0];
          setSelectedSampleId(initial.id);
          if (initial.recommendedMode) {
            setSolverMode(initial.recommendedMode);
          }
          const dataUrl = generateScenarioCanvasDataUrl(
            initial.title,
            initial.category,
            initial.problemText,
            initial.imageBgColor,
            initial.imageTextColor
          );
          setCurrentImageDataUrl(dataUrl);
        }
      })
      .catch((err) => {
        console.error("Failed to load sample scenarios", err);
      });
  }, []);

  // Load persisted History from DBMS on mount
  useEffect(() => {
    fetch("/api/dbms/overview")
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data?.solves)) {
          const loaded: HistoryItem[] = data.solves
            .slice(0, 30)
            .map((s: any) => ({
              id: s.id,
              title: s.title,
              timestamp: s.createdAt,
              mode: (s.mode || "auto") as SolverMode,
              onlyAnswer: Boolean(s.onlyAnswer),
              imageBase64: "",
              answer: s.answer,
              solution: s.answer,
              confidence: s.confidence || "98%",
              latencyMs: s.latencyMs,
              binaryTree: s.binaryTree || null,
              decisionTree: s.decisionTree || null,
            }));
          setHistory(loaded);
        }
      })
      .catch(() => {});
  }, []);

  // Mask browser document title while Stealth Cover is active
  useEffect(() => {
    if (isStealthHidden) {
      document.title =
        shortcutSettings.stealthCoverMode === "notes"
          ? "Meeting Notes"
          : "New Tab";
    } else {
      document.title = "ScreenSolve AI";
    }
  }, [isStealthHidden, shortcutSettings.stealthCoverMode]);

  const handleToggleQuickHide = useCallback(async () => {
    if (window.electronAPI?.isElectron) {
      await window.electronAPI.toggleHide();
      return;
    }
    setIsStealthHidden((prev) => !prev);
  }, []);

  const handleSelectSample = (sample: SampleScenario) => {
    setSelectedSampleId(sample.id);
    if (sample.recommendedMode) {
      setSolverMode(sample.recommendedMode);
    }
    const dataUrl = generateScenarioCanvasDataUrl(
      sample.title,
      sample.category,
      sample.problemText,
      sample.imageBgColor,
      sample.imageTextColor
    );
    setCurrentImageDataUrl(dataUrl);
    setAnswer(null);
    setSolution(null);
    setExplanation("");
    setBinaryTree(null);
    setDecisionTree(null);
    setChatHistory([]);
  };

  const handleStartDisplayStream = async () => {
    try {
      const displayStream = await navigator.mediaDevices.getDisplayMedia({
        video: { cursor: "always" } as any,
        audio: false,
      });
      setStream(displayStream);
      displayStream.getVideoTracks()[0].onended = () => {
        setStream(null);
      };
    } catch (err) {
      console.error("Screen share cancelled or failed:", err);
    }
  };

  const handleStopDisplayStream = () => {
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      setStream(null);
    }
  };

  // Fast Solve Action (< 20s budget, < 5ms on Memory hit)
  const handleSolveScreen = useCallback(async () => {
    let imageToProcess = currentImageDataUrl;

    if (stream) {
      const video = document.querySelector("video");
      if (video) {
        const canvas = document.createElement("canvas");
        canvas.width = Math.min(video.videoWidth || 1280, 1280);
        canvas.height = Math.round(
          ((video.videoHeight || 720) / (video.videoWidth || 1280)) *
            canvas.width
        );
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          imageToProcess = canvas.toDataURL("image/jpeg", 0.82);
          setCurrentImageDataUrl(imageToProcess);
        }
      }
    }

    if (!imageToProcess && !quickPrompt.trim()) return;

    setActiveTab("solver");
    setIsSolving(true);
    setAnswer(null);
    setSolution(null);
    setExplanation("");
    setBinaryTree(null);
    setDecisionTree(null);

    const clientStart = Date.now();
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 19000);

    try {
      const compressedImage = imageToProcess
        ? await compressImageForFastSolve(imageToProcess, 1024, 0.82)
        : "";

      const selectedSample = samples.find((s) => s.id === selectedSampleId);

      const res = await fetch("/api/solve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          imageBase64: compressedImage,
          mode: solverMode,
          onlyAnswer: shortcutSettings.onlyAnswer,
          prompt: quickPrompt.trim(),
          titleHint: selectedSample?.title || "",
        }),
      });

      const data: SolveResponse = await res.json();
      if (data.success && (data.answer || data.solution)) {
        const finalAnswer = data.answer || data.solution;
        const measuredLatency =
          typeof data.latencyMs === "number"
            ? data.latencyMs
            : Date.now() - clientStart;

        setAnswer(finalAnswer);
        setSolution(data.solution || finalAnswer);
        setExplanation(data.explanation || "");
        setConfidence(data.confidence || "98%");
        setLatencyMs(measuredLatency);
        setCacheHit(Boolean(data.cacheHit));
        setMemoryUsedCount(data.memoryUsedCount || 0);
        setBinaryTree(data.binaryTree || null);
        setDecisionTree(data.decisionTree || null);

        if (shortcutSettings.copyAnswerOnSolve) {
          navigator.clipboard.writeText(finalAnswer).catch(() => {});
        }

        if (shortcutSettings.autoSpeak) {
          const utterance = new SpeechSynthesisUtterance(
            finalAnswer.replace(/[*_#`\-]/g, " ")
          );
          window.speechSynthesis.speak(utterance);
        }

        const newHistoryItem: HistoryItem = {
          id: Date.now().toString(),
          title:
            selectedSample?.title ||
            (quickPrompt.trim()
              ? quickPrompt.trim().slice(0, 42)
              : "Screen Capture " + new Date().toLocaleTimeString()),
          timestamp: new Date().toISOString(),
          mode: solverMode,
          onlyAnswer: shortcutSettings.onlyAnswer,
          imageBase64: compressedImage,
          answer: finalAnswer,
          solution: data.solution || finalAnswer,
          confidence: data.confidence || "98%",
          latencyMs: measuredLatency,
          cacheHit: data.cacheHit,
          binaryTree: data.binaryTree || null,
          decisionTree: data.decisionTree || null,
        };
        setHistory((prev) => [newHistoryItem, ...prev]);
        setDbmsRefreshSignal((n) => n + 1);
      } else {
        setAnswer("Error: " + (data.error || "Could not solve problem."));
        setSolution("Error: " + (data.error || "Could not solve problem."));
      }
    } catch (err: any) {
      const msg =
        err?.name === "AbortError"
          ? "Solve timed out at 19s limit. Try Only Answer mode or crop closer."
          : "Failed to connect to solver server.";
      setAnswer(msg);
      setSolution(msg);
    } finally {
      clearTimeout(timeoutId);
      setIsSolving(false);
    }
  }, [
    currentImageDataUrl,
    quickPrompt,
    stream,
    solverMode,
    shortcutSettings,
    selectedSampleId,
    samples,
  ]);

  // Listen for Electron global solve hotkey
  useEffect(() => {
    if (!window.electronAPI?.onGlobalSolve) return;
    const unsubscribe = window.electronAPI.onGlobalSolve(() => {
      handleSolveScreen();
    });
    return unsubscribe;
  }, [handleSolveScreen]);

  // Global Hotkey Listener (Solve + Quick-Hide)
  useEffect(() => {
    const matchesCombo = (
      e: KeyboardEvent,
      modifier: ShortcutSettings["modifier"],
      key: string
    ) => {
      const targetKey = key.toLowerCase();
      const pressedKey = e.key.toLowerCase();
      let modOk = false;
      if (modifier === "alt" && e.altKey) modOk = true;
      else if (
        modifier === "cmd_shift" &&
        (e.metaKey || e.ctrlKey) &&
        e.shiftKey
      )
        modOk = true;
      else if (modifier === "ctrl" && e.ctrlKey) modOk = true;
      else if (modifier === "none") modOk = true;

      const keyOk =
        pressedKey === targetKey ||
        (targetKey === "space" && e.code === "Space");
      return modOk && keyOk;
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        matchesCombo(e, shortcutSettings.hideModifier, shortcutSettings.hideKey)
      ) {
        e.preventDefault();
        handleToggleQuickHide();
        return;
      }

      if (
        !isStealthHidden &&
        matchesCombo(e, shortcutSettings.modifier, shortcutSettings.primaryKey)
      ) {
        e.preventDefault();
        handleSolveScreen();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    shortcutSettings,
    handleSolveScreen,
    handleToggleQuickHide,
    isStealthHidden,
  ]);

  const handleFollowUpChat = async (messageText: string) => {
    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: "user",
      content: messageText,
      timestamp: new Date().toISOString(),
    };
    setChatHistory((prev) => [...prev, userMsg]);

    try {
      const res = await fetch("/api/chat-followup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageBase64: currentImageDataUrl,
          previousSolution: solution || answer,
          message: messageText,
          chatHistory,
          onlyAnswer: shortcutSettings.onlyAnswer,
        }),
      });

      const data = await res.json();
      if (data.reply) {
        const aiMsg: ChatMessage = {
          id: (Date.now() + 1).toString(),
          role: "assistant",
          content: data.reply,
          timestamp: new Date().toISOString(),
        };
        setChatHistory((prev) => [...prev, aiMsg]);
      }
    } catch (err) {
      console.error("Follow-up chat error", err);
    }
  };

  const handleSelectHistoryItem = (item: HistoryItem) => {
    if (item.imageBase64) {
      setCurrentImageDataUrl(item.imageBase64);
    }
    setAnswer(item.answer || item.solution);
    setSolution(item.solution);
    setConfidence(item.confidence);
    setSolverMode(item.mode);
    setLatencyMs(item.latencyMs ?? null);
    setBinaryTree(item.binaryTree || null);
    setDecisionTree(item.decisionTree || null);
    setActiveTab("solver");
  };

  const handleToggleBookmark = (id: string) => {
    setHistory((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, bookmarked: !item.bookmarked } : item
      )
    );
  };

  const hideHotkeyLabel = `${
    shortcutSettings.hideModifier === "alt"
      ? "Alt+"
      : shortcutSettings.hideModifier === "cmd_shift"
      ? "⌘+Shift+"
      : shortcutSettings.hideModifier === "ctrl"
      ? "Ctrl+"
      : ""
  }${shortcutSettings.hideKey.toUpperCase()}`;

  if (isStealthHidden) {
    return (
      <StealthCover
        mode={shortcutSettings.stealthCoverMode}
        hotkeyLabel={hideHotkeyLabel}
        onRestore={() => setIsStealthHidden(false)}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-indigo-500 selection:text-white">
      <Header
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onToggleHistory={() => setIsHistoryOpen(true)}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onTriggerSolve={handleSolveScreen}
        isSolving={isSolving}
        historyCount={history.length}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto p-4 lg:p-8 space-y-6">
        {activeTab === "solver" && (
          <>
            <ShortcutBar
              settings={shortcutSettings}
              mode={solverMode}
              onModeChange={setSolverMode}
              onlyAnswer={shortcutSettings.onlyAnswer}
              onToggleOnlyAnswer={(val) =>
                setShortcutSettings((prev) => ({ ...prev, onlyAnswer: val }))
              }
              quickPrompt={quickPrompt}
              onQuickPromptChange={setQuickPrompt}
              onTriggerCapture={handleSolveScreen}
              onSelectScreenStream={handleStartDisplayStream}
              isStreamActive={!!stream}
              isSolving={isSolving}
              isFloatingHudActive={isFloatingHudActive}
              onToggleFloatingHud={() =>
                setIsFloatingHudActive(!isFloatingHudActive)
              }
              onTriggerQuickHide={handleToggleQuickHide}
            />

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
              <ScreenCaptureArea
                currentImageDataUrl={currentImageDataUrl}
                onImageDataUrlChange={(url) => {
                  setCurrentImageDataUrl(url);
                  setSelectedSampleId(null);
                }}
                samples={samples}
                selectedSampleId={selectedSampleId}
                onSelectSample={handleSelectSample}
                stream={stream}
                onStartDisplayStream={handleStartDisplayStream}
                onStopDisplayStream={handleStopDisplayStream}
                isSolving={isSolving}
              />

              <SolutionDisplay
                answer={answer}
                solution={solution}
                explanation={explanation}
                confidence={confidence}
                latencyMs={latencyMs}
                cacheHit={cacheHit}
                memoryUsedCount={memoryUsedCount}
                onlyAnswer={shortcutSettings.onlyAnswer}
                binaryTree={binaryTree}
                decisionTree={decisionTree}
                isSolving={isSolving}
                onFollowUpChat={handleFollowUpChat}
                chatHistory={chatHistory}
                onCopyAnswer={(text) => navigator.clipboard.writeText(text)}
              />
            </div>
          </>
        )}

        {activeTab === "trees" && (
          <TreeAndDecisionLab
            onTreeSaved={() => setDbmsRefreshSignal((n) => n + 1)}
          />
        )}

        {activeTab === "dbms" && (
          <MemoryDbmsConsole
            refreshSignal={dbmsRefreshSignal}
            onLoadSolve={(row) => {
              setAnswer(row.answer);
              setSolution(
                row.explanation
                  ? `**${row.answer}**\n\n${row.explanation}`
                  : row.answer
              );
              setExplanation(row.explanation || "");
              setBinaryTree(row.binaryTree || null);
              setDecisionTree(row.decisionTree || null);
              setActiveTab("solver");
            }}
          />
        )}
      </main>

      {isFloatingHudActive && (
        <FloatingHUDOverlay
          settings={shortcutSettings}
          onTriggerSnap={handleSolveScreen}
          answer={answer}
          latencyMs={latencyMs}
          isSolving={isSolving}
          onClose={() => setIsFloatingHudActive(false)}
        />
      )}

      <HistorySidebar
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
        history={history}
        onSelectHistoryItem={handleSelectHistoryItem}
        onToggleBookmark={handleToggleBookmark}
        onClearHistory={() => setHistory([])}
      />

      <ShortcutSettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        settings={shortcutSettings}
        onSaveSettings={setShortcutSettings}
      />
    </div>
  );
}
