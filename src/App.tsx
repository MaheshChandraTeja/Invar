import React, { useEffect } from "react";
import Home from "./pages/Home";
import useUIStore, { applyTheme } from "./store/uiStore";

function NoticeStack() {
  const { notices, dismissNotice } = useUIStore();
  if (!notices.length) return null;

  return (
    <div className="toast-stack">
      {notices.map((n) => (
        <div
          key={n.id}
          className={`notification is-${n.kind} is-light`}
          style={{ margin: 0 }}
          role="status"
          aria-live="polite"
        >
          <button
            className="delete"
            aria-label="Dismiss"
            onClick={() => dismissNotice(n.id)}
          />
          <div className="is-family-sans-serif">{n.message}</div>
        </div>
      ))}
    </div>
  );
}

export default function App() {
  const { theme } = useUIStore();

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  return (
    <>
      <Home />
      <NoticeStack />
    </>
  );
}
