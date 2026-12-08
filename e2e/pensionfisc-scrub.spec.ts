import { expect, test, type Locator, type Page } from "@playwright/test";
import demoData from "../src/content/pensionfisc-demo.json";
import { findScenario, fiscalYearLabel, parsePensionfiscDemo, type IncreaseMethod } from "../src/lib/pensionfisc";
import { financingReadout, growthBand, transitionReadout } from "../src/lib/pensionfiscFinancing";

const PATH = "/tools/pensionfisc/";
const SCRUB_RATIO = { numerator: 10, denominator: 20 } as const;

const parsed = parsePensionfiscDemo(demoData);
if (!parsed.ok) throw new Error(parsed.reason);
const { financing, transition } = parsed.demo;

/** Expected numbers come from the imported JSON through the same selectors the components use. */
function financingAt(index: number, increase_method: IncreaseMethod = financing.defaults.increase_method) {
  const selection = { ...financing.defaults, increase_method };
  const scenario = findScenario(financing.grid, selection);
  if (!scenario) throw new Error("scenario missing from the grid");
  const readout = financingReadout(scenario, growthBand(financing.grid, selection), index);
  if (!readout) throw new Error("no readout");
  return { scenario, readout };
}

const central = transition.scenarios.central;

const PANELS = [
  { name: "financing", section: "financing-heading", count: financing.grid[0].series.length, fiscalYearAt: (i: number) => financing.grid[0].series[i].fiscal_year },
  { name: "transition", section: "transition-heading", count: central.length, fiscalYearAt: (i: number) => central[i].fiscal_year },
] as const;

function section(page: Page, headingId: string): Locator {
  return page.locator(`section[aria-labelledby='${headingId}']`);
}

async function sliderOf(page: Page, headingId: string): Promise<Locator> {
  const slider = section(page, headingId).getByRole("slider");
  await slider.scrollIntoViewIfNeeded();
  return slider;
}

async function hoverAtRatio(page: Page, slider: Locator, ratio: number): Promise<void> {
  const box = await slider.boundingBox();
  if (!box) throw new Error("the chart has no box");
  await page.mouse.move(box.x + box.width * ratio, box.y + box.height / 2);
}

test.describe("financing band", () => {
  test("is graded, and its caption says it is not a confidence interval", async ({ page }) => {
    await page.goto(PATH);
    const financingSection = section(page, "financing-heading");

    await expect(financingSection.locator("[data-testid='growth-band']")).toHaveCount(1);
    expect(await financingSection.locator("[data-band-layer]").count()).toBeGreaterThan(1);
    const caption = financingSection.locator("figcaption");
    await expect(caption).toContainText("not a confidence interval");
    await expect(caption).toContainText("fades with distance");
    await expect(caption).toContainText("not more likely");
    await expect(caption).not.toContainText(/forecast|saving|will be/i);
    await expect(financingSection.getByText("2% growth")).toBeVisible();
    await expect(financingSection.getByText("5% growth")).toBeVisible();
  });
});

test.describe("financing scrub", () => {
  test("hovering at ratio 10/20 shows the default scenario's FY37 values from the data", async ({ page }) => {
    await page.goto(PATH);
    const financingSection = section(page, "financing-heading");
    const slider = await sliderOf(page, "financing-heading");
    const { scenario, readout } = financingAt(10);

    await hoverAtRatio(page, slider, SCRUB_RATIO.numerator / SCRUB_RATIO.denominator);

    expect(fiscalYearLabel(scenario.series[10].fiscal_year)).toBe("FY37");
    await expect(financingSection.locator("dl")).toContainText(readout.rows[2].value);
    for (const row of readout.rows) {
      await expect(financingSection.locator("dl")).toContainText(row.value);
    }
    await expect(financingSection).toContainText(readout.title);
    await expect(financingSection).toContainText(readout.bandNote ?? "");
    await expect(slider).toHaveAttribute("aria-valuetext", readout.valueText);
    await expect(financingSection.locator("[data-scrub-rule='hover']")).toHaveCount(1);
  });

  test("moving the pointer away returns the readout to the last year", async ({ page }) => {
    await page.goto(PATH);
    const slider = await sliderOf(page, "financing-heading");
    const last = financing.grid[0].series.length - 1;

    await hoverAtRatio(page, slider, 0.5);
    await expect(slider).toHaveAttribute("aria-valuetext", new RegExp(`^${fiscalYearLabel(financing.grid[0].series[10].fiscal_year)}: `));
    await page.mouse.move(0, 0);

    await expect(slider).toHaveAttribute("aria-valuenow", String(last));
  });
});

for (const panel of PANELS) {
  test(`${panel.name}: keyboard End, ArrowLeft and Escape move the shown year`, async ({ page }) => {
    await page.goto(PATH);
    const slider = await sliderOf(page, panel.section);
    const last = panel.count - 1;
    const label = (i: number) => new RegExp(`^${fiscalYearLabel(panel.fiscalYearAt(i))}[: ]`);

    await slider.focus();
    await page.keyboard.press("Home");
    await expect(slider).toHaveAttribute("aria-valuetext", label(0));
    await page.keyboard.press("End");
    await expect(slider).toHaveAttribute("aria-valuetext", label(last));
    await page.keyboard.press("ArrowLeft");
    await expect(slider).toHaveAttribute("aria-valuetext", label(last - 1));
    await page.keyboard.press("Escape");

    await expect(slider).toHaveAttribute("aria-valuetext", label(last));
    await expect(slider).toHaveAttribute("aria-valuenow", String(last));
  });
}

test("financing: a pinned year survives a radio change and highlights its milestone row", async ({ page }) => {
  await page.goto(PATH);
  const financingSection = section(page, "financing-heading");
  const slider = await sliderOf(page, "financing-heading");
  const milestones = financingSection.locator("table", { has: page.locator("caption", { hasText: "Milestones" }) });

  await hoverAtRatio(page, slider, SCRUB_RATIO.numerator / SCRUB_RATIO.denominator);
  await expect(slider).toHaveAttribute("aria-valuenow", String(SCRUB_RATIO.numerator));
  await page.mouse.down();
  await page.mouse.up();
  await page.mouse.move(0, 0);

  await expect(financingSection.locator("[data-scrub-rule='pinned']")).toHaveCount(1);
  await expect(milestones.locator("tr[aria-current='true']")).toHaveCount(1);
  await expect(milestones.locator("tr[aria-current='true']")).toContainText("FY37");

  await financingSection.getByRole("radio", { name: /Increases compound/ }).check();

  const compounded = financingAt(10, "compounding");
  await expect(financingSection.locator("[data-scrub-rule='pinned']")).toHaveCount(1);
  await expect(financingSection).toContainText(compounded.readout.title);
  await expect(financingSection.locator("dl")).toContainText(compounded.readout.rows[1].value);
  await expect(milestones.locator("tr[aria-current='true']")).toContainText("FY37");
});

test("transition: a pinned year survives a scenario change", async ({ page }) => {
  await page.goto(PATH);
  const transitionSection = section(page, "transition-heading");
  const slider = await sliderOf(page, "transition-heading");
  const longer = transition.scenarios["career_years=38"];
  const index = Math.round((central.length - 1) / 2);

  await hoverAtRatio(page, slider, 0.5);
  await expect(slider).toHaveAttribute("aria-valuenow", String(index));
  await page.mouse.down();
  await page.mouse.up();
  await page.mouse.move(0, 0);
  await transitionSection.getByRole("radio", { name: "Longer careers (38 years)" }).check();

  const readout = transitionReadout(longer, central, index);
  await expect(transitionSection.locator("[data-scrub-rule='pinned']")).toHaveCount(1);
  await expect(transitionSection).toContainText(readout?.title ?? "");
  await expect(transitionSection.locator("dl")).toContainText(readout?.rows[2].value ?? "");
});

for (const panel of PANELS) {
  test(`${panel.name}: the chart pans vertically but does not capture horizontal drags as scroll`, async ({ page }) => {
    await page.goto(PATH);
    const slider = await sliderOf(page, panel.section);

    expect(await slider.evaluate((el) => getComputedStyle(el).touchAction)).toBe("pan-y");
  });

  test(`${panel.name}: a touch drag scrubs without scrolling the page`, async ({ page, browserName, hasTouch }) => {
    test.skip(!hasTouch || browserName !== "chromium", "touch dispatch uses the Chrome DevTools protocol on a touch project");
    await page.goto(PATH);
    const slider = await sliderOf(page, panel.section);
    const box = await slider.boundingBox();
    if (!box) throw new Error("the chart has no box");
    const scrollBefore = await page.evaluate(() => window.scrollY);
    const y = box.y + box.height / 2;
    const cdp = await page.context().newCDPSession(page);

    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: box.x + box.width * 0.25, y }] });
    await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: box.x + box.width * 0.5, y }] });
    await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: box.x + box.width * 0.75, y }] });
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });

    const index = Math.round((panel.count - 1) * 0.75);
    await expect(slider).toHaveAttribute("aria-valuetext", new RegExp(`^${fiscalYearLabel(panel.fiscalYearAt(index))}[: ]`));
    expect(await page.evaluate(() => window.scrollY)).toBe(scrollBefore);
    // The value stays after the finger lifts, with a Clear control.
    await expect(section(page, panel.section).getByRole("button", { name: "Clear" })).toBeVisible();
  });
}

test.describe("reduced motion", () => {
  test("a previewed financing ghost has no transition under reduced motion, and fades otherwise", async ({ page }) => {
    const growthHigh = /5% a year.*high/;
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(PATH);
    const financingSection = section(page, "financing-heading");
    await financingSection.scrollIntoViewIfNeeded();
    await financingSection.getByRole("radio", { name: growthHigh }).hover();
    const ghost = financingSection.locator("[data-ghost]");

    await expect(ghost).toHaveCount(1);
    expect(parseFloat(await ghost.evaluate((el) => getComputedStyle(el).transitionDuration))).toBeLessThan(0.001);

    await page.emulateMedia({ reducedMotion: "no-preference" });
    expect(await ghost.evaluate((el) => getComputedStyle(el).transitionDuration)).toBe("0.15s");
  });

  test("the transition's central-case ghost has no transition under reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(PATH);
    const ghost = section(page, "transition-heading").locator("[data-ghost='central']");

    expect(parseFloat(await ghost.evaluate((el) => getComputedStyle(el).transitionDuration))).toBeLessThan(0.001);
  });
});
