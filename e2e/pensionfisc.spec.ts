import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const PATH = "/tools/pensionfisc/";

test("loads directly and states what it is not", async ({ page }) => {
  const response = await page.goto(PATH);

  expect(response?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("pensionfisc");
  await expect(page.getByText("not an official estimate", { exact: false }).first()).toBeVisible();
});

test("the indexation tracker shows the audited gaps", async ({ page }) => {
  await page.goto(PATH);
  const section = page.locator("section[aria-labelledby='indexation-heading']");

  await expect(section).toContainText("below the two-year CPI rule in 3 of 5 fiscal years");
  await expect(section).toContainText("−3.2 pp below the rule");
  await expect(section).toContainText("−11.3 pp below the rule");
  await expect(section).toContainText("−7.0%");
});

test("choosing a transition scenario updates the milestones", async ({ page }) => {
  await page.goto(PATH);
  const section = page.locator("section[aria-labelledby='transition-heading']");
  await expect(section).toContainText("Rs1.70 bn");

  await section.getByRole("radio", { name: "Longer careers (38 years)" }).check();

  await expect(section.locator("caption")).toContainText("longer careers (38 years)");
  await expect(section.locator("[aria-live='polite']")).toContainText("Longer careers (38 years)");
});

test("the costing panel states the unverified items and the commutation sign check", async ({ page }) => {
  await page.goto(PATH);
  const section = page.locator("section[aria-labelledby='options-heading']");

  await expect(section).toContainText("Rs13.1 m");
  await expect(section).toContainText("Not included: the unverified retained increases and the medical allowance");
  await expect(section).toContainText("treat it as about zero");
  await expect(section).toContainText("No saving is claimed");
});

test("a three-yearly baseline review raises the lifetime cost and the end-of-horizon share", async ({ page }) => {
  await page.goto(PATH);
  const options = page.locator("section[aria-labelledby='options-heading']");
  await expect(options).toContainText("Rs13.1 m");
  await options.getByRole("radio", { name: /baseline reviewed every 3 years/ }).check();
  await expect(options).toContainText("Rs15.5 m");

  const financing = page.locator("section[aria-labelledby='financing-heading']");
  const milestones = financing.locator("table", { has: page.locator("caption", { hasText: "Milestones" }) });
  await financing.getByRole("radio", { name: /baseline reviewed every 3 years/ }).check();
  await expect(milestones.locator("tbody tr").last()).toContainText("7.7%");
});

test("choosing 36-month averaging lowers the pension and reports the change against current rules", async ({ page }) => {
  await page.goto(PATH);
  const section = page.locator("section[aria-labelledby='options-heading']");
  await expect(section).toContainText("This is the current-rules option");

  await section.getByRole("radio", { name: /36-month average/ }).check();

  await expect(section.locator("[aria-live='polite']")).toContainText("against the current rules");
  await expect(section.locator("[aria-live='polite']")).toContainText("−1.6%");
});

test("the financing view starts at the FY27 budget share and responds to the compounding choice", async ({ page }) => {
  await page.goto(PATH);
  const section = page.locator("section[aria-labelledby='financing-heading']");
  const milestones = section.locator("table", { has: page.locator("caption", { hasText: "Milestones" }) });
  await expect(milestones.locator("tbody tr").first()).toContainText("10.0%");

  const before = await milestones.locator("tbody tr").last().innerText();
  await section.getByRole("radio", { name: /Increases compound/ }).check();

  await expect(milestones.locator("tbody tr").last()).not.toHaveText(before);
  await expect(section).toContainText("cash-flow scenario, not a forecast or a valuation");
});

test("every control group is a labelled fieldset", async ({ page }) => {
  await page.goto(PATH);
  const legends = await page.locator("fieldset legend").allInnerTexts();
  expect(legends).toEqual(expect.arrayContaining(["Commuted share", "Indexation rule", "Discount rate", "Scenario"]));
});

test("scenario radios are keyboard operable", async ({ page }) => {
  await page.goto(PATH);
  const central = page.getByRole("radio", { name: "Central case" });

  await central.focus();
  await page.keyboard.press("ArrowRight");

  await expect(page.getByRole("radio", { name: "Shorter careers (28 years)" })).toBeChecked();
});

test("has no detectable accessibility violations", async ({ page }) => {
  await page.goto(PATH);
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
});
