import { chromium } from "playwright";

const BASE = process.env.BASE_URL ?? "https://3000-isdjju0xhgq6td9pu7he8.e2b.app";
let passed = 0;
let failed = 0;
const results = [];

function check(name, condition, detail = "") {
  const ok = Boolean(condition);
  results.push({ name, ok, detail });
  ok ? passed++ : failed++;
  console.log(`${ok ? "PASS" : "FAIL"} | ${name}${detail ? ` | ${detail}` : ""}`);
}

async function waitText(page, re, timeout = 20000) {
  await page.waitForFunction(
    ({ source, flags }) => new RegExp(source, flags).test(document.body?.innerText ?? ""),
    { source: re.source, flags: re.flags },
    { timeout }
  );
}

const browser = await chromium.launch({
  executablePath: process.env.CHROME_EXECUTABLE_PATH,
});

/* ------------------------ desktop demo-user journey ----------------------- */
{
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    permissions: ["clipboard-read", "clipboard-write"],
  });
  const page = await context.newPage();
  const runtimeErrors = [];
  const requestFailures = [];
  page.on("pageerror", (e) => runtimeErrors.push(e.message));
  page.on("requestfailed", (r) => {
    const error = r.failure()?.errorText;
    if (error !== "net::ERR_ABORTED") {
      requestFailures.push(`${r.method()} ${r.url()} ${error}`);
    }
  });

  await page.goto(BASE, { waitUntil: "networkidle", timeout: 70000 });
  check("welcome page title", (await page.title()).includes("EcoTrack"));
  check("welcome primary CTA visible", await page.getByRole("link", { name: /get started/i }).first().isVisible());
  check("demo CTA visible", await page.getByRole("button", { name: /demo account/i }).isVisible());

  await page.getByRole("button", { name: /dark theme/i }).click();
  check("public dark-theme toggle", await page.evaluate(() => document.documentElement.classList.contains("dark")));
  await page.getByRole("button", { name: /हिंदी/ }).click();
  await page.waitForTimeout(400);
  check("public Hindi translation", (await page.textContent("body")).includes("अपने दिन"));
  await page.getByRole("button", { name: /English/ }).click();
  await waitText(page, /Track the carbon behind your day/i);

  await page.getByRole("button", { name: /demo account/i }).click();
  await page.waitForURL("**/dashboard", { timeout: 30000 });
  await waitText(page, /Hello, Demo/i, 30000);
  await page.waitForTimeout(3500);
  const dashBody = (await page.textContent("body")) ?? "";
  check("demo direct login reaches dashboard", /Hello, Demo/i.test(dashBody));
  check("demo banner shown", /Demo account/i.test(dashBody));
  check("dashboard emissions metrics shown", /Today.s emissions|This month|Avg per day/.test(dashBody));
  check("dashboard goal progress shown", /Monthly carbon budget/.test(dashBody));
  check("real-world equivalents shown", /tree-years of absorption/.test(dashBody));
  check("interactive explorer rendered", /Interactive explorer/.test(dashBody));
  check("dashboard charts render SVG", (await page.locator(".recharts-wrapper svg").count()) >= 2, `charts=${await page.locator(".recharts-wrapper svg").count()}`);

  await page.getByRole("button", { name: /Electricity & Energy/i }).first().click();
  await page.waitForTimeout(650);
  check("impact explorer category interaction", /Set AC to 24/.test((await page.textContent("body")) ?? ""));

  await page.getByRole("button", { name: /quick actions/i }).click();
  await page.waitForTimeout(450);
  check("floating quick-action menu opens", await page.getByRole("link", { name: /Calculator/i }).last().isVisible());
  await page.getByRole("button", { name: /close quick actions/i }).click();

  // Dark mode was selected before login; verify persistence after auth + reload.
  check("theme persists after demo login", await page.evaluate(() => document.documentElement.classList.contains("dark")));
  await page.reload({ waitUntil: "networkidle" });
  check("theme persists after reload", await page.evaluate(() => document.documentElement.classList.contains("dark")));

  await page.getByRole("button", { name: /Switch language/i }).click();
  await waitText(page, /नमस्ते, Demo/i);
  check("authenticated Hindi switch", ((await page.textContent("body")) ?? "").includes("इंटरैक्टिव एक्सप्लोरर"));
  await page.reload({ waitUntil: "networkidle" });
  check("language persists after reload", ((await page.textContent("body")) ?? "").includes("नमस्ते"));
  await page.getByRole("button", { name: /Switch language/i }).click();
  await waitText(page, /Hello, Demo/i);

  // Major route navigation via desktop sidebar.
  const routes = [
    ["Analytics", "/analytics", /Analytics/],
    ["Recommendations", "/recommendations", /Personalised recommendations/],
    ["Goals & Badges", "/goals", /Goals & achievements/],
    ["Community", "/community", /Community impact/],
    ["History", "/activities", /Activity history/],
    ["Calculator", "/calculator", /Calculator/],
    ["About & Methodology", "/about", /About & methodology/],
    ["Profile", "/profile", /Profile & settings/],
  ];
  for (const [name, path, heading] of routes) {
    const link = page.getByRole("link", { name: new RegExp(`^${String(name).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") }).first();
    await link.click();
    await page.waitForURL(`**${path}`, { timeout: 15000 });
    await waitText(page, heading, 15000);
    check(`desktop navigation: ${name}`, page.url().endsWith(path));
  }

  // Key controls on analytics, recommendations, goals, and community.
  await page.goto(`${BASE}/analytics`, { waitUntil: "networkidle" });
  const weekFilter = page.getByRole("button", { name: /This week/i });
  await weekFilter.click();
  await page.waitForTimeout(700);
  check(
    "analytics period filter",
    ((await weekFilter.getAttribute("class")) ?? "").includes("bg-forest")
  );

  await page.goto(`${BASE}/recommendations`, { waitUntil: "networkidle" });
  check("recommendations populated from demo data", (await page.locator("button").filter({ hasText: /Mark as done|Done/ }).count()) > 0);

  await page.goto(`${BASE}/goals`, { waitUntil: "networkidle" });
  const goalBody = (await page.textContent("body")) ?? "";
  check("goals budget controls", /Monthly carbon budget/.test(goalBody));
  check("weekly challenge visible", /Weekly eco-challenge/.test(goalBody));
  check("achievement badges visible", /First Step/.test(goalBody));

  await page.goto(`${BASE}/community`, { waitUntil: "networkidle" });
  check("community aggregate cards", /CO₂e tracked together/.test((await page.textContent("body")) ?? ""));
  check("community chart renders", (await page.locator(".recharts-wrapper").count()) >= 2);

  check("desktop has no runtime errors", runtimeErrors.length === 0, runtimeErrors.join(" | "));
  check("desktop has no failed requests", requestFailures.length === 0, requestFailures.join(" | "));
  await context.close();
}

/* ------------------------ real user lifecycle via UI ----------------------- */
{
  const context = await browser.newContext({ viewport: { width: 1280, height: 850 } });
  const page = await context.newPage();
  const runtimeErrors = [];
  page.on("pageerror", (e) => runtimeErrors.push(e.message));
  const email = `ui-audit-${Date.now()}@example.com`;
  const password = "secure123";

  await page.goto(`${BASE}/signup`, { waitUntil: "networkidle" });
  await page.getByLabel(/Full name/i).fill("UI Audit User");
  await page.getByLabel(/^Email$/i).fill(email);
  await page.getByLabel(/^Password$/i).fill(password);
  await page.getByLabel(/Confirm password/i).fill(password);
  await page.getByRole("button", { name: /^Sign up$/i }).click();
  await page.waitForURL("**/dashboard", { timeout: 25000 });
  await waitText(page, /Hello, UI/i, 25000);
  check("UI signup flow", page.url().endsWith("/dashboard"));
  check("new-account empty state", /Log your first activity/i.test((await page.textContent("body")) ?? ""));

  // Add activity form using default petrol-car values (10 km = 1.92 kg).
  await page.goto(`${BASE}/activities/new`, { waitUntil: "networkidle" });
  const formBody = (await page.textContent("body")) ?? "";
  check("add-activity form categories", ["Transportation", "Electricity", "Food", "Shopping"].every((x) => formBody.includes(x)));
  check("live carbon result", /1\.92/.test(formBody));
  await page.getByLabel(/Notes/i).fill("UI audit commute");
  await page.getByRole("button", { name: /Save activity/i }).click();
  await page.waitForURL("**/activities", { timeout: 15000 });
  await waitText(page, /Petrol car/i, 15000);
  check("UI add activity and history update", /UI audit commute/.test((await page.textContent("body")) ?? ""));

  // Search/filter controls.
  await page.getByPlaceholder(/Search/i).fill("UI audit");
  await page.waitForTimeout(700);
  check("history search UI", /UI audit commute/.test((await page.textContent("body")) ?? ""));
  await page.getByRole("button", { name: /^Transportation$/i }).click();
  await page.waitForTimeout(650);
  check("history category filter UI", /Petrol car/.test((await page.textContent("body")) ?? ""));

  // Calculator live update.
  await page.goto(`${BASE}/calculator`, { waitUntil: "networkidle" });
  const distance = page.getByLabel(/Distance \(km\)/i);
  await distance.fill("20");
  await page.waitForTimeout(450);
  check("calculator live recomputation", /3\.84/.test((await page.textContent("body")) ?? ""));

  // Analytics now has data.
  await page.goto(`${BASE}/analytics`, { waitUntil: "networkidle" });
  await page.waitForTimeout(1100);
  check("analytics reflects saved data", /1\.9|1\.92/.test((await page.textContent("body")) ?? ""));

  // Profile update via UI.
  await page.goto(`${BASE}/profile`, { waitUntil: "networkidle" });
  const nameInput = page.getByLabel(/Full name/i);
  await nameInput.fill("UI Audit Updated");
  const goalInput = page.getByLabel(/Monthly carbon budget/i);
  await goalInput.fill("88");
  await page.getByRole("button", { name: /Save changes/i }).click();
  await page.waitForTimeout(750);
  check("profile save confirmation", /Profile updated/.test((await page.textContent("body")) ?? ""));

  // Logout + login through UI.
  await page.locator("#main").getByRole("button", { name: /Log out/i }).click();
  await page.waitForURL(`${BASE}/`, { timeout: 15000 });
  check("UI logout redirects home", page.url() === `${BASE}/`);
  await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
  await page.getByLabel(/^Email$/i).fill(email);
  await page.getByLabel(/^Password$/i).fill(password);
  await page.getByRole("button", { name: /^Log in$/i }).click();
  await page.waitForURL("**/dashboard", { timeout: 20000 });
  await waitText(page, /Hello, UI/i);
  check("UI login after logout", page.url().endsWith("/dashboard"));

  await page.evaluate(() => fetch("/api/auth/logout", { method: "POST" }));
  await page.goto(`${BASE}/forgot-password`, { waitUntil: "networkidle" });
  await page.getByLabel(/^Email$/i).fill(email);
  await page.getByRole("button", { name: /Send reset link/i }).click();
  await page.getByRole("link", { name: /Open password reset/i }).click();
  await page.waitForURL("**/reset-password?token=*", { timeout: 15000 });
  const resetPassword = "UpdatedSecure456";
  await page.getByLabel(/^New password$/i).fill(resetPassword);
  await page.getByLabel(/^Confirm new password$/i).fill(resetPassword);
  await page.getByRole("button", { name: /Set new password/i }).click();
  await waitText(page, /Your password has been updated/i);
  check("UI forgot-password and reset form", /Your password has been updated/i.test((await page.textContent("body")) ?? ""));

  await page.getByRole("link", { name: /^Log in$/i }).last().click();
  await page.getByLabel(/^Email$/i).fill(email);
  await page.getByLabel(/^Password$/i).fill(resetPassword);
  await page.getByRole("button", { name: /^Log in$/i }).click();
  await page.waitForURL("**/dashboard", { timeout: 20000 });
  await waitText(page, /Hello, UI/i);
  check("UI login with reset password", page.url().endsWith("/dashboard"));

  // Cleanup test account using its authenticated browser request context.
  const del = await page.request.delete(`${BASE}/api/profile`);
  check("browser-test account cleanup", del.ok(), `status=${del.status()}`);
  check("real-user flow has no runtime errors", runtimeErrors.length === 0, runtimeErrors.join(" | "));
  await context.close();
}

/* ---------------- forgot-password form and mobile responsive journey ------- */
{
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));

  await page.goto(`${BASE}/forgot-password`, { waitUntil: "networkidle" });
  await page.getByLabel(/^Email$/i).fill("nobody@example.com");
  await page.getByRole("button", { name: /Send reset link/i }).click();
  await waitText(page, /reset instructions have been sent/i);
  check("forgot-password UI success state", /reset instructions/.test((await page.textContent("body")) ?? ""));

  await page.goto(BASE, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: /demo account/i }).click();
  await page.waitForURL("**/dashboard", { timeout: 25000 });
  await waitText(page, /Hello, Demo/i, 25000);
  await page.waitForTimeout(2500);

  const bottomNav = page.locator("nav.fixed.inset-x-0.bottom-0");
  check("mobile bottom navigation visible", await bottomNav.isVisible());
  check("mobile nav has five items", (await bottomNav.getByRole("link").count()) === 5, `items=${await bottomNav.getByRole("link").count()}`);
  check("mobile quick-action button visible", await page.getByRole("button", { name: /quick actions/i }).isVisible());
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  check("mobile has no horizontal overflow", overflow <= 1, `overflow=${overflow}px`);

  await bottomNav.getByRole("link", { name: /Analytics/i }).click();
  await page.waitForURL("**/analytics", { timeout: 15000 });
  check("mobile bottom-nav route works", page.url().endsWith("/analytics"));

  await page.getByRole("button", { name: /quick actions/i }).click();
  await page.waitForTimeout(400);
  check("mobile speed dial opens", await page.getByRole("link", { name: /Add Activity/i }).last().isVisible());
  check("mobile journey has no runtime errors", errors.length === 0, errors.join(" | "));
  await context.close();
}

await browser.close();
console.log(`SUMMARY | PASS=${passed} FAIL=${failed}`);
if (failed) process.exit(1);
