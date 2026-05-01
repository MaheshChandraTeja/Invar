import React, { useEffect, useRef, useState } from "react";

type Props = {
  left: React.ReactNode;
  right: React.ReactNode;
  storageKey?: string; // persists the split ratio
  minRightPx?: number;
};

export default function SplitView({
  left,
  right,
  storageKey = "invar:split",
  minRightPx = 380,
}: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [ratio, setRatio] = useState<number>(() => {
    const s = localStorage.getItem(storageKey);
    return s ? Math.min(0.8, Math.max(0.3, Number(s))) : 0.58; // default composer 58%
  });

  useEffect(() => { localStorage.setItem(storageKey, String(ratio)); }, [ratio]);

  useEffect(() => {
    const el = wrapRef.current!;
    let down = false;

    const onDown = (e: MouseEvent) => { down = true; e.preventDefault(); };
    const onMove = (e: MouseEvent) => {
      if (!down) return;
      const r = el.getBoundingClientRect();
      const rightMin = minRightPx / r.width;
      const x = (e.clientX - r.left) / r.width;
      setRatio(Math.min(1 - rightMin, Math.max(0.28, x)));
    };
    const onUp = () => { down = false; };

    const g = el.querySelector<HTMLDivElement>(".splitview__gutter");
    if (!g) return;
    g.addEventListener("mousedown", onDown);
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);

    return () => {
      g.removeEventListener("mousedown", onDown);
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
  }, [minRightPx]);

  return (
    <div ref={wrapRef} className="splitview" style={{ gridTemplateColumns: `${ratio*100}% 8px 1fr` }}>
      <div className="splitview__left">{left}</div>
      <div className="splitview__gutter" />
      <div className="splitview__right">{right}</div>
    </div>
  );
}
