import { useState } from "react";
import { initialMathNodes, parentBoxes, mindMapEdges } from "./data";
import { MathNode } from "./types";
import { MindMapCanvas } from "./components/MindMapCanvas";
import { NodeDetailPanel } from "./components/NodeDetailPanel";
import { Search, Filter, BookOpen, GraduationCap, Award, Compass, Sparkles } from "lucide-react";

export default function App() {
  const [nodes, setNodes] = useState<MathNode[]>(initialMathNodes);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>("MD"); // "MD" selected by default to show nice landing
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [gradeFilter, setGradeFilter] = useState<string>("All");
  const [mảngFilter, setMảngFilter] = useState<string>("All");

  const selectedNode = nodes.find((n) => n.id === selectedNodeId) || null;

  // Handle drag/reposition updates from the canvas
  const handleUpdateNodes = (updatedNodes: MathNode[]) => {
    setNodes(updatedNodes);
  };

  // Reset positions to default data.ts coordinates
  const handleResetLayout = () => {
    setNodes(initialMathNodes);
  };

  // Counting statistics for widgets
  const totalNodes = nodes.length;
  const grade10Count = nodes.filter((n) => n.grade === "10").length;
  const grade11Count = nodes.filter((n) => n.grade === "11").length;
  const grade12Count = nodes.filter((n) => n.grade === "12").length;

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 flex flex-col font-sans antialiased relative selection:bg-blue-100">
      {/* DOT GRID BACKGROUND FOR WHOLE APP */}
      <div className="absolute inset-0 pointer-events-none opacity-30 z-0" style={{ backgroundImage: "radial-gradient(#cbd5e1 1.5px, transparent 1.5px)", backgroundSize: "30px 30px" }}></div>

      {/* Premium Geometric Balance Header Bar */}
      <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-md border-b border-slate-200 px-8 py-5 shadow-sm">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          {/* App Branding & Logo */}
          <div className="flex items-center gap-3.5 self-start md:self-auto">
            <div className="w-9 h-9 bg-blue-600 rounded flex items-center justify-center text-white text-lg font-black font-sans shadow-sm">
              ∑
            </div>
            <div className="text-left">
              <h1 className="text-xl font-black tracking-tight text-slate-800 flex items-center gap-2">
                <span>BẢN ĐỒ TƯ DUY TOÁN HỌC THPT</span>
                <span className="text-[9px] font-black uppercase bg-blue-100 text-blue-800 px-1.5 py-0.5 rounded tracking-normal">
                  GDPT 2018
                </span>
              </h1>
              <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-widest mt-0.5">
                Hệ thống kiến thức Trung học phổ thông (10 • 11 • 12)
              </p>
            </div>
          </div>

          {/* Quick Stats Banner Row */}
          <div className="flex items-center flex-wrap gap-2 md:gap-3 w-full md:w-auto">
            <div className="flex items-center gap-1.5 bg-slate-100 px-3 py-1.5 rounded-full border border-slate-200 shadow-xs">
              <BookOpen className="w-3.5 h-3.5 text-blue-600" />
              <span className="text-xs font-bold text-slate-700">
                {totalNodes} Chủ đề
              </span>
            </div>
            <div className="flex items-center gap-2 px-3 py-1.5 bg-white border border-slate-200 rounded-full shadow-sm">
              <span className="w-2 h-2 rounded-full bg-blue-500" />
              <span className="text-xs font-bold text-slate-700">
                Lớp 10 ({grade10Count})
              </span>
            </div>
            <div className="flex items-center gap-2 px-3 py-1.5 bg-white border border-slate-200 rounded-full shadow-sm">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span className="text-xs font-bold text-slate-700">
                Lớp 11 ({grade11Count})
              </span>
            </div>
            <div className="flex items-center gap-2 px-3 py-1.5 bg-white border border-slate-200 rounded-full shadow-sm">
              <span className="w-2 h-2 rounded-full bg-amber-500" />
              <span className="text-xs font-bold text-slate-700">
                Lớp 12 ({grade12Count})
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Control Panel: Search & Multi-Filters */}
      <section className="bg-white/70 backdrop-blur-xs border-b border-slate-200 py-3.5 px-8 shadow-xs z-10">
        <div className="max-w-7xl mx-auto flex flex-col xl:flex-row items-center gap-4">
          
          {/* Keyword Search Input */}
          <div className="relative w-full xl:w-96">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none text-slate-400">
              <Search className="w-4 h-4" />
            </span>
            <input
              type="text"
              placeholder="Tìm kiếm công thức, chủ đề (ví dụ: Đạo hàm, Vector)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-left font-medium"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-slate-600 text-xs font-bold"
              >
                Xóa
              </button>
            )}
          </div>

          {/* Grade Level Selector */}
          <div className="flex items-center gap-2 self-start xl:self-auto w-full xl:w-auto overflow-x-auto pb-1 xl:pb-0">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1 shrink-0">
              <GraduationCap className="w-3.5 h-3.5 text-slate-500" />
              <span>Khối Lớp:</span>
            </span>
            <div className="flex gap-1.5">
              <button
                onClick={() => setGradeFilter("All")}
                className={`py-1.5 px-3 rounded-xl text-xs font-black transition-all ${
                  gradeFilter === "All"
                    ? "bg-slate-900 text-white shadow-sm"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                Tất cả Lớp
              </button>
              <button
                onClick={() => setGradeFilter("10")}
                className={`py-1.5 px-3 rounded-xl text-xs font-black border transition-all ${
                  gradeFilter === "10"
                    ? "bg-blue-600 border-blue-700 text-white shadow-sm"
                    : "bg-blue-50/50 border-blue-100 text-blue-800 hover:bg-blue-100"
                }`}
              >
                Lớp 10
              </button>
              <button
                onClick={() => setGradeFilter("11")}
                className={`py-1.5 px-3 rounded-xl text-xs font-black border transition-all ${
                  gradeFilter === "11"
                    ? "bg-emerald-600 border-emerald-700 text-white shadow-sm"
                    : "bg-emerald-50/50 border-emerald-100 text-emerald-800 hover:bg-emerald-100"
                }`}
              >
                Lớp 11
              </button>
              <button
                onClick={() => setGradeFilter("12")}
                className={`py-1.5 px-3 rounded-xl text-xs font-black border transition-all ${
                  gradeFilter === "12"
                    ? "bg-amber-600 border-amber-700 text-white shadow-sm"
                    : "bg-amber-50/50 border-amber-100 text-amber-800 hover:bg-amber-100"
                }`}
              >
                Lớp 12
              </button>
            </div>
          </div>

          {/* Math Areas (Mảng Kiến Thức) Selector */}
          <div className="flex items-center gap-2 self-start xl:self-auto w-full xl:w-auto overflow-x-auto pb-1 xl:pb-0">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1 shrink-0">
              <Filter className="w-3.5 h-3.5 text-slate-500" />
              <span>Phân Mảng:</span>
            </span>
            <div className="flex gap-1.5">
              <button
                onClick={() => setMảngFilter("All")}
                className={`py-1.5 px-3 rounded-xl text-xs font-black transition-all ${
                  mảngFilter === "All"
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                Tất cả Mảng
              </button>
              {parentBoxes.map((box) => (
                <button
                  key={box.id}
                  onClick={() => setMảngFilter(box.id)}
                  className={`py-1.5 px-3 rounded-xl text-xs font-black border transition-all whitespace-nowrap ${
                    mảngFilter === box.id
                      ? "bg-slate-800 text-white border-slate-950"
                      : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {box.label.split(":")[1]?.trim() || box.label}
                </button>
              ))}
            </div>
          </div>

        </div>
      </section>

      {/* Main Full-Width Application Workspace Grid */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-0">
        
        {/* Interactive Mind Map Canvas Column */}
        <div className="col-span-1 lg:col-span-8 flex flex-col h-[550px] lg:h-auto min-h-0 gap-4">
          <div className="flex-1 min-h-0">
            <MindMapCanvas
              nodes={nodes}
              edges={mindMapEdges}
              parentBoxes={parentBoxes}
              selectedNodeId={selectedNodeId}
              onSelectNode={setSelectedNodeId}
              onUpdateNodes={handleUpdateNodes}
              onResetLayout={handleResetLayout}
              searchQuery={searchQuery}
              gradeFilter={gradeFilter}
              mảngFilter={mảngFilter}
            />
          </div>

          {/* GEOMETRIC THEME LEGEND */}
          <div className="border-t border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between pt-4 pb-2 gap-3 bg-white/45 p-4 rounded-xl shadow-xs">
            <div className="flex flex-wrap items-center gap-6">
              <div className="flex items-center gap-2">
                <div className="w-3.5 h-3.5 border border-slate-300 rounded bg-white shadow-xs"></div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Chủ đề tiêu chuẩn</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3.5 h-3.5 border-2 border-blue-500 rounded bg-white shadow-xs"></div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Chủ đề trọng tâm (Đại số)</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-8 h-0.5 border-t border-slate-400 border-dashed"></div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Liên kết kiến thức</span>
              </div>
            </div>
            <div className="text-right font-mono text-[10px] text-slate-400 font-semibold uppercase tracking-wider">
              VER. 2026.01 / MATHMAP-THPT
            </div>
          </div>
        </div>

        {/* Selected Math Topic & AI Educational Sidebar Column */}
        <div className="col-span-1 lg:col-span-4 flex flex-col h-auto lg:h-[620px] xl:h-auto min-h-0">
          <NodeDetailPanel
            node={selectedNode}
            onClose={() => setSelectedNodeId(null)}
          />
        </div>

      </main>

      {/* Floating Sparkle banner explaining full capabilities */}
      <footer className="bg-white border-t border-slate-200 py-3.5 px-6 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-blue-600" />
            <span className="font-semibold">Bản Đồ Học Tập Toán Học 3.0</span>
            <span className="text-slate-300">|</span>
            <span>Chương trình Giáo dục phổ thông mới THPT Việt Nam GDPT 2018</span>
          </div>
          <div className="flex items-center gap-1 text-slate-600 font-bold bg-indigo-50 px-3 py-1 rounded-full">
            <Sparkles className="w-3.5 h-3.5 text-indigo-500 animate-pulse" />
            <span>Đã kết nối Trợ lý AI Gemini 3.5 Flash server-side</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
