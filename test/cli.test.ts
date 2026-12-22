import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { cliOutput } from "../src/cli.js";

const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));

describe("CLI flags", () => {
  it("prints the package version for --version and -v", () => {
    expect(cliOutput(["--version"])).toBe(pkg.version);
    expect(cliOutput(["-v"])).toBe(pkg.version);
  });
  it("prints usage for --help and -h", () => {
    for (const flag of ["--help", "-h"]) {
      const out = cliOutput([flag]);
      expect(out).toContain("APIFY_TOKEN");
      expect(out).toContain("npx -y @metricgrid/mcp-server");
    }
  });
  it("returns null with no flags so the stdio server starts", () => {
    expect(cliOutput([])).toBeNull();
  });
});
