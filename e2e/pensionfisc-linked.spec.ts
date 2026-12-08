import { expect, test, type Locator, type Page } from "@playwright/test";
import demoData from "../src/content/pensionfisc-demo.json";
import { findOption, parsePensionfiscDemo } from "../src/lib/pensionfisc";
import { fiscalYearReadout, monthReadout } from "../src/lib/pensionfiscIndexation";
import { previewOption, previewReadout } from "../src/lib/pensionfiscOptions";

const PATH = "/tools/pensionfisc/";

const parsed = parsePensionfiscDemo(demoData);
if (!parsed.ok) throw new Error(parsed.reason);
const { indexation, options } = parsed.demo;
const path = indexation.real_value_path;
const lastMonth = path.length - 1;

/** Expected text comes from the imported JSON through the same selectors the components use. */
function expectedFiscalYear(fiscalYear: number) {
  const readout = fiscalYearReadout(path, fiscalYear);
  if (!readout) throw new Error(`FY${fiscalYear} has no months`);
  return readout;
}

function expectedMonth(index: number) {
  const readout = monthReadout(path, index);
  if (!readout) throw new Error(`no month at ${index}`);
  return readout;
}

function section(page: Page, headingId: string): Locator {
  return page.locator(`section[aria-labelledby='${headingId}']`);
}

test.describe("indexation: rows and months are linked", () => {
  test("hovering the FY24 row shows its months in the real-value readout and shades them", async ({ page }) => {
    await page.goto(PATH);
    const indexationSection = section(page, "indexation-heading");
    const readout = indexationSection.getByTestId("real-value-readout");
    const fy24 = expectedFiscalYear(2024);
    await indexationSection.locator("li[data-fiscal-year='2024']").scrollIntoViewIfNeeded();

    await indexationSection.locator("li[data-fiscal-year='2024']").hover();

    expect(fy24.title).toContain("Jul 2023 to Jun 2024");
    await expect(readout).toContainText(fy24.title);
    await expect(readout).toContainText(fy24.start);
    await expect(readout).toContainText(fy24.end);
    await expect(indexationSection.getByTestId("real-value-shade")).toBeVisible();
    await expect(indexationSection.getByTestId("real-value-july")).toBeVisible();
    await expect(indexationSection.locator("li[data-fiscal-year='2023'] .opacity-40")).not.toHaveCount(0);
    await expect(indexationSection.locator("li[data-fiscal-year='2024'] .opacity-40")).toHaveCount(0);

    await page.mouse.move(0, 0);

    await expect(indexationSection.getByTestId("real-value-shade")).toHaveCount(0);
    await expect(readout).toContainText(expectedMonth(lastMonth).month);
  });

  test("the partial FY27 says where the data end", async ({ page }) => {
    await page.goto(PATH);
    const indexationSection = section(page, "indexation-heading");
    const fy27 = expectedFiscalYear(2027);

    await indexationSection.locator("li[data-fiscal-year='2027']").hover();

    expect(fy27.partialNote).toBe("data to Sep 2026");
    await expect(indexationSection.getByTestId("real-value-readout")).toContainText(fy27.partialNote ?? "");
  });

  test("a keyboard scrub of the real-value slider reaches the first and last months and lights the matching row", async ({ page }) => {
    await page.goto(PATH);
    const indexationSection = section(page, "indexation-heading");
    const slider = indexationSection.getByRole("slider");
    const readout = indexationSection.getByTestId("real-value-readout");
    await slider.scrollIntoViewIfNeeded();

    await slider.focus();
    await page.keyboard.press("Home");
    await expect(slider).toHaveAttribute("aria-valuetext", expectedMonth(0).valueText);
    await expect(readout).toContainText(expectedMonth(0).month);

    await page.keyboard.press("End");
    await expect(slider).toHaveAttribute("aria-valuetext", expectedMonth(lastMonth).valueText);
    await expect(readout).toContainText(expectedMonth(lastMonth).month);
    await expect(readout).toContainText(expectedMonth(lastMonth).index);
    await expect(indexationSection.locator("li[data-fiscal-year='2027'] .opacity-40")).toHaveCount(0);
    await expect(indexationSection.locator("li[data-fiscal-year='2024'] .opacity-40")).toHaveCount(3);

    await page.keyboard.press("ArrowLeft");
    await expect(slider).toHaveAttribute("aria-valuetext", expectedMonth(lastMonth - 1).valueText);
  });
});

test.describe("options: previewing an unselected choice", () => {
  test("hovering the 36-month average shows a preview and leaves the radio unchecked", async ({ page }) => {
    await page.goto(PATH);
    const optionsSection = section(page, "options-heading");
    const selected = findOption(options.grid, options.defaults);
    const preview = previewOption(options.grid, options.defaults, "averaging_months", 36);
    if (!selected || !preview) throw new Error("option rows missing from the grid");
    const radio = optionsSection.getByRole("radio", { name: /36-month average/ });
    const line = optionsSection.getByTestId("option-preview");
    await radio.scrollIntoViewIfNeeded();

    await optionsSection.locator("label", { hasText: "36-month average" }).hover();

    await expect(line).toHaveText(previewReadout(preview, selected, "averaging_months"));
    await expect(line).toContainText("Preview");
    await expect(radio).not.toBeChecked();
    await expect(optionsSection.getByTestId("cost-ghost")).toHaveCSS("opacity", "1");

    await page.mouse.move(0, 0);

    await expect(line).toHaveText("");
    await expect(optionsSection.getByTestId("cost-ghost")).toHaveCSS("opacity", "0");
    await expect(radio).not.toBeChecked();
  });

  test("a discount-rate preview gives no percentage change", async ({ page }) => {
    await page.goto(PATH);
    const optionsSection = section(page, "options-heading");
    const selected = findOption(options.grid, options.defaults);
    const preview = previewOption(options.grid, options.defaults, "discount_rate", 0.12);
    if (!selected || !preview) throw new Error("option rows missing from the grid");

    await optionsSection.locator("label", { hasText: "12%" }).hover();

    await expect(optionsSection.getByTestId("option-preview")).toHaveText(previewReadout(preview, selected, "discount_rate"));
    await expect(optionsSection.getByTestId("option-preview")).toContainText("not a change in cost");
  });

  test("a part of the present value opens a one-line meaning and its share of the total", async ({ page }) => {
    await page.goto(PATH);
    const optionsSection = section(page, "options-heading");
    const button = optionsSection.getByRole("button", { name: /Lump sum at retirement/ });
    await button.scrollIntoViewIfNeeded();

    await button.click();

    await expect(button).toHaveAttribute("aria-pressed", "true");
    await expect(optionsSection.getByTestId("pv-part-meaning")).toContainText("undiscounted");
    await expect(optionsSection.getByTestId("pv-part-meaning")).toContainText("of the lifetime total");
  });
});
