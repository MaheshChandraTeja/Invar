import { describe, expect, it } from "vitest";
import { useEnvStore } from "@/store/envStore";
import { applyVarsToString, composeVars } from "@/lib/variables";

describe("Environment", () => {
  it("composes globals and locals with locals taking precedence", () => {
    useEnvStore.setState({
      activeEnvId: "dev",
      globals: [
        { key: "host", value: "global.example.com" },
        { key: "token", value: "global" },
      ],
      locals: [
        { key: "host", value: "local.example.com" },
        { key: "path", value: "v1" },
      ],
    });

    const { globals, locals } = useEnvStore.getState();
    const toMap = (rows: { key: string; value: string }[]) =>
      Object.fromEntries(rows.map((r) => [r.key, r.value]));

    const vars = composeVars(toMap(globals), toMap(locals));
    const out = applyVarsToString("https://{{host}}/{{path}}?t={{token}}", vars);

    expect(out).toBe("https://local.example.com/v1?t=global");
  });
});
