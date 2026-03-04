import { describe, expect, it } from "vitest";
import type { RequestInput } from "@/features/request/types";
import { applyVarsToRequest } from "@/lib/variables";
import { applyAuth } from "@/lib/auth";

const baseRequest: RequestInput = {
  method: "GET",
  url: "https://{{host}}/users/{{id}}",
  headers: [
    { key: "X-Trace", value: "req-{{id}}", enabled: true },
    { key: "Authorization", value: "OLD", enabled: true },
  ],
  params: [{ key: "q", value: "{{term}}" }],
  bodyKind: "Text",
  body: "hello {{name}}",
};

const vars = {
  host: "api.example.com",
  id: "42",
  term: "alpha",
  name: "neo",
};

const methods = ["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD"] as const;

describe("Requests", () => {
  it.each(methods)("builds request for %s", (method) => {
    const req = { ...baseRequest, method };
    const withVars = applyVarsToRequest(req, vars);
    const authed = applyAuth(withVars, { kind: "Bearer", token: "tok_123" });

    expect(authed.method).toBe(method);
    expect(authed.url).toBe("https://api.example.com/users/42");

    const trace = authed.headers.find((h) => h.key === "X-Trace")?.value;
    const auth = authed.headers.find((h) => h.key === "Authorization")?.value;

    expect(trace).toBe("req-42");
    expect(auth).toBe("Bearer tok_123");
    expect(authed.params[0]).toEqual({ key: "q", value: "alpha" });
    expect(authed.body).toBe("hello neo");
  });
});
