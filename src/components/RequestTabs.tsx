import React from "react";
import { useTabsStore } from "@/store/tabsStore";

export default function RequestTabs({
  onLoadTab,
  onNewFromCurrent,
}: {
  onLoadTab: (id: string) => void;
  onNewFromCurrent: () => void;
}) {
  const { tabs, activeId, switchTo, close } = useTabsStore();

  const formatTitle = (raw: string) => {
    const title = (raw ?? "").trim();
    if (!title) return "Untitled";
    if (title === "Start" || title === "Untitled") return title;

    try {
      const hasScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(title);
      const url = new URL(hasScheme ? title : `https://${title}`);
      const host = url.hostname.replace(/^www\./i, "");
      if (!host) return title;
      if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.includes(":")) return host;
      const base = host.split(".")[0];
      return (base || host).toUpperCase();
    } catch {
      return title;
    }
  };

  return (
    <div className="invar-tabs">
      <ul className="invar-tablist" role="tablist">
        {tabs.map(t => (
          <li key={t.id} className={`invar-tab ${t.id === activeId ? "is-active" : ""}`}>
            <button
              className="tab-pill"
              role="tab"
              aria-selected={t.id === activeId}
              onClick={() => { switchTo(t.id); onLoadTab(t.id); }}
              title={t.title}
            >
              <span className="tab-title">{formatTitle(t.title)}</span>
            </button>
            <button
              className="tab-close"
              onClick={(e) => { e.stopPropagation(); close(t.id); }}
              aria-label="Close tab"
              title="Close"
            >
              x
            </button>
          </li>
        ))}
        <li className="invar-tab invar-tab-add">
          <button
            className="tab-add"
            onClick={onNewFromCurrent}
            aria-label="New tab"
            title="New tab"
          >
            +
          </button>
        </li>
      </ul>
    </div>
  );
}
