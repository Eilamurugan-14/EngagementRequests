import { expect, test } from "@playwright/test";

const appUrl = "http://localhost:5173";

async function mockOtherApiCalls(page) {
  await page.route("**/api/**", async (route) => {
    if (new URL(route.request().url()).pathname === "/api/requests") {
      return;
    }

    await route.fulfill({ status: 200, json: [] });
  });
}

async function fillValidRequest(page) {
  await page.locator('input[name="employee"]').fill("Jane Doe");
  await page.locator('select[name="department"]').selectOption("Engineering");
  await page.locator('select[name="category"]').selectOption("Workshop");
  await page.locator('input[name="eventDate"]').fill("2099-12-31");
  await page.locator('input[name="event"]').fill("Planning Session");
  await page.locator('input[name="venue"]').fill("Main Hall");
  await page.locator('input[name="headcount"]').fill("12");
  await page.locator('input[name="budget"]').fill("500");
  await page.locator('input[name="quarter"][value="Q1"]').check();
}

async function dismissReleaseNote(page) {
  const viewLaterButton = page.getByRole("button", {
    name: "View Later",
    exact: true,
  });
  if (await viewLaterButton.isVisible()) {
    await viewLaterButton.click();
  }
}

test("shows a loading state, a retryable error, and the empty state", async ({
  page,
}) => {
  let releaseFirstLoad;
  let markFirstLoadStarted;
  let requestCount = 0;
  const firstLoadGate = new Promise((resolve) => {
    releaseFirstLoad = resolve;
  });
  const firstLoadStarted = new Promise((resolve) => {
    markFirstLoadStarted = resolve;
  });

  await page.route("**/api/**", async (route) => {
    const pathname = new URL(route.request().url()).pathname;
    if (pathname !== "/api/requests") {
      await route.fulfill({ status: 200, json: [] });
      return;
    }

    requestCount += 1;
    if (requestCount <= 2) {
      if (requestCount === 1) {
        markFirstLoadStarted();
      }
      await firstLoadGate;
      await route.fulfill({ status: 503, json: { message: "Unavailable" } });
      return;
    }

    await route.fulfill({ status: 200, json: [] });
  });

  await page.goto(`${appUrl}/requests`);
  await firstLoadStarted;
  await dismissReleaseNote(page);
  await expect(page.getByText("Loading requests...", { exact: true })).toBeVisible();
  releaseFirstLoad();

  await expect(page.getByRole("alert")).toContainText(
    "Couldn't load engagement requests."
  );
  await page.getByRole("button", { name: "Retry" }).click();
  await expect(
    page.getByRole("heading", { name: "No requests yet" })
  ).toBeVisible();
});

test("distinguishes no search matches and can clear the search", async ({
  page,
}) => {
  await mockOtherApiCalls(page);
  await page.route("**/api/requests", async (route) => {
    await route.fulfill({
      status: 200,
      json: [
        {
          id: 101,
          employee: "Jane Doe",
          department: "Engineering",
          category: "Workshop",
          event: "Planning Session",
          eventDate: "2099-12-31",
          budget: 500,
          status: "Pending Manager",
        },
      ],
    });
  });

  await page.goto(`${appUrl}/requests`);
  await dismissReleaseNote(page);
  await expect(page.getByText("Jane Doe", { exact: true })).toBeVisible();
  await page
    .getByPlaceholder("Search by Employee, Category or Event")
    .fill("No matching person");

  await expect(
    page.getByText("No requests match “No matching person”.", { exact: true })
  ).toBeVisible();
  await page.getByRole("button", { name: "Clear search" }).click();
  await expect(page.getByText("Jane Doe", { exact: true })).toBeVisible();
});

test("prevents duplicate submissions and confirms a successful save", async ({
  page,
}) => {
  let releaseSubmission;
  let markSubmissionStarted;
  const submissionGate = new Promise((resolve) => {
    releaseSubmission = resolve;
  });
  const submissionStarted = new Promise((resolve) => {
    markSubmissionStarted = resolve;
  });

  await page.route("**/api/**", async (route) => {
    const request = route.request();
    const pathname = new URL(request.url()).pathname;
    if (pathname === "/api/requests" && request.method() === "POST") {
      markSubmissionStarted();
      await submissionGate;
      await route.fulfill({ status: 201, json: { id: 101 } });
      return;
    }

    await route.fulfill({ status: 200, json: [] });
  });

  await page.goto(`${appUrl}/requests`);
  await dismissReleaseNote(page);
  await page.getByRole("button", { name: "+ New Request" }).click();
  await fillValidRequest(page);
  await page.getByRole("button", { name: "Submit", exact: true }).click();

  await submissionStarted;
  const submitButton = page.getByRole("button", {
    name: "Submitting...",
    exact: true,
  });
  await expect(submitButton).toBeDisabled();
  await expect(page.getByRole("button", { name: "Cancel" })).toBeDisabled();
  releaseSubmission();

  await expect(page.getByText("Engagement request submitted.")).toBeVisible();
  await expect(submitButton).not.toBeVisible();
});

test("shows a recoverable error when saving fails", async ({ page }) => {
  await page.route("**/api/**", async (route) => {
    const request = route.request();
    const pathname = new URL(request.url()).pathname;
    if (pathname === "/api/requests" && request.method() === "POST") {
      await route.fulfill({
        status: 500,
        json: { message: "Internal server error" },
      });
      return;
    }

    await route.fulfill({ status: 200, json: [] });
  });

  await page.goto(`${appUrl}/requests`);
  await dismissReleaseNote(page);
  await page.getByRole("button", { name: "+ New Request" }).click();
  await fillValidRequest(page);
  await page.getByRole("button", { name: "Submit", exact: true }).click();

  await expect(page.getByRole("alert")).toContainText(
    "Couldn't submit the request."
  );
  await expect(
    page.getByRole("button", { name: "Submit", exact: true })
  ).toBeEnabled();
});
