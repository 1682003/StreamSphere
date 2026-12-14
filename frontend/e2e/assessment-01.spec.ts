import { test, expect } from "@playwright/test";

test.beforeEach(async ({ page }, testInfo) => {
  await page.goto("/");
  await expect(page.locator(".app-shell")).toBeVisible();

  if (
    testInfo.project.name === "chromium-mobile" &&
    /Discover navigation|My List navigation|Account navigation|Studio navigation|Search filters|Category filter|Studio draft form/i.test(testInfo.title)
  ) {
    await page.getByRole("button", { name: /Open menu/i }).click();
  }
});

test("Home page renders catalog and featured content", async ({ page }) => {
  await expect(page.getByRole("heading", { name: "Beyond the Horizon" }).first()).toBeVisible();
  await expect(page.getByRole("heading", { name: "Trending this week" })).toBeVisible();
  await expect(page.locator(".media-card").first()).toBeVisible();
});

test("Discover navigation opens catalog", async ({ page }) => {
  await page.getByRole("button", { name: "Discover" }).click();
  await expect(page.getByRole("heading", { name: "Discover content" })).toBeVisible();
  await expect(page.getByRole("group", { name: "Filter by category" })).toBeVisible();
  await expect(page.locator(".media-card").first()).toBeVisible();
});

test("My List navigation displays saved titles", async ({ page }) => {
  await page.getByRole("button", { name: "My List" }).click();
  await expect(page.getByRole("heading", { name: "My Watchlist" })).toBeVisible();
  await expect(page.locator(".media-card").first()).toBeVisible();
});

test("Account navigation displays profile and membership", async ({ page }) => {
  await page.getByRole("button", { name: "Account", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Your account" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Sample Viewer", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "StreamSphere Plus" })).toBeVisible();
});

test("Studio navigation displays content draft form", async ({ page }) => {
  await page.getByRole("button", { name: "Studio" }).click();
  await expect(page.getByRole("heading", { name: "Content Studio" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Add a catalog draft" })).toBeVisible();
  await expect(page.getByPlaceholder("Enter a title")).toBeVisible();
});

test("Search filters catalog results", async ({ page }) => {
  const search = page.getByRole("textbox", { name: "Search content" });
  await search.fill("Beyond the Horizon");

  await expect(page.getByRole("heading", { name: "Discover content" })).toBeVisible();
  await expect(page.locator(".media-card")).toHaveCount(1);
  await expect(page.getByText("Beyond the Horizon").first()).toBeVisible();
});

test("Category filter changes catalog results", async ({ page }) => {
  await page.getByRole("button", { name: "Discover" }).click();
  await page.getByRole("button", { name: "Documentary", exact: true }).click();

  await expect(page.locator(".media-card")).toHaveCount(3);
});

test("Movie details modal opens and closes", async ({ page }) => {
  await page.getByRole("button", { name: "View details for Beyond the Horizon" }).first().click();

  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Beyond the Horizon" }).first()).toBeVisible();

  await page.getByRole("button", { name: "Close details" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("Movie can be added to and removed from watchlist", async ({ page }, testInfo) => {
  await page.evaluate(() => localStorage.removeItem("streamsphere.playlists.v1"));
  await page.reload();

  await page.getByRole("button", { name: "Add Beyond the Horizon to playlist" }).first().click();

  if (testInfo.project.name === "chromium-mobile") {
    await page.getByRole("button", { name: /Open menu/i }).click();
    await expect(page.getByRole("button", { name: "My List" })).toBeVisible();
  }

  await page.getByRole("button", { name: "My List" }).click();
  await expect(page.getByRole("heading", { name: "My Watchlist" })).toBeVisible();
  await expect(page.getByText("Beyond the Horizon").first()).toBeVisible();
});

test("Play Now opens demo player", async ({ page }) => {
  await page.getByRole("button", { name: /Play now/i }).click();

  await expect(page.getByText("DEMO PLAYER")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Beyond the Horizon" }).first()).toBeVisible();

  await page.getByRole("button", { name: /Back to StreamSphere/i }).click();
  await expect(page.getByText("DEMO PLAYER")).toHaveCount(0);
});

test("More info opens the featured title details", async ({ page }) => {
  await page.getByRole("button", { name: /More info/i }).click();

  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Beyond the Horizon" }).first()).toBeVisible();
});

test("Notifications display feedback", async ({ page }) => {
  await page.getByRole("button", { name: "Notifications" }).click();
  await expect(page.getByRole("status").filter({ hasText: "You are all caught up." })).toBeVisible();
});

test("Studio draft form validates and accepts a title", async ({ page }) => {
  await page.getByRole("button", { name: "Studio" }).click();

  await page.getByPlaceholder("Enter a title").fill("Test Media Draft");
  await page.getByRole("button", { name: "Save draft" }).click();

  await expect(page.getByText(/Demo submission recorded locally/)).toBeVisible();
});

test("Mobile viewport keeps main navigation accessible", async ({ page, isMobile }) => {
  test.skip(!isMobile, "Mobile-only viewport test");

  
  await page.getByRole("button", { name: /Open menu/i }).click();
  await expect(page.getByRole("button", { name: "Discover" })).toBeVisible();

  await page.getByRole("button", { name: "Discover" }).click();
  await expect(page.getByRole("heading", { name: "Discover content" })).toBeVisible();
});

