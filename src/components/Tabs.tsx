import React from "react";

export type Tab = { id: string; title: string; disabled?: boolean };

export default function Tabs({
  tabs,
  activeId,
  onChange,
  onClose,
  onAdd,
  className = "",
}: {
  tabs: Tab[];
  activeId: string;
  onChange: (id: string) => void;
  onClose: (id: string) => void;
  onAdd: () => void;
  className?: string;
}) {
  return (
    <ul className="tabsbar">
      {tabs.map(t => {
        const active = t.id === activeId;
        return (
          <li key={t.id} className={`tab ${active ? "is-active" : ""}`}>
            <button className="tab__btn" onClick={() => onChange(t.id)} title={t.title}>
              <span className="tab__title">{t.title}</span>
            </button>
            <button
              className="tab__close"
              aria-label="Close tab"
              title="Close"
              onClick={(e) => { e.stopPropagation(); onClose?.(t.id); }}
            >
              ×
            </button>
          </li>
        );
      })}
      {onAdd && (
        <li className="tab tab--add">
          <button className="tab__btn" onClick={onAdd} title="New tab">+</button>
        </li>
      )}
    </ul>
  );
}
