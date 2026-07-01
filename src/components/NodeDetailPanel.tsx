import React, { useState, useEffect } from "react";
import { MathNode } from "../types";
import { BookOpen, HelpCircle, Lightbulb, Sparkles, AlertCircle, Copy, Check, ChevronRight, GraduationCap } from "lucide-react";

interface NodeDetailPanelProps {
  node: MathNode | null;
  onClose: () => void;
}

export const NodeDetailPanel: React.FC<NodeDetailPanelProps> = ({ node, onClose }) => {
  const [aiTab, setAiTab] = useState<"explain" | "quiz" | "applications">("explain");
  const [aiContent, setAiContent] = useState<string>("");
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>("");
  const [copiedFormula, setCopiedFormula] = useState<string | null>(null);

  // Cached results for individual nodes & tabs to save token bandwidth and speed up clicks
  const [cache, setCache] = useState<Record<string, string>>({});

  // Reset tab and content when node changes
  useEffect(() => {
    if (node) {
      setAiTab("explain");
      const cacheKey = `${node.id}-explain`;
      if (cache[cacheKey]) {
        setAiContent(cache[cacheKey]);
        setError("");
      } else {
        setAiContent("");
        setError("");
      }
    }
  }, [node]);

  if (!node) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-center p-8 bg-white border border-slate-200 rounded-2xl shadow-sm">
        <GraduationCap className="w-16 h-16 text-slate-300 mb-4 animate-pulse" />
        <h3 className="text-base font-bold text-slate-700">Chưa chọn khối kiến thức nào</h3>
        <p className="text-xs text-slate-500 max-w-[260px] mt-2 leading-relaxed">
          Hãy bấm vào một khối bất kỳ trên sơ đồ để xem các công thức cốt lõi, danh sách khái niệm và kích hoạt Trợ lý ảo học tập AI.
        </p>
      </div>
    );
  }

  // Trigger Gemini API Proxy Call
  const fetchAiSupport = async (tabType: "explain" | "quiz" | "applications") => {
    const cacheKey = `${node.id}-${tabType}`;
    if (cache[cacheKey]) {
      setAiContent(cache[cacheKey]);
      setAiTab(tabType);
      setError("");
      return;
    }

    setIsLoading(true);
    setError("");
    setAiContent("");
    setAiTab(tabType);

    try {
      const response = await fetch("/api/ai/explain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: node.label,
          grade: node.grade,
          type: tabType,
        }),
      });

      const data = await response.json();
      if (response.ok && data.result) {
        setAiContent(data.result);
        setCache((prev) => ({ ...prev, [cacheKey]: data.result }));
      } else {
        setError(data.error || "Không thể kết nối đến máy chủ AI.");
      }
    } catch (err: any) {
      console.error(err);
      setError("Đã xảy ra lỗi hệ thống khi kết nối đến Trợ lý AI.");
    } finally {
      setIsLoading(false);
    }
  };

  // Run automatically if user selects a node and tab doesn't have content
  const handleTabChange = (tab: "explain" | "quiz" | "applications") => {
    fetchAiSupport(tab);
  };

  // Copy formula helper
  const handleCopyFormula = (formula: string) => {
    navigator.clipboard.writeText(formula);
    setCopiedFormula(formula);
    setTimeout(() => setCopiedFormula(null), 2000);
  };

  // Helper bold string parser for custom markdown renderer
  const parseBoldText = (text: string) => {
    const parts = text.split("**");
    return parts.map((part, i) => {
      if (i % 2 === 1) {
        return (
          <strong key={i} className="font-extrabold text-slate-900 bg-amber-50/70 px-0.5 rounded">
            {part}
          </strong>
        );
      }
      return part;
    });
  };

  // Simple, highly robust HTML Markdown Renderer for Vietnam math context
  const renderMarkdown = (text: string) => {
    if (!text) return null;
    const lines = text.split("\n");
    let inList = false;

    return lines.map((line, idx) => {
      // Heading level 3: ###
      if (line.startsWith("### ")) {
        return (
          <h4
            key={idx}
            className="text-sm font-black text-slate-800 mt-5 mb-2.5 flex items-center gap-1.5 border-l-4 border-blue-500 pl-2"
          >
            {line.replace("### ", "")}
          </h4>
        );
      }
      // Heading level 2: ##
      if (line.startsWith("## ")) {
        return (
          <h3
            key={idx}
            className="text-base font-black text-slate-900 mt-6 mb-3 flex items-center gap-2 border-l-4 border-emerald-500 pl-2.5"
          >
            {line.replace("## ", "")}
          </h3>
        );
      }
      // Heading level 1: #
      if (line.startsWith("# ")) {
        return (
          <h2 key={idx} className="text-lg font-black text-slate-900 mt-7 mb-4">
            {line.replace("# ", "")}
          </h2>
        );
      }

      // Bullets list items
      if (line.trim().startsWith("- ") || line.trim().startsWith("* ")) {
        const cleanText = line.trim().replace(/^[\-\*]\s+/, "");
        return (
          <div key={idx} className="flex items-start gap-1.5 ml-1 mb-2 leading-relaxed">
            <ChevronRight className="w-3.5 h-3.5 text-blue-500 mt-1 shrink-0" />
            <span className="text-xs text-slate-600">{parseBoldText(cleanText)}</span>
          </div>
        );
      }

      // Ordered list items: 1.
      const numMatch = line.trim().match(/^(\d+)\.\s+(.*)/);
      if (numMatch) {
        return (
          <div key={idx} className="flex items-start gap-2 ml-1 mb-2.5 leading-relaxed">
            <span className="text-xs font-bold text-emerald-600 bg-emerald-50 w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5">
              {numMatch[1]}
            </span>
            <span className="text-xs text-slate-600">{parseBoldText(numMatch[2])}</span>
          </div>
        );
      }

      // Math/Code blocks wrapper
      if (line.startsWith("```")) {
        return null;
      }

      // Empty spacing
      if (line.trim() === "") {
        return <div key={idx} className="h-1.5" />;
      }

      // Standard text line
      return (
        <p key={idx} className="text-xs text-slate-600 leading-relaxed mb-2.5 text-justify">
          {parseBoldText(line)}
        </p>
      );
    });
  };

  return (
    <div className="h-full flex flex-col bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden text-left">
      {/* Dynamic Header based on grade color */}
      <div
        className={`p-5 text-white ${
          node.grade === "10"
            ? "bg-gradient-to-r from-blue-600 to-sky-500"
            : node.grade === "11"
            ? "bg-gradient-to-r from-emerald-600 to-teal-500"
            : "bg-gradient-to-r from-purple-600 to-indigo-500"
        } transition-all duration-300 relative`}
      >
        <div className="absolute top-4 right-4 bg-white/15 backdrop-blur-sm border border-white/25 rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider">
          Lớp {node.grade}
        </div>

        <h3 className="text-lg font-black tracking-tight">{node.label}</h3>
        <p className="text-[11px] text-white/80 font-medium mt-1 uppercase tracking-wide font-mono">
          {node.chapter}
        </p>
      </div>

      {/* Main content viewport */}
      <div className="flex-1 overflow-y-auto p-5 space-y-6">
        {/* Module Description */}
        <div className="space-y-1.5">
          <h4 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
            Tóm tắt tổng quan
          </h4>
          <p className="text-xs text-slate-600 leading-relaxed text-justify bg-slate-50 border border-slate-100 p-3.5 rounded-xl">
            {node.description}
          </p>
        </div>

        {/* Formulas Block */}
        <div className="space-y-2.5">
          <h4 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
            Công thức cốt lõi
          </h4>
          <div className="grid grid-cols-1 gap-2">
            {node.formulas.map((formula, idx) => (
              <div
                key={idx}
                className="group relative flex items-center justify-between p-3 bg-slate-50 hover:bg-slate-100/70 border border-slate-200 rounded-xl transition-colors cursor-pointer"
                onClick={() => handleCopyFormula(formula)}
              >
                <code className="text-xs font-mono font-bold text-slate-800 break-words max-w-[85%] text-left">
                  {formula}
                </code>
                <button
                  className="p-1 hover:bg-white rounded-lg text-slate-400 hover:text-slate-600 transition-all opacity-0 group-hover:opacity-100"
                  title="Sao chép công thức"
                >
                  {copiedFormula === formula ? (
                    <Check className="w-3.5 h-3.5 text-green-500" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Core Concepts */}
        <div className="space-y-2.5">
          <h4 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
            Khái niệm cần nhớ
          </h4>
          <div className="space-y-2">
            {node.concepts.map((concept, idx) => (
              <div
                key={idx}
                className="flex items-start gap-2.5 p-2.5 hover:bg-slate-50 rounded-lg transition-colors border border-transparent hover:border-slate-100"
              >
                <div className="w-4 h-4 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5">
                  <Check className="w-2.5 h-2.5 font-bold" />
                </div>
                <span className="text-xs text-slate-600 leading-tight text-left">{concept}</span>
              </div>
            ))}
          </div>
        </div>

        {/* AI Educational Sandbox section */}
        <div className="pt-4 border-t border-slate-150 space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-indigo-500 animate-spin" />
              <span>Góc Học Tập AI Thông Minh</span>
            </h4>
            <span className="text-[9px] text-slate-400 font-semibold bg-indigo-50 text-indigo-700 px-1.5 py-0.5 rounded-full">
              Gemini 3.5 Flash
            </span>
          </div>

          {/* Interactive AI Tabs */}
          <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-xl">
            <button
              onClick={() => handleTabChange("explain")}
              className={`flex flex-col sm:flex-row items-center justify-center gap-1.5 py-2 px-1 rounded-lg text-xs font-bold transition-all ${
                aiTab === "explain"
                  ? "bg-white text-blue-600 shadow-sm"
                  : "text-slate-600 hover:bg-white/50"
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Bài Giảng</span>
              <span className="sm:hidden">Bài Học</span>
            </button>

            <button
              onClick={() => handleTabChange("quiz")}
              className={`flex flex-col sm:flex-row items-center justify-center gap-1.5 py-2 px-1 rounded-lg text-xs font-bold transition-all ${
                aiTab === "quiz"
                  ? "bg-white text-emerald-600 shadow-sm"
                  : "text-slate-600 hover:bg-white/50"
              }`}
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Trắc Nghiệm</span>
              <span className="sm:hidden">Luyện Tập</span>
            </button>

            <button
              onClick={() => handleTabChange("applications")}
              className={`flex flex-col sm:flex-row items-center justify-center gap-1.5 py-2 px-1 rounded-lg text-xs font-bold transition-all ${
                aiTab === "applications"
                  ? "bg-white text-purple-600 shadow-sm"
                  : "text-slate-600 hover:bg-white/50"
              }`}
            >
              <Lightbulb className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Ứng Dụng</span>
              <span className="sm:hidden">Thực Tế</span>
            </button>
          </div>

          {/* Trigger Lecture Button on startup */}
          {!aiContent && !isLoading && !error && (
            <button
              onClick={() => fetchAiSupport("explain")}
              className="w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 mt-2"
            >
              <Sparkles className="w-4 h-4" />
              <span>Bắt đầu Bài Học Thú Vị với Trợ lý AI</span>
            </button>
          )}

          {/* AI Output Content box */}
          <div className="relative min-h-[140px] bg-slate-50/50 border border-slate-150 rounded-xl p-4 overflow-hidden">
            {isLoading && (
              <div className="absolute inset-0 bg-white/75 backdrop-blur-sm flex flex-col items-center justify-center gap-2">
                <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
                <span className="text-[10px] text-slate-500 font-black tracking-wider uppercase animate-pulse">
                  Trí tuệ nhân tạo đang biên soạn...
                </span>
              </div>
            )}

            {error && (
              <div className="p-3 bg-red-50 text-red-800 border border-red-200 rounded-xl flex items-start gap-2 text-xs">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Không thể tải nội dung AI</p>
                  <p className="text-[10px] text-red-600 mt-1">{error}</p>
                </div>
              </div>
            )}

            {aiContent && !isLoading && !error && (
              <div className="space-y-1.5 animate-fadeIn">
                {renderMarkdown(aiContent)}
              </div>
            )}

            {!aiContent && !isLoading && !error && (
              <div className="h-[120px] flex items-center justify-center text-center text-slate-400 text-[11px] italic">
                Bấm nút ở trên để xem bài giảng tự động giải thích chi tiết, bài tập trắc nghiệm tự luyện hoặc khám phá ứng dụng thực tiễn của chủ đề này.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
