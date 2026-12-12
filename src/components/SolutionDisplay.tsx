import React, { useState, useEffect } from "react";
import ReactMarkdown from "react-markdown";
import {
  Sparkles,
  Volume2,
  VolumeX,
  Copy,
  Check,
  MessageSquare,
  Send,
  Zap,
} from "lucide-react";
import {
  BinaryTreeData,
  ChatMessage,
  DecisionTreeData,
} from "../types";
import { TreeVisualizer } from "./TreeVisualizer";

interface SolutionDisplayProps {
  answer: string | null;
  solution: string | null;
  explanation?: string;
  confidence: string;
  latencyMs: number | null;
  cacheHit: boolean;
  memoryUsedCount: number;
  onlyAnswer: boolean;
  binaryTree?: BinaryTreeData | null;
  decisionTree?: DecisionTreeData | null;
  isSolving: boolean;
  onFollowUpChat: (msg: string) => Promise<string | void>;
  chatHistory: ChatMessage[];
  onCopyAnswer: (text: string) => void;
}

export const SolutionDisplay: React.FC<SolutionDisplayProps> = ({
  answer,
  solution,
  explanation,
  confidence,
  latencyMs,
  cacheHit,
  memoryUsedCount,
  onlyAnswer,
  binaryTree,
  decisionTree,
  isSolving,
  onFollowUpChat,
  chatHistory,
  onCopyAnswer,
}) => {
  const [copied, setCopied] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [followUpInput, setFollowUpInput] = useState("");
  const [isSendingChat, setIsSendingChat] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);

  useEffect(() => {
    if (!isSolving) {
      setElapsedMs(0);
      return;
    }
    const start = Date.now();
    const timer = setInterval(() => {
      setElapsedMs(Date.now() - start);
    }, 50);
    return () => clearInterval(timer);
  }, [isSolving]);

  const displayOutput = onlyAnswer ? answer || solution : solution || answer;

  const handleToggleSpeak = () => {
    if (!displayOutput) return;
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    } else {
      window.speechSynthesis.cancel();
      const plainText = displayOutput.replace(/[*_#`\-]/g, " ");
      const utterance = new SpeechSynthesisUtterance(plainText);
      utterance.rate = 1.05;
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);
      window.speechSynthesis.speak(utterance);
      setIsSpeaking(true);
    }
  };

  const handleCopy = () => {
    if (!displayOutput) return;
    onCopyAnswer(answer || displayOutput);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!followUpInput.trim() || isSendingChat) return;

    const query = followUpInput.trim();
    setFollowUpInput("");
    setIsSendingChat(true);
    try {
      await onFollowUpChat(query);
    } finally {
      setIsSendingChat(false);
    }
  };

  if (isSolving) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-8 text-center space-y-4">
        <div className="w-11 h-11 rounded-lg bg-indigo-600/20 border border-indigo-500/30 text-indigo-400 flex items-center justify-center mx-auto">
          <Zap className="w-5 h-5" />
        </div>
        <div>
          <h3 className="text-sm font-semibold text-white mb-1">
            Solving in Fast Mode
          </h3>
          <p className="text-xs text-slate-400 font-mono tabular-nums">
            Elapsed: {(elapsedMs / 1000).toFixed(2)}s / 20.00s budget
          </p>
        </div>
        <div className="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden max-w-xs mx-auto">
          <div
            className="bg-indigo-500 h-full transition-all duration-100 rounded-full"
            style={{ width: `${Math.min(100, (elapsedMs / 8000) * 100)}%` }}
          />
        </div>
      </div>
    );
  }

  if (!displayOutput) {
    return (
      <div className="bg-slate-900 border border-dashed border-slate-800 rounded-xl p-10 text-center space-y-2.5">
        <div className="w-10 h-10 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center mx-auto text-indigo-400">
          <Sparkles className="w-5 h-5" />
        </div>
        <p className="text-xs font-semibold text-slate-300">
          Ready for Fast Answer
        </p>
        <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
          Select a sample, capture your screen, or type a problem above. Cached
          memory hits return in milliseconds; new solves target under 20s.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 lg:p-6 space-y-5">
      {/* Solution Header with clean unboxed metadata */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 font-mono tabular-nums">
          <span className="font-semibold text-indigo-400">
            {onlyAnswer ? "Direct Answer" : "Detailed Solution"}
          </span>
          {latencyMs !== null && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-emerald-400 font-semibold">
                {latencyMs < 1000
                  ? `${latencyMs}ms`
                  : `${(latencyMs / 1000).toFixed(2)}s`}
              </span>
            </>
          )}
          <span aria-hidden="true">·</span>
          <span>{confidence}</span>
          {cacheHit && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-indigo-300">Memory Hit</span>
            </>
          )}
          {!cacheHit && memoryUsedCount > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span>{memoryUsedCount} memory rules used</span>
            </>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleToggleSpeak}
            className={`px-3 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 transition-colors ${
              isSpeaking
                ? "bg-indigo-600 text-white border-indigo-500"
                : "bg-slate-950 border-slate-800 text-slate-300 hover:text-white"
            }`}
          >
            {isSpeaking ? (
              <VolumeX className="w-3.5 h-3.5" />
            ) : (
              <Volume2 className="w-3.5 h-3.5 text-indigo-400" />
            )}
            <span className="hidden sm:inline">
              {isSpeaking ? "Stop" : "Speak"}
            </span>
          </button>

          <button
            onClick={handleCopy}
            className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs font-medium text-slate-300 hover:text-white transition-colors flex items-center gap-1.5"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-emerald-400">Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-indigo-400" />
                <span>Copy Answer</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Primary Answer Box */}
      <div className="bg-slate-950 border border-slate-800 rounded-lg p-5 space-y-3">
        <div className="text-base sm:text-lg font-semibold text-white leading-snug break-words">
          {answer || displayOutput}
        </div>

        {!onlyAnswer && explanation && (
          <div className="pt-3 border-t border-slate-800 prose prose-invert prose-sm max-w-none text-slate-300 leading-relaxed">
            <ReactMarkdown>{explanation}</ReactMarkdown>
          </div>
        )}
      </div>

      {/* Interactive Binary Tree or Decision Tree Diagram */}
      {(binaryTree || decisionTree) && (
        <TreeVisualizer binaryTree={binaryTree} decisionTree={decisionTree} />
      )}

      {/* Follow-up Chat */}
      <div className="border-t border-slate-800 pt-4 space-y-3">
        <div className="text-xs font-medium text-slate-400 flex items-center gap-1.5">
          <MessageSquare className="w-3.5 h-3.5 text-indigo-400" />
          <span>Follow-up Question</span>
        </div>

        {chatHistory.length > 0 && (
          <div className="space-y-2 max-h-44 overflow-y-auto p-3 bg-slate-950 rounded-lg border border-slate-800 text-xs">
            {chatHistory.map((item) => (
              <div
                key={item.id}
                className={`p-2.5 rounded-lg max-w-[85%] ${
                  item.role === "user"
                    ? "bg-indigo-950/70 border border-indigo-800/60 text-indigo-100 ml-auto"
                    : "bg-slate-900 border border-slate-800 text-slate-200"
                }`}
              >
                <div className="text-[10px] font-medium text-slate-500 mb-0.5">
                  {item.role === "user" ? "You" : "ScreenSolve"}
                </div>
                <div>{item.content}</div>
              </div>
            ))}
          </div>
        )}

        <form onSubmit={handleSendChat} className="flex items-center gap-2">
          <input
            type="text"
            value={followUpInput}
            onChange={(e) => setFollowUpInput(e.target.value)}
            placeholder="Ask a follow-up question..."
            className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-3.5 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
          />
          <button
            type="submit"
            disabled={!followUpInput.trim() || isSendingChat}
            className="px-4 py-2 rounded-lg bg-indigo-600 text-white font-semibold text-xs hover:bg-indigo-500 transition-colors disabled:opacity-40 flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Ask</span>
          </button>
        </form>
      </div>
    </div>
  );
};
