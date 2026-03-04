import React from "react";

type Props = {
  data: unknown;
  openLevels?: number;
  _depth?: number;
};

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

const isArr = (v: unknown): v is unknown[] => Array.isArray(v);

function Value({ v }: { v: unknown }) {
  switch (typeof v) {
    case "string":
      return <span className="jt-str">"{v}"</span>;
    case "number":
      return <span className="jt-num">{String(v)}</span>;
    case "boolean":
      return <span className="jt-bool">{String(v)}</span>;
    case "object":
      return v === null ? <span className="jt-null">null</span> : <span />;
    default:
      return <span className="jt-unk">{String(v)}</span>;
  }
}

export default function JsonTree({ data, openLevels = 2, _depth = 0 }: { data: any; openLevels?: number }) {
  if (isArr(data)) {
    const open = _depth < openLevels;
    return (
      <details className="json-tree" open={open}>
        <summary className="jt-sum">
          <span className="jt-bracket">[ ]</span> <span className="jt-meta">{data.length} items</span>
        </summary>
        <div className="jt-children">
          {data.map((item, i) => (
            <div key={i} className="jt-row">
              <span className="jt-index">{i}</span>
              <span className="jt-sep">: </span>
              {isObj(item) || isArr(item) ? (
                <JsonTree data={item} openLevels={openLevels} _depth={_depth + 1} />
              ) : (
                <Value v={item} />
              )}
            </div>
          ))}
        </div>
      </details>
    );
  }

  if (isObj(data)) {
    const keys = Object.keys(data);
    const open = _depth < openLevels;
    return (
      <details className="json-tree" open={open}>
        <summary className="jt-sum">
          <span className="jt-brace">{'{ }'}</span> <span className="jt-meta">{keys.length} keys</span>
        </summary>
        <div className="jt-children">
          {keys.map((k) => {
            const val = (data as any)[k];
            return (
              <div key={k} className="jt-row">
                <span className="jt-key">"{k}"</span>
                <span className="jt-sep">: </span>
                {isObj(val) || isArr(val) ? (
                  <JsonTree data={val} openLevels={openLevels} _depth={_depth + 1} />
                ) : (
                  <Value v={val} />
                )}
              </div>
            );
          })}
        </div>
      </details>
    );
  }
  return <Value v={data} />;
}
