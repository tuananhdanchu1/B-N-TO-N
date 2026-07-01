import React, { useState, useRef, useEffect } from "react";
import { MathNode, ParentBox, MindMapEdge } from "../types";
import { ZoomIn, ZoomOut, Maximize, RotateCcw, GripHorizontal, MousePointer } from "lucide-react";

interface MindMapCanvasProps {
  nodes: MathNode[];
  edges: MindMapEdge[];
  parentBoxes: ParentBox[];
  selectedNodeId: string | null;
  onSelectNode: (nodeId: string) => void;
  onUpdateNodes: (nodes: MathNode[]) => void;
  onResetLayout: () => void;
  searchQuery: string;
  gradeFilter: string;
  mảngFilter: string;
}

export const MindMapCanvas: React.FC<MindMapCanvasProps> = ({
  nodes,
  edges,
  parentBoxes,
  selectedNodeId,
  onSelectNode,
  onUpdateNodes,
  onResetLayout,
  searchQuery,
  gradeFilter,
  mảngFilter,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState<number>(0.85);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 40, y: 30 });
  const [isPanning, setIsPanning] = useState<boolean>(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [activeDragNodeId, setActiveDragNodeId] = useState<string | null>(null);
  const [nodeDragOffset, setNodeDragOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);

  // Clear dragging state on mouse up
  useEffect(() => {
    const handleMouseUp = () => {
      setIsPanning(false);
      setActiveDragNodeId(null);
    };
    window.addEventListener("mouseup", handleMouseUp);
    return () => window.removeEventListener("mouseup", handleMouseUp);
  }, []);

  // Pan canvas on drag
  const handleMouseDown = (e: React.MouseEvent) => {
    // Only pan if we click directly on the canvas background or parents
    const target = e.target as HTMLElement;
    if (
      target.id === "canvas-bg" ||
      target.id === "svg-overlay" ||
      target.classList.contains("parent-box-bg")
    ) {
      setIsPanning(true);
      setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isPanning) {
      setPan({
        x: e.clientX - dragStart.x,
        y: e.clientY - dragStart.y,
      });
    } else if (activeDragNodeId) {
      // Move dragged node inside coordinates (adjusted for zoom)
      const rect = containerRef.current?.getBoundingClientRect();
      if (rect) {
        // Calculate new X & Y in canvas space
        const mouseXCanvas = (e.clientX - rect.left - pan.x) / zoom;
        const mouseYCanvas = (e.clientY - rect.top - pan.y) / zoom;

        const updatedNodes = nodes.map((node) => {
          if (node.id === activeDragNodeId) {
            return {
              ...node,
              x: Math.max(10, Math.min(1800, mouseXCanvas - nodeDragOffset.x)),
              y: Math.max(10, Math.min(1200, mouseYCanvas - nodeDragOffset.y)),
            };
          }
          return node;
        });
        onUpdateNodes(updatedNodes);
      }
    }
  };

  // Node Drag Initiation
  const handleNodeDragStart = (e: React.MouseEvent, node: MathNode) => {
    e.stopPropagation(); // Stop background panning
    setActiveDragNodeId(node.id);
    onSelectNode(node.id);

    const rect = containerRef.current?.getBoundingClientRect();
    if (rect) {
      const mouseXCanvas = (e.clientX - rect.left - pan.x) / zoom;
      const mouseYCanvas = (e.clientY - rect.top - pan.y) / zoom;
      setNodeDragOffset({
        x: mouseXCanvas - node.x,
        y: mouseYCanvas - node.y,
      });
    }
  };

  // Mouse wheel to zoom
  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const zoomIntensity = 0.05;
    const nextZoom = e.deltaY < 0 ? zoom + zoomIntensity : zoom - zoomIntensity;
    setZoom(Math.max(0.3, Math.min(2.0, nextZoom)));
  };

  // Zoom control utility
  const handleZoomIn = () => setZoom((prev) => Math.min(2.0, prev + 0.1));
  const handleZoomOut = () => setZoom((prev) => Math.max(0.3, prev - 0.1));
  const handleZoomReset = () => {
    setZoom(0.85);
    setPan({ x: 40, y: 30 });
  };

  // Check if a node matches search and filter criteria
  const isNodeVisible = (node: MathNode) => {
    if (gradeFilter !== "All" && node.grade !== gradeFilter) return false;
    if (mảngFilter !== "All" && node.parent !== mảngFilter) return false;
    if (searchQuery.trim() !== "") {
      const query = searchQuery.toLowerCase();
      const labelMatch = node.label.toLowerCase().includes(query);
      const descMatch = node.description.toLowerCase().includes(query);
      const conceptMatch = node.concepts.some((c) => c.toLowerCase().includes(query));
      return labelMatch || descMatch || conceptMatch;
    }
    return true;
  };

  // Anchor points generator for SVG Paths (connect on closest sides)
  const getAnchors = (s: MathNode, t: MathNode) => {
    const nodeW = 190;
    const nodeH = 76;
    const scX = s.x + nodeW / 2;
    const scY = s.y + nodeH / 2;
    const tcX = t.x + nodeW / 2;
    const tcY = t.y + nodeH / 2;

    let sx = scX, sy = scY;
    let tx = tcX, ty = tcY;

    const dx = tcX - scX;
    const dy = tcY - scY;

    if (Math.abs(dx) > Math.abs(dy)) {
      if (dx > 0) {
        sx = s.x + nodeW;
        sy = scY;
        tx = t.x;
        ty = tcY;
      } else {
        sx = s.x;
        sy = scY;
        tx = t.x + nodeW;
        ty = tcY;
      }
    } else {
      if (dy > 0) {
        sx = scX;
        sy = s.y + nodeH;
        tx = tcX;
        ty = t.y;
      } else {
        sx = scX;
        sy = s.y;
        tx = tcX;
        ty = t.y + nodeH;
      }
    }

    return { sx, sy, tx, ty };
  };

  // Helper colors for grade pills matching the exact theme
  const getGradePillClasses = (grade: "10" | "11" | "12") => {
    switch (grade) {
      case "10":
        return "bg-blue-50 text-blue-500 border-blue-200";
      case "11":
        return "bg-emerald-50 text-emerald-600 border-emerald-200";
      case "12":
        return "bg-amber-50 text-amber-600 border-amber-200";
    }
  };

  // Helper color indicators for nodes to match the theme
  const getNodeBorderColor = (parentId: string, isSelected: boolean, isMatch: boolean) => {
    if (!isMatch) return "border-slate-100 opacity-20";

    if (isSelected) {
      switch (parentId) {
        case "box_daiso":
          return "border-2 border-blue-500 bg-white text-slate-900 shadow-md ring-4 ring-blue-500/15 scale-[1.03] z-50";
        case "box_giaitich":
          return "border-2 border-emerald-500 bg-white text-slate-900 shadow-md ring-4 ring-emerald-500/15 scale-[1.03] z-50";
        case "box_hinhhoc":
          return "border-2 border-amber-500 bg-white text-slate-900 shadow-md ring-4 ring-amber-500/15 scale-[1.03] z-50";
        case "box_giaothoa":
          return "border-2 border-pink-500 bg-white text-slate-900 shadow-md ring-4 ring-pink-500/15 scale-[1.03] z-50";
        case "box_xstk":
          return "border-2 border-purple-500 bg-white text-slate-900 shadow-md ring-4 ring-purple-500/15 scale-[1.03] z-50";
        default:
          return "border-2 border-slate-800 bg-white text-slate-900 shadow-md ring-4 ring-slate-400/20 scale-[1.03] z-50";
      }
    }

    switch (parentId) {
      case "box_daiso":
        return "border border-blue-300 bg-white text-slate-800 hover:border-blue-500 hover:shadow-xs";
      case "box_giaitich":
        return "border border-emerald-300 bg-white text-slate-800 hover:border-emerald-500 hover:shadow-xs";
      case "box_hinhhoc":
        return "border border-amber-300 bg-white text-slate-800 hover:border-amber-500 hover:shadow-xs";
      case "box_giaothoa":
        return "border border-pink-300 bg-white text-slate-800 hover:border-pink-500 hover:shadow-xs";
      case "box_xstk":
        return "border border-purple-300 bg-white text-slate-800 hover:border-purple-500 hover:shadow-xs";
      default:
        return "border border-slate-300 bg-white text-slate-800 hover:border-slate-500 hover:shadow-xs";
    }
  };

  return (
    <div
      ref={containerRef}
      className="relative w-full h-[620px] md:h-full overflow-hidden select-none cursor-grab active:cursor-grabbing border border-slate-200 rounded-2xl bg-[#f8fafc] shadow-xs"
      style={{
        backgroundImage: "radial-gradient(#cbd5e1 1.5px, transparent 1.5px)",
        backgroundSize: "30px 30px",
      }}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onWheel={handleWheel}
      id="canvas-bg"
    >
      {/* Floating Canvas Controls */}
      <div className="absolute bottom-5 left-5 z-20 flex flex-col sm:flex-row items-center gap-2 bg-white/95 backdrop-blur px-3 py-2 rounded-xl shadow-md border border-slate-200">
        <div className="flex items-center gap-1.5 border-r border-slate-200 pr-1.5 mr-0 sm:mr-1.5">
          <button
            onClick={handleZoomIn}
            className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-600 transition-colors"
            title="Phóng to"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            onClick={handleZoomOut}
            className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-600 transition-colors"
            title="Thu nhỏ"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            onClick={handleZoomReset}
            className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-600 transition-colors"
            title="Đặt lại góc nhìn"
          >
            <Maximize className="w-4 h-4" />
          </button>
        </div>

        <button
          onClick={onResetLayout}
          className="flex items-center gap-1.5 py-1 px-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-xs transition-colors"
          title="Đưa các khối về vị trí mặc định ban đầu"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Sắp xếp lại sơ đồ</span>
        </button>
      </div>

      <div className="absolute top-4 left-4 z-10 pointer-events-none text-xs bg-slate-800/90 text-slate-200 font-mono px-3 py-1.5 rounded-lg shadow-xs flex items-center gap-1.5">
        <MousePointer className="w-3 h-3 text-sky-400" />
        <span>Kéo nền để di chuyển • Kéo khối để sắp xếp • Cuộn chuột để Thu phóng</span>
      </div>

      {/* Main Draggable/Zoomable Canvas Workspace */}
      <div
        className="absolute origin-top-left transition-transform duration-75"
        style={{
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          width: "1600px",
          height: "1100px",
        }}
      >
        {/* Parent Groups/Boxes background labels and boundaries */}
        {parentBoxes.map((box) => {
          const isSelectedBox = nodes.some(
            (n) => n.parent === box.id && n.id === selectedNodeId
          );

          // Get child node count
          const childCount = nodes.filter((n) => n.parent === box.id).length;

          // Align classes with the "Geometric Balance" design HTML
          let parentStyle = {
            borderClass: "border-blue-200 bg-blue-50/40 text-blue-700",
            badgeClass: "bg-blue-600",
          };

          if (box.id === "box_daiso") {
            parentStyle = {
              borderClass: "border-blue-200 bg-blue-50/50 text-blue-700",
              badgeClass: "bg-blue-600",
            };
          } else if (box.id === "box_giaitich") {
            parentStyle = {
              borderClass: "border-emerald-200 bg-emerald-50/50 text-emerald-700",
              badgeClass: "bg-emerald-600",
            };
          } else if (box.id === "box_hinhhoc") {
            parentStyle = {
              borderClass: "border-amber-200 bg-amber-50/50 text-amber-700",
              badgeClass: "bg-amber-600",
            };
          } else if (box.id === "box_giaothoa") {
            parentStyle = {
              borderClass: "border-pink-200 bg-pink-50/50 text-pink-700",
              badgeClass: "bg-pink-600",
            };
          } else if (box.id === "box_xstk") {
            parentStyle = {
              borderClass: "border-purple-200 bg-purple-50/50 text-purple-700",
              badgeClass: "bg-purple-600",
            };
          }

          return (
            <div
              key={box.id}
              className={`parent-box-bg absolute rounded-2xl border-2 border-dashed ${
                parentStyle.borderClass
              } ${
                isSelectedBox ? "ring-2 ring-slate-400/20 shadow-xs" : ""
              } transition-all duration-300 p-5`}
              style={{
                left: box.x,
                top: box.y,
                width: box.width,
                height: box.height,
                zIndex: 1,
              }}
            >
              <div className="flex flex-col gap-1.5 select-none pointer-events-none">
                <h3 className="text-xs font-black uppercase tracking-tighter mb-1 flex items-center justify-between">
                  <span>{box.label}</span>
                  <span className={`px-2 py-0.5 text-white rounded text-[9px] font-bold ${parentStyle.badgeClass}`}>
                    {childCount} CHỦ ĐỀ
                  </span>
                </h3>
                <p className="text-[10px] text-slate-500 max-w-[95%] leading-relaxed">
                  {box.description}
                </p>
              </div>
            </div>
          );
        })}

        {/* Dynamic Connecting Lines SVG Overlay */}
        <svg
          id="svg-overlay"
          className="absolute inset-0 pointer-events-none w-full h-full"
          style={{ zIndex: 5, minWidth: "1600px", minHeight: "1100px" }}
        >
          <defs>
            <marker
              id="arrow-daiso"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#3b82f6" />
            </marker>
            <marker
              id="arrow-giaitich"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#10b981" />
            </marker>
            <marker
              id="arrow-hinhhoc"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#f59e0b" />
            </marker>
            <marker
              id="arrow-giaothoa"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#ec4899" />
            </marker>
            <marker
              id="arrow-xstk"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#a855f7" />
            </marker>
            <marker
              id="arrow-default"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#94a3b8" />
            </marker>
          </defs>

          {/* Render individual edges */}
          {edges.map((edge, index) => {
            const srcNode = nodes.find((n) => n.id === edge.source);
            const tgtNode = nodes.find((n) => n.id === edge.target);

            if (!srcNode || !tgtNode) return null;

            // Check visibility filter
            const isSrcVisible = isNodeVisible(srcNode);
            const isTgtVisible = isNodeVisible(tgtNode);
            const isEdgeVisible = isSrcVisible && isTgtVisible;

            const isHoveredEdge = hoveredNodeId === srcNode.id || hoveredNodeId === tgtNode.id;
            const isSelectedEdge = selectedNodeId === srcNode.id || selectedNodeId === tgtNode.id;

            // Connection coordinates
            const { sx, sy, tx, ty } = getAnchors(srcNode, tgtNode);

            // Bezier curvature
            const dx = tx - sx;
            const dy = ty - sy;
            const cp1x = sx + dx * 0.4;
            const cp1y = sy;
            const cp2x = sx + dx * 0.6;
            const cp2y = ty;

            const dPath = `M ${sx} ${sy} C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${tx} ${ty}`;

            // Line styling based on parent domain
            let strokeColor = "#cbd5e1";
            let arrowMarker = "url(#arrow-default)";

            if (srcNode.parent === "box_daiso") {
              strokeColor = "#3b82f6";
              arrowMarker = "url(#arrow-daiso)";
            } else if (srcNode.parent === "box_giaitich") {
              strokeColor = "#10b981";
              arrowMarker = "url(#arrow-giaitich)";
            } else if (srcNode.parent === "box_hinhhoc") {
              strokeColor = "#f59e0b";
              arrowMarker = "url(#arrow-hinhhoc)";
            } else if (srcNode.parent === "box_giaothoa") {
              strokeColor = "#ec4899";
              arrowMarker = "url(#arrow-giaothoa)";
            } else if (srcNode.parent === "box_xstk") {
              strokeColor = "#a855f7";
              arrowMarker = "url(#arrow-xstk)";
            }

            const isCross = edge.classes === "edge-cross";
            const isDashed = edge.classes === "edge-dashed";

            if (isCross) {
              strokeColor = "#475569";
            }

            return (
              <path
                key={`${edge.source}-${edge.target}-${index}`}
                d={dPath}
                fill="none"
                stroke={strokeColor}
                strokeWidth={isHoveredEdge || isSelectedEdge ? 3.5 : isCross ? 2.5 : 2}
                strokeDasharray={isDashed ? "6, 4" : undefined}
                markerEnd={arrowMarker}
                className="transition-all duration-300"
                opacity={isEdgeVisible ? (isHoveredEdge || isSelectedEdge ? 1 : 0.65) : 0.1}
              />
            );
          })}
        </svg>

        {/* Math Node Cards Layer */}
        <div style={{ position: "absolute", inset: 0, zIndex: 10, pointerEvents: "none" }}>
          {nodes.map((node) => {
            const isSelected = selectedNodeId === node.id;
            const isMatch = isNodeVisible(node);
            const cardBorderColorClass = getNodeBorderColor(node.parent, isSelected, isMatch);

            return (
              <div
                key={node.id}
                className={`absolute w-[190px] h-[76px] rounded-xl border-2 p-3 bg-white shadow-md flex flex-col justify-between cursor-grab active:cursor-grabbing transition-all duration-300 group select-none pointer-events-auto ${cardBorderColorClass}`}
                style={{
                  left: node.x,
                  top: node.y,
                }}
                onMouseDown={(e) => handleNodeDragStart(e, node)}
                onMouseEnter={() => setHoveredNodeId(node.id)}
                onMouseLeave={() => setHoveredNodeId(null)}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectNode(node.id);
                }}
              >
                {/* Node Drag Handle Strip */}
                <div className="absolute top-1 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity flex justify-center text-slate-300">
                  <GripHorizontal className="w-4 h-2" />
                </div>

                {/* Grade Badge top-right corner */}
                <div className="absolute -top-2.5 -right-2 flex items-center z-20">
                  <span
                    className={`text-[8.5px] font-black tracking-wider border rounded-full px-1.5 py-0.5 shadow-sm ${getGradePillClasses(
                      node.grade
                    )}`}
                  >
                    Lớp {node.grade}
                  </span>
                </div>

                {/* Node Main Title */}
                <div className="mt-1 flex flex-col text-left">
                  <h4 className="text-[11px] font-black leading-snug tracking-tight text-slate-800">
                    {node.label}
                  </h4>
                  <span className="text-[8px] text-slate-400 font-semibold mt-0.5">
                    {node.chapter.split("•")[1]?.trim() || node.chapter}
                  </span>
                </div>

                {/* Node Bottom Accents / Chapter index tag */}
                <div className="flex items-center justify-between text-[7.5px] font-mono text-slate-400 mt-1">
                  <span>{node.id}</span>
                  <span className="px-1 py-0.5 rounded bg-slate-100 text-[7px] text-slate-500 font-bold">
                    {node.grade === "10" ? "GRADE 10" : node.grade === "11" ? "GRADE 11" : "GRADE 12"}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
