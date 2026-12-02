import { expect, test } from "@playwright/test";
import type { PlanResponse } from "@/lib/plan-types";

const now = Date.now();
const min = (m: number) => now + m * 60_000;

const trip = {
  id: "e2e",
  name: "E2E commute",
  mine: { mode: "bus", rt: "66", dir: "Eastbound", rtName: "Chicago" },
  options: [
    { mode: "bus", rt: "9", dir: "Northbound", rtName: "Ashland" },
    { mode: "train", line: "Blue", trDr: "1" },
  ],
};

const stop = (id: string, name: string) => ({
  id,
  name,
  lat: 41.9,
  lon: -87.66,
});

const plan: PlanResponse = {
  generatedAt: now,
  mine: {
    label: "#66 Chicago Eastbound",
    vehicleId: "1234",
    nextStop: "Damen",
    destination: "Navy Pier",
  },
  options: [
    {
      ok: true,
      label: "#9 Ashland Northbound",
      noTransferPoints: false,
      best: {
        alight: { ...stop("a1", "Ashland"), eta: min(6) },
        board: stop("b1", "Ashland & Chicago"),
        walkS: 90,
        readyAt: min(7.5),
        catch: { time: min(10), vehicle: "8001", destination: "Irving Park" },
        waitS: 150,
        tight: false,
        backups: [
          { time: min(13), vehicle: "8002", destination: "Irving Park" },
          { time: min(25), vehicle: "8003", destination: "Irving Park" },
        ],
      },
      alternatives: [
        {
          alight: { ...stop("a0", "Damen"), eta: min(2) },
          board: stop("b0", "Damen & Chicago"),
          walkS: 300,
          readyAt: min(7),
          catch: null,
          waitS: null,
          tight: false,
          backups: [],
        },
      ],
    },
    {
      ok: true,
      label: "Blue Line toward O'Hare",
      noTransferPoints: false,
      best: {
        alight: { ...stop("a2", "Milwaukee"), eta: min(4) },
        board: stop("40170", "Chicago"),
        walkS: 120,
        readyAt: min(6),
        catch: {
          time: min(8.5),
          vehicle: "121",
          destination: "O'Hare",
          scheduled: true,
        },
        waitS: 150,
        tight: true,
        backups: [],
      },
      alternatives: [],
    },
  ],
};

test("redirects to login and blocks the API when signed out", async ({
  page,
  request,
}) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/login$/);
  const res = await request.post("/api/plan", { data: {} });
  expect(res.status()).toBe(401);
});

async function signIn(page: import("@playwright/test").Page) {
  await page.goto("/login");
  await page.getByLabel("Passcode").fill("e2e-passcode");
  await page.getByRole("button", { name: "Unlock" }).click();
  await expect(page.getByRole("link", { name: "New trip" })).toBeVisible();
}

test("vehicle picker lists the stop each bus is approaching", async ({
  page,
}) => {
  await signIn(page);
  await page.evaluate(
    (t) => localStorage.setItem("ttc:trips", JSON.stringify([t])),
    trip,
  );
  await page.route("**/api/vehicles?**", (route) =>
    route.fulfill({
      json: {
        vehicles: [
          {
            id: "1501",
            lat: 41.896,
            lon: -87.67,
            destination: "Navy Pier",
            nextStop: "Damen",
            approaching: true,
            delayed: false,
          },
          {
            id: "1502",
            lat: 41.896,
            lon: -87.7,
            destination: "Navy Pier",
            nextStop: "Kedzie",
            approaching: false,
            delayed: true,
          },
        ],
      },
    }),
  );

  await page.goto("/trip/e2e");
  await expect(page.getByText("Arriving at Damen")).toBeVisible();
  await expect(page.getByText("Next: Kedzie")).toBeVisible();
  await page.getByText("Next: Kedzie").click();
  await page.getByRole("button", { name: "Track this bus" }).click();
  await expect(page).toHaveURL(/\/trip\/e2e\?v=1502$/);
});

test("shows both transfer options side by side", async ({ page }) => {
  await signIn(page);

  await page.evaluate(
    (t) => localStorage.setItem("ttc:trips", JSON.stringify([t])),
    trip,
  );
  await page.route("**/api/plan", (route) => route.fulfill({ json: plan }));

  await page.goto("/trip/e2e?v=1234");
  const cards = page.locator("section");
  await expect(cards).toHaveCount(2);
  await expect(cards.nth(0)).toContainText("A. #9 Ashland Northbound");
  await expect(cards.nth(0)).toContainText("Ashland & Chicago");
  await expect(cards.nth(0)).toContainText("#8001 to Irving Park");
  await expect(cards.nth(1)).toContainText("B. Blue Line toward O'Hare");
  await expect(cards.nth(0)).toContainText("+3 min later");
  await expect(cards.nth(0)).toContainText("then +15 min later");
  await expect(cards.nth(1)).toContainText("none predicted yet");
  await expect(cards.nth(1)).toContainText("tight");
  await expect(cards.nth(1)).toContainText("(scheduled)");
  await expect(page.getByText("Next stop: Damen")).toBeVisible();
  await page.screenshot({ path: "test-results/trip-live.png", fullPage: true });
});
