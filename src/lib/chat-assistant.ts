/**
 * EcoSaathi — assistant engine.
 *
 * Two providers:
 *  1. Local (always available): deterministic, bilingual answer builder that
 *     uses the app's real emission factors and the signed-in user's actual
 *     data. Never invents numbers.
 *  2. LLM (optional): when OPENAI_API_KEY / ANTHROPIC_API_KEY is configured
 *     on the server, the API route forwards the conversation with a grounded
 *     system prompt. Keys never reach the browser.
 *
 * Everything here is pure and unit-testable.
 */

import { buildRecommendations } from "./recommendations";
import { treesEquivalent } from "./equivalents";
import { en } from "../i18n/en";
import { hi } from "../i18n/hi";
import {
  GRID_FACTOR,
  LPG_FACTOR_PER_CYLINDER,
  DIET_DAILY_KG,
  FUEL_EMISSION_PER_LITRE,
} from "./factors";

/** Category display names — bilingual, mirrors i18n cats.* keys. */
const CAT_LABELS: Record<string, { en: string; hi: string }> = {
  transport: { en: "Transportation", hi: "परिवहन" },
  electricity: { en: "Electricity & Energy", hi: "बिजली व ऊर्जा" },
  food: { en: "Food & Diet", hi: "भोजन व आहार" },
  shopping: { en: "Shopping & Consumption", hi: "खरीदारी व उपभोग" },
};

type RecItem = { title: string; action: string };
const recItems = (lang: "en" | "hi") =>
  ((lang === "hi" ? hi : en).recs as { items: Record<string, RecItem> }).items;

export type ChatRole = "user" | "assistant";
export interface ChatMessage {
  role: ChatRole;
  content: string;
}

export interface ChatStats {
  monthTotal: number;
  todayTotal: number;
  byCategory: Record<string, number>;
  streak: number;
  monthlyTarget: number;
}

export interface ChatActivity {
  date: string;
  category: string;
  activityType: string;
  quantity: number;
  emissionsKg: number;
}

export interface ChatContext {
  lang: "en" | "hi";
  stats: ChatStats | null;
  activities: ChatActivity[];
  signedIn: boolean;
}

export type Intent =
  | "greet"
  | "footprint"
  | "reduce"
  | "formula"
  | "transport"
  | "energy"
  | "food"
  | "shopping"
  | "trees"
  | "goal"
  | "app"
  | "what_is"
  | "fallback";

/** Devanagari range → Hindi. */
export function detectLang(text: string): "en" | "hi" {
  return /[\u0900-\u097F]/.test(text) ? "hi" : "en";
}

const has = (t: string, ...words: string[]) => words.some((w) => t.includes(w));

export function detectIntent(text: string): Intent {
  const t = text.toLowerCase().trim();

  if (/^(hi|hello|hey|namaste|namaskar|yo)\b/.test(t) || has(t, "नमस्ते", "हेलो", "हाय"))
    return "greet";

  if (
    (has(t, "formula", "method", "factor", "accuracy", "accurate", "source", "certified", "audit", "how do you calculate", "kaise calculate") ||
      has(t, "कैसे गिनते", "फ़ॉर्मूला", "पद्धति", "स्रोत", "सटीक", "ऑडिट", "गणना कैसे")) &&
    !has(t, "my", "mera", "मेरा")
  )
    return "formula";

  if (
    has(t, "my ", "mera", "mere", "मेरा", "मेरे") &&
    has(t, "footprint", "फुटप्रिंट")
  )
    return "footprint";

  // "what is carbon footprint" must win before category words — note that
  // naive "car" matches inside "carbon", and "कार" inside "कार्बन".
  if (
    has(t, "what is carbon", "what is co2", "greenhouse", "carbon footprint", "kya hai carbon", "कार्बन फुटप्रिंट", "co2 क्या", "को2")
  )
    return "what_is";

  if (
    /\b(transport|commute|petrol|flight|bike|scooty|metro|bus|cars?|yatra)\b/.test(t) ||
    has(t, "सफ़र", "पेट्रोल", "उड़ान", "परिवहन", "बाइक", "कार से", "कार ")
  )
    return "transport";
  if (has(t, "electricity", "bijli", "ac ", "air conditioner", "lpg", "gas", "energy", "बिजली", "एसी", "गैस", "ऊर्जा", "किलोवाट"))
    return "energy";
  if (has(t, "food", "diet", "veg", "meat", "chicken", "paneer", "khana", "bhojan", "खाना", "आहार", "शाकाहारी", "मांस", "भोजन"))
    return "food";
  if (has(t, "shopping", "clothes", "phone", "purchase", "buy", "spend", "खरीद", "कपड़े", "फ़ोन", "खर्च", "shopping"))
    return "shopping";

  if (has(t, "reduce", "lower", "cut", "tips", "advice", "suggestion", "improve", "help me", "kaise kam", "kam karun", "कैसे कम", "सुझाव", "सलाह", "टिप्स", "बचाओ"))
    return "reduce";

  if (has(t, "tree", "ped", "plant", "equivalent", "barabar", "वृक्ष", "पेड़", "बराबर", "समतुल्य"))
    return "trees";

  if (has(t, "goal", "target", "budget", "lakshya", "month end", "लक्ष्य", "बजट", "मंज़िल"))
    return "goal";

  if (has(t, "my ", "mera", "mere", "मेरा", "मेरे", "footprint", "impact", "kitna", "कितना", "emission", "उत्सर्जन", "carbon total"))
    return "footprint";

  if (has(t, "how to", "where", "add activity", "export", "csv", "history", "use this", "app kaise", "kaise chalaye", "कैसे चलाए", "ऐप कैसे", "जोड़ें", "निर्यात"))
    return "app";

  return "fallback";
}

const catLabel = (key: string, lang: "en" | "hi") => {
  const labels = CAT_LABELS[key];
  if (!labels) return key;
  return lang === "hi" ? labels.hi : labels.en;
};

const reduceTips = (acts: ChatActivity[], lang: "en" | "hi") => {
  const items = recItems(lang);
  const recs = buildRecommendations(acts).slice(0, 3);
  if (!recs.length)
    return lang === "hi"
      ? "पहले कुछ गतिविधियाँ दर्ज करें — फिर आपके सबसे बड़े उत्सर्जन स्रोत के अनुसार सुझाव दूँगी।"
      : "Log a few activities first — then I'll rank personalised actions by your biggest emission sources.";
  const heading = lang === "hi" ? "आपके लिए टॉप कार्य (असली डेटा के आधार पर):" : "Your top actions (ranked by your real data):";
  return (
    `${heading}\n` +
    recs
      .map((r, i) => `${i + 1}. ${items[r.key]?.title ?? r.key} — ${items[r.key]?.action ?? ""}`)
      .join("\n")
  );
};

const topCategory = (by: Record<string, number>): string =>
  Object.entries(by).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "transport";

const EN = {
  greet:
    "Namaste! I'm EcoSaathi, your carbon assistant. Ask me things like:\n• “What's my footprint this month?”\n• “How do I reduce it?”\n• “What's the CO₂e formula?”",
  noAuth:
    "I can explain carbon concepts and the app anytime. For personal numbers, log in (or Try demo account) and I'll answer with your real data.",
  footprint: (s: ChatStats) =>
    `Your month so far: ${s.monthTotal.toFixed(1)} kg CO₂e (today ${s.todayTotal.toFixed(1)} kg).\n` +
    `Biggest source: ${catLabel(topCategory(s.byCategory), "en")} — ${s.byCategory[topCategory(s.byCategory)].toFixed(1)} kg.\n` +
    `Tracking streak: ${s.streak} day(s). Roughly ${treesEquivalent(s.monthTotal)} tree-years of absorption.`,
  reduce: "",
  formula:
    "Core formula: CO₂e (kg) = quantity × emission factor.\n" +
    `• Distance: km × factor (petrol car ${0.192} kg/km, metro ${0.038} kg/km, bus 0.105 kg/km)\n` +
    `• Fuel method: fuel = km ÷ mileage; CO₂e = litres × ${FUEL_EMISSION_PER_LITRE.petrol} kg/L (petrol)\n` +
    `• Electricity: kWh × ${GRID_FACTOR.factor} kg/kWh, ÷ household occupants\n` +
    `• LPG: ${LPG_FACTOR_PER_CYLINDER} kg per 14.2 kg cylinder\n` +
    `• Food: days × daily estimate (veg ${DIET_DAILY_KG.vegetarian.factor} kg/day)\n` +
    "A trip never uses both distance and fuel methods at once.",
  transport:
    "Transport is usually a top 3 source. Wins: metro/bus over solo car trips, walk/cycle under 2 km, combine errands, and carpool twice a week. A 12 km solo car trip ≈ 2.3 kg CO₂e; the same trip by metro ≈ 0.46 kg.",
  energy:
    "Electricity tips: run AC at 24°C (each +1°C saves ~6%), switch off standby loads, and prefer 5-star appliances. Shared homes divide emissions across occupants automatically in EcoTrack.",
  food:
    "Food is the quiet heavyweight: a meat-heavy day ≈ 6.8 kg CO₂e vs plant-based ≈ 2.9 kg. Try 2 plant-based days a week and plan meals to cut waste.",
  shopping:
    "Shopping adds embodied emissions. Apply the 30-day rule before buying, choose durable goods over disposable, and repair before replacing.",
  trees: (kg: number) =>
    `${kg.toFixed(1)} kg CO₂e ≈ ${treesEquivalent(kg)} tree-years of absorption (one mature tree ≈ 21 kg/year). Planting helps — but reducing emissions helps faster.`,
  goal: (s: ChatStats) => {
    const left = Math.max(0, s.monthlyTarget - s.monthTotal);
    return s.monthTotal <= s.monthlyTarget
      ? `Monthly budget: ${s.monthTotal.toFixed(1)} of ${s.monthlyTarget} kg used — ${left.toFixed(1)} kg still available. Keep it up!`
      : `Monthly budget exceeded: ${s.monthTotal.toFixed(1)} of ${s.monthlyTarget} kg. Check Recommendations for the fastest ways to recover.`;
  },
  app:
    "Quick tour: ① Add Activity → pick category, enter quantity, watch CO₂e appear live. ② Dashboard → totals, charts, equivalents. ③ Analytics → day/week/month/year trends. ④ Recommendations → ranked actions. ⑤ Goals → budget, streak, badges. History page can export CSV.",
  what_is:
    "A carbon footprint is the greenhouse gas (in kg or tonnes of CO₂-equivalent) released by your activities — travel, energy, food, shopping. EcoTrack estimates yours from logged activities. It's an estimation prototype with clearly-labelled illustrative factors, not a certified audit.",
  fallback:
    "I can help with: your footprint, reduction tips, emission factors/formulas, category breakdowns, goals, tree equivalents, and how to use the app. Try one of those!",
} as const;

const HI: Record<keyof typeof EN, unknown> = {
  greet:
    "नमस्ते! मैं EcoSaathi हूँ, आपका कार्बन सहायक। पूछिए जैसे:\n• “इस महीने मेरा फुटप्रिंट कितना है?”\n• “इसे कैसे कम करूँ?”\n• “CO₂e फ़ॉर्मूला क्या है?”",
  noAuth:
    "मैं कार्बन और ऐप के बारे में हमेशा बता सकता/सकती हूँ। अपने निजी आँकड़ों के लिए लॉग इन करें (या डेमो अकाउंट आज़माएँ) — फिर आपके असली डेटा से जवाब दूँगी।",
  footprint: (s: ChatStats) =>
    `अभी तक इस महीने: ${s.monthTotal.toFixed(1)} कि.ग्रा. CO₂e (आज ${s.todayTotal.toFixed(1)} कि.ग्रा.).\n` +
    `सबसे बड़ा स्रोत: ${catLabel(topCategory(s.byCategory), "hi")} — ${s.byCategory[topCategory(s.byCategory)].toFixed(1)} कि.ग्रा..\n` +
    `ट्रैकिंग शृंखला: ${s.streak} दिन। यह लगभग ${treesEquivalent(s.monthTotal)} वृक्ष-वर्ष अवशोषण के बराबर है।`,
  reduce: "",
  formula:
    "मूल सूत्र: CO₂e (कि.ग्रा.) = मात्रा × उत्सर्जन फ़ैक्टर।\n" +
    `• दूरी: कि.मी. × फ़ैक्टर (पेट्रोल कार ${0.192} कि.ग्रा./कि.मी., मेट्रो 0.038, बस 0.105)\n` +
    `• ईंधन विधि: ईंधन = कि.मी. ÷ माइलेज; CO₂e = लीटर × ${FUEL_EMISSION_PER_LITRE.petrol} कि.ग्रा./लीटर\n` +
    `• बिजली: kWh × ${GRID_FACTOR.factor} कि.ग्रा./kWh, घर के सदस्यों में बँटती है\n` +
    `• LPG: 14.2 कि.ग्रा. सिलेंडर पर ${LPG_FACTOR_PER_CYLINDER} कि.ग्रा.\n` +
    `• भोजन: दिन × दैनिक अनुमान (शाकाहारी ${DIET_DAILY_KG.vegetarian.factor} कि.ग्रा./दिन)\n` +
    "कोई यात्रा एक साथ दोनों विधियों से नहीं गिनी जाती।",
  transport:
    "परिवहन अक्सर टॉप-3 में होता है। फ़ायदे: अकेली कार की जगह मेट्रो/बस, 2 कि.मी. से कम पैदल/साइकिल, काम एक ही ट्रिप में, और हफ्ते में दो बार कारपूल। अकेली 12 कि.मी. कार ट्रिप ≈ 2.3 कि.ग्रा. CO₂e; वही मेट्रो से ≈ 0.46 कि.ग्रा.",
  energy:
    "बिजली सुझाव: AC 24°C पर (हर +1°C से ~6% बचत), स्टैंडबाय लोड बंद करें, 5-स्टार उपकरण चुनें। साझा घर में उत्सर्जन सदस्यों में अपने-आप बँटते हैं।",
  food:
    "भोजन चुपके से भारी पड़ता है: मांस-प्रधान दिन ≈ 6.8 कि.ग्रा. CO₂e बनाम पौध-आधारित ≈ 2.9 कि.ग्रा.. हफ्ते में 2 पौध-आधारित दिन और भोजन की योजना से बर्बादी घटाएँ।",
  shopping:
    "खरीदारी में निहित उत्सर्जन जुड़ते हैं। खरीद से पहले 30-दिन का नियम, टिकाऊ वस्तुएँ, और बदलने से पहले मरम्मत।",
  trees: (kg: number) =>
    `${kg.toFixed(1)} कि.ग्रा. CO₂e ≈ ${treesEquivalent(kg)} वृक्ष-वर्ष अवशोषण (एक परिपक्व पेड़ ≈ 21 कि.ग्रा./वर्ष)। पेड़ लगाएँ — पर उत्सर्जन कम करना ज़्यादा असरदार है।`,
  goal: (s: ChatStats) => {
    const left = Math.max(0, s.monthlyTarget - s.monthTotal);
    return s.monthTotal <= s.monthlyTarget
      ? `मासिक बजट: ${s.monthTotal.toFixed(1)} / ${s.monthlyTarget} कि.ग्रा. उपयोग — ${left.toFixed(1)} कि.ग्रा. शेष। बहुत बढ़िया!`
      : `मासिक बजट पार: ${s.monthTotal.toFixed(1)} / ${s.monthlyTarget} कि.ग्रा.. Recommendations देखें — सबसे तेज़ रास्ते वहीं हैं।`;
  },
  app:
    "त्वरित टूर: ① गतिविधि जोड़ें → श्रेणी चुनें, मात्रा भरें, CO₂e तुरंत दिखेगा। ② डैशबोर्ड → कुल, चार्ट, समतुल्य। ③ विश्लेषण → दैनिक/साप्ताहिक/मासिक/वार्षिक। ④ सुझाव → रैंक किए कार्य। ⑤ लक्ष्य → बजट, शृंखला, बैज। हिस्ट्री से CSV निर्यात भी।",
  what_is:
    "कार्बन फुटप्रिंट का मतलब है आपकी गतिविधियों से निकलने वाली ग्रीनहाउस गैसें (कि.ग्रा. या टन CO₂-तुल्य में) — सफ़र, ऊर्जा, भोजन, खरीदारी। EcoTrack आपके दर्ज कार्यों से इसका अनुमान लगाता है। यह स्पष्ट रूप से लेबल किए गए अनुमान-फ़ैक्टरों वाला प्रोटोटाइप है, प्रमाणित ऑडिट नहीं।",
  fallback:
    "मैं इनमें मदद कर सकती हूँ: आपका फुटप्रिंट, कटौती के सुझाव, उत्सर्जन फ़ॉक्टर/सूत्र, श्रेणी विभाजन, लक्ष्य, वृक्ष-समतुल्य, और ऐप का उपयोग। इनमें से कोई पूछिए!",
};

export function localReply(history: ChatMessage[], ctx: ChatContext): string {
  const lastUser = [...history].reverse().find((m) => m.role === "user")?.content ?? "";
  const intent = detectIntent(lastUser);
  const hi = ctx.lang === "hi";

  // intents that need personal data
  if (["footprint", "reduce", "trees", "goal", "transport", "energy", "food", "shopping"].includes(intent)) {
    if (!ctx.stats || !ctx.signedIn) return hi ? (HI.noAuth as string) : EN.noAuth;
  }

  switch (intent) {
    case "greet":
      return hi ? (HI.greet as string) : EN.greet;
    case "footprint":
      return hi
        ? (HI.footprint as (s: ChatStats) => string)(ctx.stats!)
        : (EN.footprint as (s: ChatStats) => string)(ctx.stats!);
    case "reduce":
      return reduceTips(ctx.activities, ctx.lang);
    case "formula":
      return hi ? (HI.formula as string) : EN.formula;
    case "transport":
    case "energy":
    case "food":
    case "shopping": {
      const kg = ctx.stats!.byCategory[intent] ?? 0;
      const label = catLabel(intent, ctx.lang);
      const text = hi
        ? (HI[intent] as string)
        : (EN[intent] as string);
      const line = hi
        ? `आपकी ${label} श्रेणी इस महीने: ${kg.toFixed(1)} कि.ग्रा. CO₂e।`
        : `Your ${label} category this month: ${kg.toFixed(1)} kg CO₂e.`;
      return `${line}\n\n${text}`;
    }
    case "trees":
      return hi
        ? (HI.trees as (kg: number) => string)(ctx.stats!.monthTotal)
        : (EN.trees as (kg: number) => string)(ctx.stats!.monthTotal);
    case "goal":
      return hi
        ? (HI.goal as (s: ChatStats) => string)(ctx.stats!)
        : (EN.goal as (s: ChatStats) => string)(ctx.stats!);
    case "app":
      return hi ? (HI.app as string) : EN.app;
    case "what_is":
      return hi ? (HI.what_is as string) : EN.what_is;
    default:
      return hi ? (HI.fallback as string) : EN.fallback;
  }
}

/** Grounded system prompt used when an LLM key is configured. */
export function systemPrompt(ctx: ChatContext): string {
  const facts =
    "Emission factors (illustrative, kg CO2e): grid electricity 0.708/kWh; petrol car 0.192/km; metro 0.038/km; bus 0.105/km; train 0.041/km; LPG 42.8 per 14.2kg cylinder; diets per day plant-based 2.9, vegetarian 3.8, mixed 5.2, meat-heavy 6.8. Formula: CO2e = quantity x factor; fuel method: litres x 2.31 (petrol). Benchmarks: India avg 1.9 t/yr, world 4.7 t/yr, 2030 goal 2.1 t/yr; 1 mature tree absorbs ~21 kg CO2e/yr.";
  const user = ctx.signedIn && ctx.stats
    ? `\nSigned-in user's real data this month: total ${ctx.stats.monthTotal.toFixed(1)} kg, today ${ctx.stats.todayTotal.toFixed(1)} kg, streak ${ctx.stats.streak} days, budget ${ctx.stats.monthlyTarget} kg, categories ${JSON.stringify(ctx.stats.byCategory)}.`
    : "\nNo user data available — do not invent personal numbers; suggest login/demo for personal answers.";
  return (
    `You are EcoSaathi, the assistant inside EcoTrack, a bilingual personal carbon footprint app. ` +
    `Reply in ${ctx.lang === "hi" ? "Hindi (Devanagari), friendly and simple" : "clear English"}. ` +
    `Be honest that EcoTrack is an estimation prototype with illustrative factors, never a certified audit, and never guarantee specific reductions. ` +
    `Keep replies under 130 words, use short bullet points, never output markdown headers. ` +
    facts + user
  );
}
