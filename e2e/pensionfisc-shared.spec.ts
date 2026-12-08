import { expect, test, type Locator, type Page } from "@playwright/test";
import demoData from "../src/content/pensionfisc-demo.json";
import { fiscalYearLabel, parsePensionfiscDemo } from "../src/lib/pensionfisc";
import { indexOfFiscalYear, linkedNote } from "../src/lib/pensionfiscShared";

const PATH = "/tools/pensionfisc/";
const MARKER = "[data-testid='shared-marker']";
const SCRUB_RATIO = { numerator: 10, denominator: 20 } as const;

const parsed = parsePensionfiscDemo(demoData);
if (!parsed.ok) throw new Error(parsed.reason);
const { financing, transition } = parsed.demo;
const financingSeries = financing.grid[0].series;
const transitionSeries = transition.scenarios.central;

const sharedYear = financingSeries[SCRUB_RATIO.numerator].fiscal_year;
const lastFinancingYear = financingSeries[financingSeries.length - 1].fiscal_year;
// A year the Transition chart covers but the Financing chart does not.
const outsideYear = transitionSeries.find((row) => row.fiscal_year > lastFinancingYear + 4)?.fiscal_year;
if (outsideYear === undefined) throw new Error("the transition range does not extend past the financing range");
const outsideIndex = indexOfFiscalYear(transitionSeries, outsideYear) ?? -1;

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

test.describe("shared year marker", () => {
  test("one chart ending its scrub does not wipe the year the other chart is still showing", async ({ page }) => {
    await page.goto(PATH);
    const transitionSlider = await sliderOf(page, "transition-heading");
    await transitionSlider.focus();
    await page.keyboard.press("Home");
    for (let i = 0; i < 5; i += 1) await page.keyboard.press("ArrowRight");
    const transitionYear = transitionSeries[5].fiscal_year;

    const financingSection = section(page, "financing-heading");
    const financingSlider = await sliderOf(page, "financing-heading");
    await expect(financingSection.locator("[data-testid='shared-note']")).toHaveText(linkedNote(transitionYear));
    await hoverAtRatio(page, financingSlider, 0.5);
    await page.mouse.move(0, 0);                     // the pointer leaves Financing; Transition's keyboard scrub is still active

    await expect(transitionSlider).toBeFocused();
    await expect(financingSection.locator("[data-testid='shared-note']")).toHaveText(linkedNote(transitionYear));
  });

  test("scrubbing Financing marks the same fiscal year in Transition without changing its readout", async ({ page }) => {
    await page.goto(PATH);
    const transitionSection = section(page, "transition-heading");
    const transitionSlider = await sliderOf(page, "transition-heading");
    const valueText = await transitionSlider.getAttribute("aria-valuetext");
    const valueNow = await transitionSlider.getAttribute("aria-valuenow");
    const financingSlider = await sliderOf(page, "financing-heading");

    await expect(transitionSection.locator(MARKER)).toHaveCount(0);
    await hoverAtRatio(page, financingSlider, SCRUB_RATIO.numerator / SCRUB_RATIO.denominator);

    expect(fiscalYearLabel(sharedYear)).toBe("FY37");
    await expect(transitionSection.locator(MARKER)).toHaveCount(1);
    await expect(transitionSection.locator(MARKER)).toHaveAttribute("aria-hidden", "true");
    await expect(transitionSection.locator("[data-testid='shared-note']")).toHaveText(linkedNote(sharedYear));
    await expect(transitionSection).toContainText("Linked to FY37");
    await expect(transitionSlider).toHaveAttribute("aria-valuetext", valueText ?? "");
    await expect(transitionSlider).toHaveAttribute("aria-valuenow", valueNow ?? "");
    await expect(transitionSection.locator("[data-scrub-rule='pinned']")).toHaveCount(0);
  });

  test("the marker sits at the year's place on Transition's own range", async ({ page }) => {
    await page.goto(PATH);
    const transitionSlider = await sliderOf(page, "transition-heading");
    const financingSlider = await sliderOf(page, "financing-heading");
    const index = indexOfFiscalYear(transitionSeries, sharedYear);
    if (index === null) throw new Error("FY37 is not in the transition range");

    await hoverAtRatio(page, financingSlider, SCRUB_RATIO.numerator / SCRUB_RATIO.denominator);

    const rule = section(page, "transition-heading").locator("[data-scrub-rule='shared']");
    await expect(rule).toHaveCount(1);
    const box = await transitionSlider.boundingBox();
    const ruleBox = await rule.boundingBox();
    if (!box || !ruleBox) throw new Error("missing boxes");
    expect(Math.abs(ruleBox.x - box.x - (box.width * index) / (transitionSeries.length - 1))).toBeLessThan(1.5);
  });

  test("moving the pointer out of Financing removes the marker and the note", async ({ page }) => {
    await page.goto(PATH);
    const transitionSection = section(page, "transition-heading");
    const financingSlider = await sliderOf(page, "financing-heading");

    await hoverAtRatio(page, financingSlider, SCRUB_RATIO.numerator / SCRUB_RATIO.denominator);
    await expect(transitionSection.locator(MARKER)).toHaveCount(1);
    await page.mouse.move(0, 0);

    await expect(transitionSection.locator(MARKER)).toHaveCount(0);
    await expect(transitionSection).not.toContainText("Linked to");
  });

  test("scrubbing Transition outside Financing's range shows no marker in Financing", async ({ page }) => {
    await page.goto(PATH);
    const financingSection = section(page, "financing-heading");
    const transitionSlider = await sliderOf(page, "transition-heading");

    await hoverAtRatio(page, transitionSlider, outsideIndex / (transitionSeries.length - 1));
    await expect(transitionSlider).toHaveAttribute("aria-valuetext", new RegExp(`^${fiscalYearLabel(outsideYear)}[: ]`));

    await expect(financingSection.locator(MARKER)).toHaveCount(0);
    await expect(financingSection).not.toContainText("Linked to");
  });

  test("scrubbing Transition inside Financing's range marks Financing, and a chart never marks itself", async ({ page }) => {
    await page.goto(PATH);
    const financingSection = section(page, "financing-heading");
    const transitionSection = section(page, "transition-heading");
    const transitionSlider = await sliderOf(page, "transition-heading");
    const index = indexOfFiscalYear(transitionSeries, sharedYear);
    if (index === null) throw new Error("FY37 is not in the transition range");

    await hoverAtRatio(page, transitionSlider, index / (transitionSeries.length - 1));

    await expect(financingSection.locator(MARKER)).toHaveCount(1);
    await expect(financingSection).toContainText("Linked to FY37");
    await expect(transitionSection.locator(MARKER)).toHaveCount(0);
  });

  test("keyboard scrubbing in Financing is shared too", async ({ page }) => {
    await page.goto(PATH);
    const transitionSection = section(page, "transition-heading");
    const financingSlider = await sliderOf(page, "financing-heading");

    await financingSlider.focus();
    await page.keyboard.press("Home");
    await expect(transitionSection.locator(MARKER)).toHaveCount(1);
    await expect(transitionSection).toContainText(`Linked to ${fiscalYearLabel(financingSeries[0].fiscal_year)}`);
    await page.keyboard.press("Escape");

    await expect(transitionSection.locator(MARKER)).toHaveCount(0);
  });

  test("Indexation is not linked", async ({ page }) => {
    await page.goto(PATH);
    const financingSlider = await sliderOf(page, "financing-heading");

    await hoverAtRatio(page, financingSlider, 0.5);

    await expect(section(page, "indexation-heading").locator(MARKER)).toHaveCount(0);
    await expect(section(page, "indexation-heading")).not.toContainText("Linked to");
  });
});
