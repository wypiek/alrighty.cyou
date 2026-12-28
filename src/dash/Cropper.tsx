"use client";

import { useEffect, useRef, useState } from "react";
import { Range } from "./ui";

type Job = { file: File; url: string; done: (b: Blob | null) => void };

/** Asks for a square crop. Animated pictures are passed through whole, since cropping would freeze them. */
export function useCropper() {
  const [job, setJob] = useState<Job | null>(null);
  const ask = (file: File) => new Promise<Blob | null>((done) => {
    if (file.type === "image/gif" || !file.type.startsWith("image/")) return done(file);
    setJob({ file, url: URL.createObjectURL(file), done });
  });
  const finish = (b: Blob | null) => { if (job) { job.done(b); URL.revokeObjectURL(job.url); } setJob(null); };
  return { ask, cropper: job && <Cropper job={job} finish={finish} /> };
}

const BOX = 280;
function Cropper({ job, finish }: { job: Job; finish: (b: Blob | null) => void }) {
  const img = useRef<HTMLImageElement>(null);
  const box = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (!box.current?.open) box.current?.showModal(); }, []);
  const [size, setSize] = useState({ w: 1, h: 1 });
  const [zoom, setZoom] = useState(100);
  const [at, setAt] = useState({ x: 0, y: 0 });
  const base = BOX / Math.min(size.w, size.h), k = (base * zoom) / 100;
  const hold = (p: { x: number; y: number }, scale = k) => {
    const mx = Math.max(0, (size.w * scale - BOX) / 2), my = Math.max(0, (size.h * scale - BOX) / 2);
    return { x: Math.max(-mx, Math.min(mx, p.x)), y: Math.max(-my, Math.min(my, p.y)) };
  };
  useEffect(() => setAt((p) => hold(p)), [zoom]); // eslint-disable-line react-hooks/exhaustive-deps
  const cut = () => {
    const c = document.createElement("canvas"), out = Math.min(512, Math.round(BOX / k));
    c.width = c.height = out;
    const side = BOX / k;
    c.getContext("2d")!.drawImage(img.current!, size.w / 2 - at.x / k - side / 2, size.h / 2 - at.y / k - side / 2, side, side, 0, 0, out, out);
    c.toBlob((b) => finish(b), "image/png");
  };
  return (
    <dialog ref={box} className="box" aria-labelledby="crop-title" onCancel={(e) => { e.preventDefault(); finish(null); }}>
        <h2 id="crop-title" className="big">Crop your picture</h2>
        <div className="crop" style={{ width: BOX, height: BOX }} tabIndex={0} aria-label="Drag to move the picture, or use the arrow keys"
          onKeyDown={(e) => { const d = { ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, -8], ArrowDown: [0, 8] }[e.key]; if (d) { e.preventDefault(); setAt(hold({ x: at.x + d[0], y: at.y + d[1] })); } }}
          onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); }}
          onPointerMove={(e) => { if (e.buttons) setAt((p) => hold({ x: p.x + e.movementX, y: p.y + e.movementY })); }}
          onWheel={(e) => setZoom((z) => Math.max(100, Math.min(400, Math.round(z - e.deltaY / 5))))}>
          <img ref={img} src={job.url} alt="" draggable={false} onLoad={(e) => setSize({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })} style={{ width: size.w * k, height: size.h * k, transform: `translate(calc(-50% + ${at.x}px), calc(-50% + ${at.y}px))` }} />
        </div>
        <Range label="Zoom" value={zoom} min={100} max={400} unit="%" set={setZoom} />
        <div className="mt-4 flex justify-end gap-2"><button className="btn" onClick={() => finish(null)}>Cancel</button><button className="btn" data-main onClick={cut}>Use this</button></div>
    </dialog>
  );
}
