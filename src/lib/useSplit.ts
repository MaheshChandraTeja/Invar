import { useEffect, useRef, useState } from "react";

export function useSplit(defaultPct = 60, key = "invar:split") {
  const [pct, setPct] = useState<number>(() => {
    const s = localStorage.getItem(key); return s ? Number(s) : defaultPct;
  });
  const dragRef = useRef(false);

  useEffect(() => { localStorage.setItem(key, String(pct)); }, [pct]);

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (!dragRef.current) return;
      const w = window.innerWidth;
      const next = Math.min(80, Math.max(30, (e.clientX / w) * 100));
      setPct(next);
    };
    const up = () => { dragRef.current = false; document.body.style.userSelect = ""; };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", up);
    return () => { window.removeEventListener("mousemove", onMove); window.removeEventListener("mouseup", up); };
  }, []);

  const startDrag = () => { dragRef.current = true; document.body.style.userSelect = "none"; };

  return { pct, startDrag };
}
