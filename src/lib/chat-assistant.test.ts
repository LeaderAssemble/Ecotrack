import { describe, expect, it } from "vitest";
import {
  detectIntent,
  detectLang,
  localReply,
  systemPrompt,
  type ChatContext,
  type ChatMessage,
} from "./chat-assistant";

const stats = {
  monthTotal: 147.3,
  todayTotal: 8.4,
  byCategory: { transport: 40, electricity: 55, food: 45, shopping: 7.3 },
  streak: 6,
  monthlyTarget: 120,
};

const activities = [
  { date: "2026-11-01", category: "transport", activityType: "petrol_car", quantity: 12, emissionsKg: 2.3 },
  { date: "2026-11-02", category: "transport", activityType: "petrol_car", quantity: 12, emissionsKg: 2.3 },
  { date: "2026-11-03", category: "food", activityType: "meat_heavy", quantity: 1, emissionsKg: 6.8 },
];

const signedIn: ChatContext = { lang: "en", stats, activities, signedIn: true };
const guest: ChatContext = { lang: "en", stats: null, activities: [], signedIn: false };

const ask = (text: string, ctx: ChatContext) =>
  localReply([{ role: "user", content: text }], ctx);

describe("language detection", () => {
  it("detects Devanagari as Hindi", () => {
    expect(detectLang("मेरा फुटप्रिंट कितना है?")).toBe("hi");
  });
  it("detects Latin as English", () => {
    expect(detectLang("what is my footprint")).toBe("en");
  });
});

describe("intent detection", () => {
  it("greets", () => expect(detectIntent("hello there")).toBe("greet"));
  it("greets in Hindi", () => expect(detectIntent("नमस्ते")).toBe("greet"));
  it("asks for formula without personal data", () => {
    expect(detectIntent("explain the emission factor formula")).toBe("formula");
  });
  it("does not treat 'my formula question' differently", () => {
    expect(detectIntent("how is my footprint calculated")).toBe("footprint");
  });
  it("uses personal stats for a carbon-footprint question", () => {
    expect(detectIntent("what's my carbon footprint this month")).toBe("footprint");
  });
  it("detects reduction intent", () => expect(detectIntent("kaise kam karun")).toBe("reduce"));
  it("detects category questions", () => {
    expect(detectIntent("tell me about my electricity use")).toBe("energy");
    expect(detectIntent("food diet veg")).toBe("food");
    expect(detectIntent("my flight emissions")).toBe("transport");
    expect(detectIntent("shopping clothes purchase")).toBe("shopping");
    expect(detectIntent("how much for a metro ride")).toBe("transport");
  });
  it("never mistakes 'carbon' for the word 'car'", () => {
    expect(detectIntent("what is carbon footprint")).toBe("what_is");
    expect(detectIntent("explain carbon emissions")).not.toBe("transport");
  });
  it("never mistakes कार्बन for कार in Hindi", () => {
    expect(detectIntent("कार्बन फुटप्रिंट क्या है")).toBe("what_is");
    expect(detectIntent("मेरी कार का उत्सर्जन")).toBe("transport");
  });
  it("falls back on unrelated text", () => expect(detectIntent("random gibberish")).toBe("fallback"));
});

describe("local assistant answers", () => {
  it("greets without needing data", () => {
    expect(ask("hi", guest)).toContain("EcoSaathi");
  });
  it("greets Hindi users in Hindi", () => {
    expect(ask("नमस्ते", { ...guest, lang: "hi" })).toContain("नमस्ते!");
  });
  it("refuses to invent personal numbers for guests", () => {
    const reply = ask("what is my footprint", guest);
    expect(reply).toMatch(/log in|demo/i);
    expect(reply).not.toContain("147.3");
  });
  it("answers footprint from real stats", () => {
    const reply = ask("my footprint this month", signedIn);
    expect(reply).toContain("147.3");
    expect(reply).toContain("Electricity");
    expect(reply).toContain("6");
  });
  it("explains the formula with actual factors", () => {
    const reply = ask("what is the CO2e formula", signedIn);
    expect(reply).toContain("0.708");
    expect(reply).toContain("2.31");
    expect(reply).toContain("0.192");
  });
  it("ranks real recommendations for reduction", () => {
    const reply = ask("how do I reduce my emissions", signedIn);
    expect(reply).toMatch(/top actions/i);
    expect(reply).toMatch(/1\./);
  });
  it("converts to tree equivalents", () => {
    const reply = ask("how many trees is that", signedIn);
    expect(reply).toContain("tree-year");
    expect(reply).toContain("7"); // 147.3 / 21 ≈ 7
  });
  it("reports goal budget honestly when over", () => {
    const reply = ask("how is my goal doing", signedIn);
    expect(reply).toContain("147.3");
    expect(reply).toContain("120");
    expect(reply).toMatch(/exceeded|over/i);
  });
  it("answers in Hindi when language is hi", () => {
    const reply = ask("मेरा फुटप्रिंट", { ...signedIn, lang: "hi" });
    expect(reply).toContain("कि.ग्रा.");
    expect(reply).toMatch(/बिजली/);
  });
  it("lists capabilities on fallback", () => {
    const reply = ask("zzz unrelated", signedIn);
    expect(reply).toMatch(/footprint/i);
  });
  it("never claims guarantees", () => {
    const all = ["what is my footprint", "how do I reduce", "what is the formula"]
      .map((q) => ask(q, signedIn))
      .join(" ");
    expect(all).not.toMatch(/guarantee/i);
  });
});

describe("system prompt for LLM provider", () => {
  it("includes grounded factors and user data", () => {
    const p = systemPrompt(signedIn);
    expect(p).toContain("0.708");
    expect(p).toContain("147.3");
    expect(p).toContain("certified audit");
  });
  it("tells the model not to invent data for guests", () => {
    const p = systemPrompt(guest);
    expect(p).toMatch(/do not invent/i);
  });
});

describe("message plumbing", () => {
  it("handles empty history without crashing", () => {
    expect(() => localReply([] as ChatMessage[], guest)).not.toThrow();
  });
});
