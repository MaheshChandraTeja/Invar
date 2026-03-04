const g = globalThis as any;

if (!g.btoa) {
  g.btoa = (input: string) => g.Buffer.from(String(input), "utf8").toString("base64");
}

if (!g.atob) {
  g.atob = (input: string) => g.Buffer.from(String(input), "base64").toString("utf8");
}
