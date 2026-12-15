import { describe, expect, it } from "vitest";
import { buildGeminiPrompt, buildGooglePrefillUrl } from "@/lib/protocol-prompt";

describe("protocol prompt", () => {
  it("includes meeting context when given", () => {
    expect(buildGeminiPrompt({ template: "standard", context: "Иван, Ольга" })).toContain(
      "Контекст и участники: Иван, Ольга",
    );
  });
  it("omits the context line when empty", () => {
    expect(buildGeminiPrompt({ template: "short", context: "  " })).not.toContain("Контекст и участники");
  });
  it("uses the chosen template structure", () => {
    expect(buildGeminiPrompt({ template: "detailed", context: "" })).toContain("Подробный по темам");
  });
  it("prefills Google without running the search", () => {
    expect(buildGooglePrefillUrl("a b")).toBe("https://www.google.com/?q=a%20b");
  });
});
