import React, { useRef, useState, useEffect } from "react";
import { Member, Tree, BgType } from "../types";
import { buildLayoutTree, computeLayout, TreeNode, ConnectionLine } from "../utils/layout";
import { Search, ZoomIn, ZoomOut, Maximize2, Download, Printer, ShieldAlert, BadgeInfo } from "lucide-react";
import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";

interface TreeCanvasProps {
  tree: Tree;
  userPlan: "free" | "pro";
  onAddMember: (fatherId: string | null, relation: "son" | "brother") => void;
  onEditMember: (memberId: string) => void;
  onDeleteMember: (memberId: string) => void;
}

interface ThemeColors {
  bg: string;
  lineColor: string;
  boxBg: string;
  boxBorderAlive: string;
  boxBorderDeceased: string;
  textColor: string;
  noteColor: string;
  borderOrnate: string;
}

export const THEME_STYLES: Record<BgType, ThemeColors> = {
  manuscript1: {
    bg: "#fcf8f2",
    lineColor: "#b5946c",
    boxBg: "#fffdf9",
    boxBorderAlive: "#10b981",
    boxBorderDeceased: "#9ca3af",
    textColor: "#3c2f2f",
    noteColor: "#785c5c",
    borderOrnate: "#b5946c",
  },
  manuscript2: {
    bg: "#0a2216",
    lineColor: "#d4af37",
    boxBg: "#113221",
    boxBorderAlive: "#34d399",
    boxBorderDeceased: "#6b7280",
    textColor: "#f6f1eb",
    noteColor: "#d4af37",
    borderOrnate: "#d4af37",
  },
  manuscript3: {
    bg: "#08101d",
    lineColor: "#e0a96d",
    boxBg: "#0f2038",
    boxBorderAlive: "#6ee7b7",
    boxBorderDeceased: "#4b5563",
    textColor: "#f1f5f9",
    noteColor: "#e0a96d",
    borderOrnate: "#e0a96d",
  },
  custom: {
    bg: "#f3f4f6",
    lineColor: "#4b5563",
    boxBg: "#ffffff",
    boxBorderAlive: "#10b981",
    boxBorderDeceased: "#9ca3af",
    textColor: "#1f2937",
    noteColor: "#6b7280",
    borderOrnate: "#4b5563",
  },
};

export default function TreeCanvas({
  tree,
  userPlan,
  onAddMember,
  onEditMember,
  onDeleteMember,
}: TreeCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);

  // Layout calculations
  const [layout, setLayout] = useState<{
    nodes: TreeNode[];
    lines: ConnectionLine[];
    canvasWidth: number;
    canvasHeight: number;
  }>({ nodes: [], lines: [], canvasWidth: 1200, canvasHeight: 800 });

  // Pan and Zoom State
  const [transform, setTransform] = useState({ x: 100, y: 50, zoom: 0.8 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  // Search State
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<Member[]>([]);
  const [highlightedNodeId, setHighlightedNodeId] = useState<string | null>(null);

  // PDF Export States
  const [paperSize, setPaperSize] = useState<"A4" | "A3" | "A2" | "A1" | "A0">("A3");
  const [isExporting, setIsExporting] = useState(false);

  // Recalculate layout whenever tree members change
  useEffect(() => {
    const rootNodes = buildLayoutTree(tree.members);
    const calculated = computeLayout(rootNodes, 48, 96);
    setLayout(calculated);
    
    // Automatically center tree on initial load
    if (containerRef.current) {
      const containerWidth = containerRef.current.clientWidth;
      const initialZoom = Math.min(containerWidth / (calculated.canvasWidth + 200), 1);
      const initialX = Math.max(20, (containerWidth - calculated.canvasWidth * initialZoom) / 2);
      setTransform({
        x: initialX,
        y: 60,
        zoom: Math.max(initialZoom, 0.4),
      });
    }
  }, [tree.members]);

  const themeColors = THEME_STYLES[tree.bgType] || THEME_STYLES.manuscript1;

  // Handle Drag / Pan
  const handleMouseDown = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest("button") || (e.target as HTMLElement).closest("input")) {
      return;
    }
    setIsDragging(true);
    setDragStart({ x: e.clientX - transform.x, y: e.clientY - transform.y });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    setTransform((prev) => ({
      ...prev,
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y,
    }));
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  // Zoom helpers
  const zoomIn = () => {
    setTransform((prev) => ({ ...prev, zoom: Math.min(prev.zoom + 0.1, 2) }));
  };

  const zoomOut = () => {
    setTransform((prev) => ({ ...prev, zoom: Math.max(prev.zoom - 0.1, 0.15) }));
  };

  const resetView = () => {
    if (containerRef.current) {
      const containerWidth = containerRef.current.clientWidth;
      const initialZoom = Math.min(containerWidth / (layout.canvasWidth + 200), 0.95);
      const initialX = Math.max(20, (containerWidth - layout.canvasWidth * initialZoom) / 2);
      setTransform({
        x: initialX,
        y: 60,
        zoom: Math.max(initialZoom, 0.4),
      });
    }
  };

  // Wheel Zoom
  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const zoomFactor = 1.05;
    const nextZoom = e.deltaY < 0 ? transform.zoom * zoomFactor : transform.zoom / zoomFactor;
    const boundedZoom = Math.max(Math.min(nextZoom, 2), 0.15);
    setTransform((prev) => ({ ...prev, zoom: boundedZoom }));
  };

  // Handle search typing
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const q = e.target.value;
    setSearchQuery(q);
    if (!q.trim()) {
      setSearchResults([]);
      return;
    }
    const filtered = tree.members.filter((m) => m.name.includes(q.trim()));
    setSearchResults(filtered);
  };

  // Center on a searched family member
  const focusOnMember = (memberId: string) => {
    // Find positioned node coordinates
    const findNodeCoords = (nodes: TreeNode[], targetId: string): { x: number; y: number; height: number; width: number } | null => {
      for (const node of nodes) {
        if (node.id === targetId) {
          return { x: node.x, y: node.y, height: node.height, width: node.width };
        }
        if (node.isChain && node.chainMembers) {
          const idx = node.chainMembers.findIndex((m) => m.id === targetId);
          if (idx !== -1) {
            // Estimate vertical position within the chain
            return { x: node.x, y: node.y + idx * 48 + 32, height: 48, width: node.width };
          }
        }
        const childResult = findNodeCoords(node.children, targetId);
        if (childResult) return childResult;
      }
      return null;
    };

    const targetCoords = findNodeCoords(layout.nodes, memberId);
    if (targetCoords && containerRef.current) {
      const containerWidth = containerRef.current.clientWidth;
      const containerHeight = containerRef.current.clientHeight;

      const targetX = containerWidth / 2 - (targetCoords.x + targetCoords.width / 2) * transform.zoom;
      const targetY = containerHeight / 2 - (targetCoords.y + targetCoords.height / 2) * transform.zoom;

      setTransform({
        x: targetX,
        y: targetY,
        zoom: Math.max(transform.zoom, 0.8), // zoom in a bit if zoomed far out
      });

      setHighlightedNodeId(memberId);
      setTimeout(() => setHighlightedNodeId(null), 3000); // clear highlight pulse after 3 seconds
      setSearchQuery("");
      setSearchResults([]);
    }
  };

  // High-fidelity PDF Generation and Scaling
  const handleExportPDF = async () => {
    if (isExporting || !canvasRef.current) return;
    setIsExporting(true);

    try {
      // Capture the actual canvas container element using html2canvas
      const element = canvasRef.current;
      const canvas = await html2canvas(element, {
        useCORS: true,
        allowTaint: true,
        scale: 3, // Capture at triple resolution for super crisp professional print quality
        backgroundColor: themeColors.bg,
        width: layout.canvasWidth,
        height: layout.canvasHeight,
        scrollX: 0,
        scrollY: 0,
        x: 0,
        y: 0,
        onclone: (clonedDoc) => {
          // Temporarily override styles inside the cloned DOM so we capture the true dimensions at 100% scale
          const clonedViewport = clonedDoc.getElementById("scalable-tree-viewport");
          if (clonedViewport) {
            clonedViewport.style.transform = "none";
            clonedViewport.style.transition = "none";
            clonedViewport.style.position = "static";
            clonedViewport.style.boxShadow = "none";
            clonedViewport.style.borderRadius = "0px";
            clonedViewport.style.width = `${layout.canvasWidth}px`;
            clonedViewport.style.height = `${layout.canvasHeight}px`;
          }
        }
      });

      // Calculate page sizes in mm
      const sizeMap = {
        A4: { w: 210, h: 297 },
        A3: { w: 297, h: 420 },
        A2: { w: 420, h: 594 },
        A1: { w: 594, h: 841 },
        A0: { w: 841, h: 1189 },
      };

      const imgData = canvas.toDataURL("image/png");
      
      // Landscape or Portrait orientation depending on aspect ratio
      const isLandscape = layout.canvasWidth >= layout.canvasHeight;
      const pdf = new jsPDF({
        orientation: isLandscape ? "landscape" : "portrait",
        unit: "mm",
        format: paperSize.toLowerCase(),
      });

      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();

      // Fit the high-resolution canvas onto the page while maintaining aspect ratio
      const canvasRatio = layout.canvasWidth / layout.canvasHeight;
      let printWidth = pdfWidth;
      let printHeight = pdfWidth / canvasRatio;

      if (printHeight > pdfHeight) {
        printHeight = pdfHeight;
        printWidth = pdfHeight * canvasRatio;
      }

      const xOffset = (pdfWidth - printWidth) / 2;
      const yOffset = (pdfHeight - printHeight) / 2;

      // Add image to PDF
      pdf.addImage(imgData, "PNG", xOffset, yOffset, printWidth, printHeight, undefined, "FAST");

      pdf.save(`شجرة_عائلة_${tree.name || "العائلة"}_${paperSize}.pdf`);
    } catch (err) {
      console.error("PDF generation failed:", err);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="relative w-full h-full flex flex-col select-none overflow-hidden" style={{ backgroundColor: themeColors.bg }}>
      
      {/* Top Controller Bar */}
      <div id="controls-panel" className="absolute top-4 left-4 right-4 z-20 flex flex-col md:flex-row gap-3 justify-between items-center pointer-events-none">
        
        {/* Search Bar - RTL Arabic */}
        <div className="relative w-full md:w-80 pointer-events-auto">
          <div className="flex items-center bg-[#1A1614]/90 backdrop-blur-md border border-[#C5A059]/30 shadow-xl rounded-full px-4 py-2 text-right dir-rtl">
            <Search className="w-4 h-4 text-[#C5A059] ml-2" />
            <input
              id="member-search-input"
              type="text"
              value={searchQuery}
              onChange={handleSearchChange}
              placeholder="ابحث عن اسم في الشجرة..."
              className="bg-transparent text-[#F5F2ED] outline-none w-full text-right text-sm placeholder-[#C5A059]/40"
            />
          </div>
          
          {/* Search Dropdown Results */}
          {searchResults.length > 0 && (
            <div id="search-results-dropdown" className="absolute top-12 left-0 right-0 bg-[#1A1614]/95 backdrop-blur-md border border-[#C5A059]/20 shadow-2xl rounded-2xl max-h-64 overflow-y-auto z-30 divide-y divide-[#C5A059]/10 dir-rtl">
              {searchResults.map((m) => (
                <button
                  key={m.id}
                  id={`search-item-${m.id}`}
                  onClick={() => focusOnMember(m.id)}
                  className="w-full text-right px-4 py-2.5 hover:bg-[#C5A059]/10 text-[#F5F2ED] text-sm flex justify-between items-center transition-colors cursor-pointer"
                >
                  <span className="font-semibold">{m.name}</span>
                  <span className="text-xs text-[#F5F2ED]/60">
                    بن {m.fatherId ? tree.members.find(x => x.id === m.fatherId)?.name : "..."}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* View Zoom & PDF Controls Panel */}
        <div className="flex flex-wrap gap-2 pointer-events-auto items-center">
          
          {/* Zoom Buttons */}
          <div className="flex bg-[#1A1614]/90 backdrop-blur-md border border-[#C5A059]/30 shadow-xl rounded-full p-1 gap-1">
            <button
              id="btn-zoom-in"
              onClick={zoomIn}
              title="تكبير"
              className="p-1.5 hover:bg-[#C5A059]/10 rounded-full text-[#C5A059] transition-colors cursor-pointer"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              id="btn-zoom-out"
              onClick={zoomOut}
              title="تصغير"
              className="p-1.5 hover:bg-[#C5A059]/10 rounded-full text-[#C5A059] transition-colors cursor-pointer"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <button
              id="btn-zoom-reset"
              onClick={resetView}
              title="ملاءمة الشاشة"
              className="p-1.5 hover:bg-[#C5A059]/10 rounded-full text-[#C5A059] transition-colors cursor-pointer"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
          </div>

          {/* PDF Format Selector and Print */}
          <div className="flex items-center bg-[#1A1614]/90 backdrop-blur-md border border-[#C5A059]/30 shadow-xl rounded-full p-1 gap-1">
            <select
              id="pdf-paper-size-select"
              value={paperSize}
              onChange={(e) => setPaperSize(e.target.value as any)}
              className="text-[#C5A059] bg-transparent text-xs font-semibold outline-none px-2 py-1 select-none text-center"
            >
              <option value="A4" className="bg-[#141211] text-[#F5F2ED]">A4 (طباعة منزلية)</option>
              <option value="A3" className="bg-[#141211] text-[#F5F2ED]">A3 (مخطوطة متوسطة)</option>
              <option value="A2" className="bg-[#141211] text-[#F5F2ED]">A2 (مخطوطة كبيرة)</option>
              <option value="A1" className="bg-[#141211] text-[#F5F2ED]">A1 (لوحة جدارية)</option>
              <option value="A0" className="bg-[#141211] text-[#F5F2ED]">A0 (لوحة فاخرة ضخمة)</option>
            </select>

            <button
              id="btn-export-pdf"
              onClick={handleExportPDF}
              disabled={isExporting}
              className="flex items-center gap-1.5 bg-[#C5A059] hover:bg-[#D5B069] text-[#0F0D0C] rounded-full px-3.5 py-1.5 text-xs font-bold transition-all shadow-md cursor-pointer disabled:opacity-50"
            >
              {isExporting ? (
                <>جاري التصدير...</>
              ) : (
                <>
                  <Download className="w-3.5 h-3.5" />
                  <span>تحميل PDF</span>
                </>
              )}
            </button>
          </div>

          {/* Free watermark warning indicator */}
          {userPlan === "free" && (
            <div id="free-watermark-pill" className="flex items-center gap-1 bg-[#C5A059]/10 border border-[#C5A059]/30 text-[#C5A059] rounded-full px-3 py-1.5 text-[11px] font-medium shadow-sm">
              <BadgeInfo className="w-3.5 h-3.5 text-[#C5A059]" />
              <span>التحميل مجاني بعلامة مائية</span>
            </div>
          )}
        </div>
      </div>

      {/* Main Interactive Map-like Canvas Container */}
      <div
        id="canvas-container"
        ref={containerRef}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onWheel={handleWheel}
        className={`flex-1 w-full h-full relative overflow-hidden outline-none cursor-grab active:cursor-grabbing transition-colors duration-300`}
        style={{ backgroundColor: themeColors.bg }}
      >
        
        {/* The SVG and Content scaling viewport */}
        <div
          id="scalable-tree-viewport"
          ref={canvasRef}
          style={{
            position: "absolute",
            width: `${layout.canvasWidth}px`,
            height: `${layout.canvasHeight}px`,
            transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.zoom})`,
            transformOrigin: "top left",
            transition: isDragging ? "none" : "transform 0.15s ease-out",
            backgroundColor: themeColors.bg,
          }}
          className="relative shadow-2xl rounded-3xl p-8"
        >
          {/* Beautiful Manuscript Ornate Background Design and Ornate Borders */}
          <div className="absolute inset-4 border-2 border-dashed pointer-events-none rounded-2xl opacity-40" style={{ borderColor: themeColors.borderOrnate }} />
          <div className="absolute inset-6 border pointer-events-none rounded-xl opacity-25" style={{ borderColor: themeColors.borderOrnate }} />

          {/* Custom vector watermark logo in background */}
          <div className="absolute top-12 left-1/2 -translate-x-1/2 text-center pointer-events-none select-none opacity-[0.03]">
            <h1 className="text-9xl font-extrabold font-serif" style={{ color: themeColors.borderOrnate }}>شجرة</h1>
            <p className="text-4xl mt-4 font-semibold" style={{ color: themeColors.borderOrnate }}>النسَب العريق</p>
          </div>

          {/* Elegant repeating watermark overlay for Free Plan */}
          {userPlan === "free" && (
            <div className="absolute inset-0 pointer-events-none overflow-hidden select-none z-0 opacity-[0.04] grid grid-cols-3 md:grid-cols-4 gap-x-16 gap-y-24 p-16">
              {Array.from({ length: 24 }).map((_, i) => (
                <div
                  key={i}
                  className="text-center font-bold border border-dashed rounded-3xl p-6 rotate-[-25deg] flex flex-col justify-center items-center whitespace-nowrap"
                  style={{ borderColor: themeColors.borderOrnate, color: themeColors.textColor }}
                >
                  <span className="font-serif text-lg tracking-wide">شجرة العائلة الفاخرة</span>
                  <span className="text-[10px] mt-1 font-sans font-medium">مسودة مجانية - غير مخصصة للطباعة والتداول</span>
                </div>
              ))}
            </div>
          )}

          <svg
            id="tree-svg-canvas"
            className="absolute inset-0 w-full h-full pointer-events-none"
            style={{ width: "100%", height: "100%" }}
          >
            {/* Draw connectors/connecting lines */}
            {layout.lines.map((line) => (
              <line
                key={line.id}
                x1={line.fromX}
                y1={line.fromY}
                x2={line.toX}
                y2={line.toY}
                stroke={themeColors.lineColor}
                strokeWidth={2.5}
                strokeLinecap="round"
                opacity={0.85}
              />
            ))}
          </svg>

          {/* Render layout nodes */}
          {layout.nodes.map((node) => {
            // Render a Historical Chain Block (Adam to Nizar compact single lineage)
            if (node.isChain && node.chainMembers) {
              return (
                <div
                  key={node.id}
                  id={`chain-container-${node.id}`}
                  style={{
                    position: "absolute",
                    left: `${node.x}px`,
                    top: `${node.y}px`,
                    width: `${node.width}px`,
                    height: `${node.height}px`,
                    backgroundColor: themeColors.boxBg,
                    borderColor: themeColors.borderOrnate,
                  }}
                  className="rounded-2xl border-2 flex flex-col items-center p-3 shadow-xl relative transition-all duration-300"
                >
                  {/* Elegant manuscript header tag */}
                  <div className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full mb-2 font-bold select-none" style={{ backgroundColor: `${themeColors.borderOrnate}22`, color: themeColors.textColor }}>
                    سلسلة الآباء التاريخية
                  </div>

                  {/* Vertical Line running down the center of the list */}
                  <div className="absolute top-10 bottom-6 w-0.5 pointer-events-none" style={{ backgroundColor: themeColors.lineColor }} />

                  <div className="flex flex-col w-full gap-3 flex-1 justify-around items-center z-10">
                    {node.chainMembers.map((member, idx) => {
                      const isHighlighted = highlightedNodeId === member.id;
                      return (
                        <div
                          key={member.id}
                          id={`node-member-${member.id}`}
                          className={`w-[144px] py-1.5 px-2.5 rounded-lg border text-center transition-all duration-300 relative group cursor-pointer ${
                            isHighlighted ? "scale-110 ring-4 ring-amber-500 animate-pulse" : "hover:scale-105"
                          }`}
                          style={{
                            backgroundColor: themeColors.boxBg,
                            borderColor: member.status === "alive" ? themeColors.boxBorderAlive : themeColors.boxBorderDeceased,
                          }}
                          onClick={(e) => {
                            e.stopPropagation();
                            onEditMember(member.id);
                          }}
                        >
                          <div className="text-xs font-bold font-serif" style={{ color: themeColors.textColor }}>
                            {member.name}
                          </div>
                          
                          {member.note && (
                            <div className="text-[9px] mt-0.5 truncate" style={{ color: themeColors.noteColor }}>
                              {member.note}
                            </div>
                          )}

                          {/* Float hovering buttons to add relations inside the compact list */}
                          <div className="absolute -left-12 top-1/2 -translate-y-1/2 flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-opacity bg-white/95 rounded-lg p-1 shadow-md border border-amber-900/10 pointer-events-auto">
                            <button
                              id={`btn-add-son-chain-${member.id}`}
                              onClick={(ev) => {
                                ev.stopPropagation();
                                onAddMember(member.id, "son");
                              }}
                              className="text-[9px] font-bold text-emerald-700 hover:bg-emerald-50 px-1 py-0.5 rounded text-right whitespace-nowrap"
                            >
                              + ابن جديد
                            </button>
                            <button
                              id={`btn-delete-member-chain-${member.id}`}
                              onClick={(ev) => {
                                ev.stopPropagation();
                                onDeleteMember(member.id);
                              }}
                              className="text-[9px] font-bold text-rose-700 hover:bg-rose-50 px-1 py-0.5 rounded text-right whitespace-nowrap"
                            >
                              حذف العضو
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            }

            // Otherwise, render a traditional Normal Branching Node
            const isHighlighted = highlightedNodeId === node.id;
            const isAlive = node.status === "alive";

            return (
              <div
                key={node.id}
                id={`node-container-${node.id}`}
                style={{
                  position: "absolute",
                  left: `${node.x}px`,
                  top: `${node.y}px`,
                  width: `${node.width}px`,
                  height: `${node.height}px`,
                  backgroundColor: themeColors.boxBg,
                  borderColor: isAlive ? themeColors.boxBorderAlive : themeColors.boxBorderDeceased,
                }}
                className={`rounded-xl border-2 shadow-lg p-2.5 flex flex-col justify-center items-center transition-all duration-300 relative group cursor-pointer ${
                  isHighlighted ? "scale-110 ring-4 ring-amber-500 animate-pulse" : "hover:scale-105"
                }`}
                onClick={() => onEditMember(node.id)}
              >
                {/* Deceased symbol indicator */}
                {!isAlive && (
                  <span className="absolute top-1 right-1 text-[8px] px-1 bg-gray-500/10 text-gray-400 rounded">
                    رحمه الله
                  </span>
                )}

                <div className="text-sm font-bold font-serif text-center w-full truncate" style={{ color: themeColors.textColor }}>
                  {node.name}
                </div>

                {node.note && (
                  <div className="text-[10px] mt-0.5 text-center truncate w-full" style={{ color: themeColors.noteColor }}>
                    {node.note}
                  </div>
                )}

                {/* Quick actions panel visible on Hover */}
                <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 hidden group-hover:flex bg-white shadow-xl border border-amber-900/10 rounded-full px-2.5 py-1 gap-2 items-center pointer-events-auto z-10 transition-all">
                  <button
                    id={`btn-add-son-${node.id}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onAddMember(node.id, "son");
                    }}
                    className="text-[10px] font-extrabold text-emerald-700 hover:text-emerald-800 transition-colors"
                  >
                    + ابن
                  </button>
                  <div className="w-px h-3 bg-amber-900/10" />
                  <button
                    id={`btn-add-brother-${node.id}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onAddMember(node.id, "brother");
                    }}
                    className="text-[10px] font-extrabold text-indigo-700 hover:text-indigo-800 transition-colors"
                  >
                    + أخ
                  </button>
                  <div className="w-px h-3 bg-amber-900/10" />
                  <button
                    id={`btn-delete-${node.id}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteMember(node.id);
                    }}
                    className="text-[10px] font-extrabold text-rose-600 hover:text-rose-800 transition-colors"
                  >
                    حذف
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
