import { describe, expect, it } from "vitest";
import { escapeLatex } from "./index";

describe("escapeLatex", () => {
	it("should escape percent sign", () => {
		expect(escapeLatex("100%")).toBe("100\\%");
		expect(escapeLatex("test%value")).toBe("test\\%value");
	});

	it("should escape ampersand", () => {
		expect(escapeLatex("Tom & Jerry")).toBe("Tom \\& Jerry");
		expect(escapeLatex("R&D Department")).toBe("R\\&D Department");
	});

	it("should escape dollar sign", () => {
		expect(escapeLatex("$100")).toBe("\\$100");
		expect(escapeLatex("Price: $50")).toBe("Price: \\$50");
	});

	// REDACTED FEW TESTS
});
