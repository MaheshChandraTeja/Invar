import React, { useMemo, useState } from "react";
import type { HttpMethod } from "@/features/request/types";

const METHODS: HttpMethod[] = ["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS"];

export default function MethodRail({
  method,
  onChange,
  disabled,
}: {
  method: HttpMethod;
  onChange: (m: HttpMethod) => void;
  disabled?: boolean;
}) {
  const [q, setQ] = useState("");
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return s ? METHODS.filter((m) => m.toLowerCase().includes(s)) : METHODS;
  }, [q]);

  return (
    <div className="method-rail">
      <div className="method-list">
        {list.map((m) => {
          const active = m === method;
          return (
            <button
              key={m}
              className={[
                "m-btn",
                `m-${m.toLowerCase()}`,
                active ? "is-active" : "",
              ].join(" ")}
              data-method={m}
              disabled={disabled}
              aria-pressed={active}
              onClick={() => onChange(m)}
              title={m}
            >
              {m}
            </button>
          );
        })}
      </div>

      <div className="rail-filter">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Filter..."
          aria-label="Filter HTTP methods"
        />
      </div>
    </div>
  );
}
