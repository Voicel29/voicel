"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import type { DailyCall } from "@daily-co/daily-js";
import { Eraser, LineChart, PenLine, RectangleHorizontal, Trash2, Type, Undo2, Download, Save } from "lucide-react";

type Tool = "pen" | "highlighter" | "line" | "arrow" | "rect" | "text" | "eraser";
type Point = [number, number];

interface Stroke {
  id: string;
  tool: Tool;
  color: string;
  size: number;
  pts: Point[];
  text?: string;
}

export default function VideoWhiteboard({
  call,
  isHost,
  prospectId,
  slug,
  onClose,
}: {
  call: DailyCall | null;
  isHost: boolean;
  prospectId: string | null;
  slug: string;
  onClose: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const strokesRef = useRef<Stroke[]>([]);
  const currentRef = useRef<Stroke | null>(null);
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [tool, setTool] = useState<Tool>("pen");
  const [color, setColor] = useState("#2563EB");
  const [size, setSize] = useState(3);
  const [dark, setDark] = useState(false);
  const [saving, setSaving] = useState(false);

  const redraw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = dark ? "#1E2025" : "#FFFFFF";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.strokeStyle = dark ? "rgba(255,255,255,.055)" : "rgba(15,23,42,.055)";
    ctx.lineWidth = 1;
    for (let x = 20; x < canvas.width; x += 24) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke();
    }
    for (let y = 20; y < canvas.height; y += 24) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke();
    }
    ctx.restore();
    for (const stroke of strokesRef.current) drawStroke(ctx, stroke);
  }, [dark]);

  useEffect(() => {
    redraw();
  }, [dark, strokes, redraw]);

  useEffect(() => {
    if (!call) return;
    const handler = (event: { data?: unknown }) => {
      const data = event.data as Record<string, unknown> | undefined;
      if (!data) return;
      if (data.kind === "wb_stroke" && typeof data.id === "string") {
        const incoming = data as unknown as Stroke;
        if (Array.isArray(incoming.pts) && incoming.pts.length > 0) {
          const next = [...strokesRef.current.filter((stroke) => stroke.id !== incoming.id), incoming];
          strokesRef.current = next;
          setStrokes(next);
        }
      }
      if (data.kind === "wb_clear") {
        strokesRef.current = [];
        setStrokes([]);
      }
    };
    call.on("app-message", handler);
    return () => {
      call.off("app-message", handler);
    };
  }, [call]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.max(320, Math.floor(rect.width * dpr));
    canvas.height = Math.max(240, Math.floor(rect.height * dpr));
    redraw();
  }, [redraw]);

  const getPoint = (event: React.PointerEvent<HTMLCanvasElement>): Point => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return [(event.clientX - rect.left) / rect.width, (event.clientY - rect.top) / rect.height];
  };

  const pointerDown = (event: React.PointerEvent<HTMLCanvasElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    const point = getPoint(event);
    const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    if (tool === "text") {
      const text = window.prompt("Text label");
      if (!text) return;
      const stroke: Stroke = { id, tool, color, size, pts: [point], text };
      const next = [...strokesRef.current, stroke];
      strokesRef.current = next;
      setStrokes(next);
      call?.sendAppMessage({ kind: "wb_stroke", ...stroke });
      return;
    }
    currentRef.current = { id, tool, color, size, pts: [point] };
  };

  const pointerMove = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const current = currentRef.current;
    if (!current) return;
    const point = getPoint(event);
    current.pts = [...current.pts, point];
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    redraw();
    drawStroke(ctx, current);
  };

  const pointerUp = () => {
    const current = currentRef.current;
    if (!current) return;
    const next = [...strokesRef.current.filter((stroke) => stroke.id !== current.id), current];
    strokesRef.current = next;
    setStrokes(next);
    currentRef.current = null;
    const payload = { kind: "wb_stroke", ...current };
    if (JSON.stringify(payload).length < 3500) call?.sendAppMessage(payload);
  };

  const clearBoard = () => {
    strokesRef.current = [];
    setStrokes([]);
    call?.sendAppMessage({ kind: "wb_clear" });
  };

  const undo = () => {
    const next = strokesRef.current.slice(0, -1);
    strokesRef.current = next;
    setStrokes(next);
  };

  const exportBoard = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setSaving(true);
    try {
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `whiteboard-${slug}-${Date.now()}.png`;
      link.click();
      URL.revokeObjectURL(url);
      if (prospectId && isHost) {
        const sb = await import("@/lib/supabase");
        const sessionClient = sb.getBrowserSupabase();
        const session = sessionClient ? await sessionClient.auth.getSession() : null;
        const token = session?.data.session?.access_token;
        if (token) {
          const form = new FormData();
          form.set("file", new File([blob], `whiteboard-${Date.now()}.png`, { type: "image/png" }));
          await fetch(`/api/prospects/${prospectId}/files`, {
            method: "POST",
            headers: { Authorization: `Bearer ${token}` },
            body: form,
          });
        }
      }
    } finally {
      setSaving(false);
    }
  };

  const colors = ["#2563EB", "#EF4444", "#22C55E", "#F59E0B", "#A855F7", "#111827"];
  const toolButtons: Array<[Tool, React.ReactElement, string]> = [
    ["pen", <PenLine key="pen-icon" className="h-4 w-4" />, "Pen"],
    ["highlighter", <LineChart key="highlighter-icon" className="h-4 w-4" />, "Highlighter"],
    ["line", <LineChart key="line-icon" className="h-4 w-4" />, "Line"],
    ["arrow", <LineChart key="arrow-icon" className="h-4 w-4" />, "Arrow"],
    ["rect", <RectangleHorizontal key="rect-icon" className="h-4 w-4" />, "Rectangle"],
    ["text", <Type key="text-icon" className="h-4 w-4" />, "Text"],
    ["eraser", <Eraser key="eraser-icon" className="h-4 w-4" />, "Eraser"],
  ];

  return (
    <div className="absolute inset-0 z-30 flex flex-col bg-[#16171A] p-3">
      <div className="mb-2 flex flex-wrap items-center gap-1 rounded-xl border border-white/10 bg-[#1F2227] p-2">
        {toolButtons.map(([value, icon, label]) => (
          <button key={value} type="button" title={label} onClick={() => setTool(value)} className={`h-8 w-8 rounded-lg flex items-center justify-center ${tool === value ? "bg-[#0E71EB] text-white" : "text-zinc-300 hover:bg-white/5"}`}>{icon}</button>
        ))}
        <span className="mx-1 h-6 w-px bg-white/10" />
        {colors.map((swatch) => (
          <button key={swatch} type="button" onClick={() => setColor(swatch)} className={`h-5 w-5 rounded-full border ${color === swatch ? "ring-2 ring-white" : "border-white/20"}`} style={{ backgroundColor: swatch }} />
        ))}
        {[2, 4, 8].map((strokeSize) => (
          <button key={strokeSize} type="button" onClick={() => setSize(strokeSize)} className={`h-8 w-8 rounded-lg text-xs ${size === strokeSize ? "bg-white/10" : "hover:bg-white/5"}`}>{strokeSize}</button>
        ))}
        <button type="button" onClick={undo} className="h-8 w-8 rounded-lg text-zinc-300 hover:bg-white/5"><Undo2 className="mx-auto h-4 w-4" /></button>
        <button type="button" onClick={clearBoard} className="h-8 w-8 rounded-lg text-zinc-300 hover:bg-white/5"><Trash2 className="mx-auto h-4 w-4" /></button>
        <button type="button" onClick={() => setDark((value) => !value)} className="h-8 rounded-lg px-2 text-xs text-zinc-300 hover:bg-white/5">{dark ? "Light" : "Dark"}</button>
        <button type="button" onClick={() => void exportBoard()} disabled={saving} className="ml-auto h-8 rounded-lg bg-[#0E71EB] px-3 inline-flex items-center gap-1.5 text-xs font-semibold">
          {saving ? <Download className="h-4 w-4" /> : <Save className="h-4 w-4" />} Save Board
        </button>
        <button type="button" onClick={onClose} className="h-8 rounded-lg border border-white/10 px-2 text-xs">Close</button>
      </div>
      <canvas
        ref={canvasRef}
        className="min-h-0 w-full flex-1 rounded-xl border border-white/10 touch-none"
        onPointerDown={pointerDown}
        onPointerMove={pointerMove}
        onPointerUp={pointerUp}
        onPointerCancel={pointerUp}
      />
    </div>
  );
}

function drawStroke(ctx: CanvasRenderingContext2D, stroke: Stroke) {
  if (!stroke.pts?.length) return;
  const canvas = ctx.canvas;
  const pts = stroke.pts.map(([x, y]) => [x * canvas.width, y * canvas.height] as [number, number]);
  ctx.save();
  ctx.globalCompositeOperation = stroke.tool === "eraser" ? "destination-out" : "source-over";
  ctx.strokeStyle = stroke.tool === "eraser" ? "#000" : stroke.color;
  ctx.fillStyle = stroke.color;
  ctx.lineWidth = stroke.size * (stroke.tool === "highlighter" ? 3 : 1);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.globalAlpha = stroke.tool === "highlighter" ? 0.35 : 1;
  if (stroke.tool === "text" && stroke.text) {
    ctx.font = `${Math.max(12, stroke.size * 5)}px sans-serif`;
    ctx.fillText(stroke.text, pts[0][0], pts[0][1]);
  } else if ((stroke.tool === "rect" || stroke.tool === "line" || stroke.tool === "arrow") && pts.length > 1) {
    const [x1, y1] = pts[0];
    const [x2, y2] = pts[pts.length - 1];
    ctx.beginPath();
    if (stroke.tool === "rect") ctx.rect(x1, y1, x2 - x1, y2 - y1);
    else {
      ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
      if (stroke.tool === "arrow") {
        const angle = Math.atan2(y2 - y1, x2 - x1);
        ctx.moveTo(x2, y2); ctx.lineTo(x2 - 12 * Math.cos(angle - Math.PI / 6), y2 - 12 * Math.sin(angle - Math.PI / 6));
        ctx.moveTo(x2, y2); ctx.lineTo(x2 - 12 * Math.cos(angle + Math.PI / 6), y2 - 12 * Math.sin(angle + Math.PI / 6));
      }
    }
    ctx.stroke();
  } else if (pts.length === 1) {
    ctx.beginPath(); ctx.arc(pts[0][0], pts[0][1], stroke.size, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.stroke();
  }
  ctx.restore();
}
