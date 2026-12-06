import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const PATH = "/tools/longview/";

test("loads directly and shows the reference outputs", async ({ page }) => {
  const response = await page.goto(PATH);

  expect(response?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Longview");
  const overview = page.locator("dl").first();
  await expect(overview).toContainText("$450.00");
  await expect(overview).toContainText("$317.64");
  await expect(overview).toContainText("22.7%");
  const chart = page.locator("figure");
  for (const value of ["$173.06", "$317.64", "$574.17"]) await expect(chart).toContainText(value);
});

test("a preset updates the values and names the assumption that changed", async ({ page }) => {
  await page.goto(PATH);

  await page.getByRole("radio", { name: "Higher discount rate" }).check();

  await expect(page.locator("[aria-live='polite']").first()).toContainText("$263.81");
  await expect(page.locator("[aria-live='polite']").first()).toContainText("25.3%");
  await expect(page.getByText("changed from 9.0%")).toBeVisible();
});

test("presets are keyboard operable", async ({ page }) => {
  await page.goto(PATH);
  const reference = page.getByRole("radio", { name: "Reference" });

  await reference.focus();
  await page.keyboard.press("ArrowRight");

  await expect(page.getByRole("radio", { name: "Lower discount rate" })).toBeChecked();
  await expect(page.locator("[aria-live='polite']").first()).toContainText("$393.87");
});

test("the cash-flow proxy figure opens all four SEC lines behind it, with official filing links", async ({ page }) => {
  await page.goto(PATH);

  await page.getByRole("link", { name: "see the four SEC lines" }).click();

  for (const id of ["operating_cash", "capex", "stock_comp", "lease_principal"]) {
    await expect(page.locator(`#evidence-${id}`)).toHaveAttribute("open", "");
  }
  const evidence = page.locator("#evidence-operating_cash");
  await expect(evidence).toContainText("Net cash from operations");
  await expect(evidence.getByRole("link", { name: /10-Q filed 28 Oct 2026/ }).first()).toHaveAttribute(
    "href",
    "https://www.sec.gov/Archives/edgar/data/789019/000119312526436133/msft-20260930.htm",
  );
});

test("open evidence disclosures pass the accessibility scan", async ({ page }) => {
  await page.goto(PATH);
  await page.locator("details").evaluateAll((all) => all.forEach((d) => ((d as HTMLDetailsElement).open = true)));

  const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
  expect(axe.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
});

test("the portfolio comparison is labelled synthetic and contained in its own scroll region", async ({ page }) => {
  await page.goto(PATH);

  await expect(page.getByText("Synthetic data", { exact: true })).toBeVisible();
  const region = page.getByRole("region", { name: /Portfolio comparison table/ });
  await expect(region).toContainText("SYN_US_BOND");
  await expect(region).toContainText("+1.05 pp");
});

test("the page makes no request outside this site", async ({ page }) => {
  const external: string[] = [];
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (!["127.0.0.1", "localhost"].includes(url.hostname) && url.protocol !== "data:") external.push(request.url());
  });

  await page.goto(PATH);
  await page.getByRole("radio", { name: "Lower terminal growth" }).check();
  await page.getByRole("link", { name: "see the four SEC lines" }).click();

  expect(external).toEqual([]);
});
