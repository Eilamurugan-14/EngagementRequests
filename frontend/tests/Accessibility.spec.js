import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const appUrl = "http://127.0.0.1:5173";
const wcagTags = [
  "wcag2a",
  "wcag2aa",
  "wcag21a",
  "wcag21aa",
  "wcag22aa",
];

async function mockApi(page, requests = []) {
  await page.route("**/api/**", async (route) => {
    const pathname = new URL(route.request().url()).pathname;
    const body = pathname === "/api/requests"
      ? requests
      : pathname.endsWith("/latest-published")
        ? null
        : [];
    await route.fulfill({ status: 200, json: body });
  });
}

async function expectNoWcagViolations(
  page,
  testInfo,
  expectedURL,
  ready
) {
  if (!expectedURL || typeof ready !== "function") {
    throw new Error(
      "Accessibility scans require an expected URL and page readiness assertion."
    );
  }

  await expect(page).toHaveURL(expectedURL);
  await ready();
  const results = await new AxeBuilder({ page })
    .withTags(wcagTags)
    .analyze();

  await testInfo.attach("axe-results", {
    body: JSON.stringify(results, null, 2),
    contentType: "application/json",
  });

  expect(
    results.passes.length +
      results.violations.length +
      results.incomplete.length
  ).toBeGreaterThan(0);
  expect(
    results.violations.map(({ id, impact, nodes }) => ({
      id,
      impact,
      elements: nodes.map(({ html, failureSummary, any }) => ({
        html,
        failureSummary,
        checks: any.map(({ message }) => message),
      })),
    }))
  ).toEqual([]);
}

async function openRequestsPage(page, requests = []) {
  await mockApi(page, requests);
  await page.goto(`${appUrl}/requests`);
  await expect(
    page.getByRole("heading", { name: "My Engagement Requests" })
  ).toBeVisible();
}

test("approval pages render before a request is selected", async ({ page }) => {
  const approvalPages = [
    {
      path: "/approvals",
      heading: "Approval Requests",
      gridName: "Manager approval requests table",
    },
    {
      path: "/gcc-approvals",
      heading: "GCC Approval Requests",
      gridName: "GCC approval requests table",
    },
  ];

  await mockApi(page);

  for (const { path, heading, gridName } of approvalPages) {
    await page.goto(`${appUrl}${path}`);
    await expect(page.getByRole("heading", { name: heading })).toBeVisible();
    await expect(page.getByRole("region", { name: gridName })).toBeVisible();
    await expect(
      page.getByText("We couldn't load this page.")
    ).toHaveCount(0);
  }
});

for (const approvalPage of [
  {
    path: "/approvals",
    heading: "Approval Requests",
    status: "Pending Manager",
  },
  {
    path: "/gcc-approvals",
    heading: "GCC Approval Requests",
    status: "Pending GCC Leader",
  },
]) {
  test(`${approvalPage.heading} request details can be retried and closed`, async ({
    page,
  }) => {
    const request = {
      id: 101,
      employee: "Jane Doe",
      department: "Engineering",
      category: "Workshop",
      event: "Planning Session",
      eventDate: "2099-12-31",
      budget: 500,
      status: approvalPage.status,
    };
    const requestDetails = {
      ...request,
      venue: "Room 4",
      headcount: 12,
      quarter: "Q4",
      description: "Details loaded after retry",
    };

    let releaseFirstDetailsResponse;
    const firstDetailsResponse = new Promise((resolve) => {
      releaseFirstDetailsResponse = resolve;
    });
    let detailsRequestCount = 0;

    await page.route("**/api/**", async (route) => {
      const pathname = new URL(route.request().url()).pathname;

      if (pathname === "/api/requests") {
        await route.fulfill({ status: 200, json: [request] });
      } else if (pathname === "/api/requests/101") {
        detailsRequestCount += 1;
        if (detailsRequestCount === 1) {
          await firstDetailsResponse;
          await route.fulfill({
            status: 503,
            json: { message: "Temporary detail failure" },
          });
        } else {
          await route.fulfill({ status: 200, json: requestDetails });
        }
      } else if (pathname.endsWith("/latest-published")) {
        await route.fulfill({ status: 200, json: null });
      } else {
        await route.fulfill({ status: 200, json: [] });
      }
    });

    await page.goto(`${appUrl}${approvalPage.path}`);
    await expect(
      page.getByRole("heading", { name: approvalPage.heading })
    ).toBeVisible();
    await page.getByRole("button", { name: "View 101" }).click();

    const dialog = page.getByRole("dialog", { name: "Request Details" });
    await expect(dialog).toBeVisible();
    try {
      await expect(dialog.getByRole("status")).toHaveText(
        "Loading request details..."
      );
    } finally {
      releaseFirstDetailsResponse();
    }

    await expect(dialog.getByRole("alert")).toContainText(
      "Temporary detail failure"
    );
    await dialog.getByRole("button", { name: "Retry" }).click();
    await expect(
      dialog.getByText("Details loaded after retry")
    ).toBeVisible();
    await expect(dialog.getByText("Jane Doe")).toBeVisible();
    expect(detailsRequestCount).toBe(2);

    await dialog.getByRole("button", { name: "Close dialog" }).click();
    await expect(dialog).not.toBeVisible();
    await expect(
      page.getByRole("button", { name: "View 101" })
    ).toBeVisible();
  });
}

test("request page meets WCAG 2.2 AA automated checks", async ({
  page,
}, testInfo) => {
  await openRequestsPage(page);
  await expectNoWcagViolations(
    page,
    testInfo,
    `${appUrl}/requests`,
    () => expect(
      page.getByRole("heading", { name: "My Engagement Requests" })
    ).toBeVisible()
  );
});

test("request dialog meets WCAG 2.2 AA automated checks", async ({
  page,
}, testInfo) => {
  await openRequestsPage(page);
  await page.getByRole("button", { name: "+ New Request" }).click();

  const dialog = page.getByRole("dialog", {
    name: "New Engagement Request",
  });
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveAttribute("aria-modal", "true");
  await expectNoWcagViolations(
    page,
    testInfo,
    `${appUrl}/requests`,
    () => expect(dialog).toBeVisible()
  );
});

test("release note popup has an accessible dialog name", async ({
  page,
}, testInfo) => {
  const releaseNote = {
    ReleaseNoteId: 7,
    Title: "Accessibility Improvements",
    Version: "2.0",
    Summary: "Keyboard and screen reader updates.",
    PublishedDate: "2026-12-17",
    ReleaseType: "Minor Release",
  };
  await page.route("**/api/**", async (route) => {
    const pathname = new URL(route.request().url()).pathname;
    const body = pathname.endsWith("/latest-published")
      ? releaseNote
      : [];
    await route.fulfill({ status: 200, json: body });
  });
  await page.goto(`${appUrl}/requests`);

  const dialog = page.getByRole("dialog", {
    name: "Accessibility Improvements",
  });
  await expect(dialog).toBeVisible();
  await expectNoWcagViolations(
    page,
    testInfo,
    `${appUrl}/requests`,
    () => expect(dialog).toBeVisible()
  );
});

test("release note publish control has a status-aware accessible name", async ({
  page,
}) => {
  const releaseNote = {
    ReleaseNoteId: 12,
    Title: "Maintenance Window",
    Version: "1.2",
    Summary: "Planned maintenance details.",
    IsPublished: 0,
    ContentJson: "[]",
  };

  await page.route("**/api/**", async (route) => {
    const pathname = new URL(route.request().url()).pathname;
    const body = pathname === "/api/release-notes"
      ? [releaseNote]
      : pathname.endsWith("/latest-published")
        ? null
        : [];
    await route.fulfill({ status: 200, json: body });
  });

  await page.goto(`${appUrl}/release-notes/admin`);
  await expect(
    page.getByRole("heading", { name: "Admin Panel" })
  ).toBeVisible();
  await expect(
    page.getByRole("button", {
      name: "Publish release note: Maintenance Window",
    })
  ).toBeVisible();

  releaseNote.IsPublished = 1;
  await page.reload();
  await expect(
    page.getByRole("button", {
      name: "Unpublish release note: Maintenance Window",
    })
  ).toBeVisible();
});

test("skip link and request dialog work with the keyboard", async ({
  page,
}) => {
  await openRequestsPage(page);
  const skipLink = page.getByRole("link", {
    name: "Skip to main content",
  });

  await page.keyboard.press("Tab");
  await expect(skipLink).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("main")).toBeFocused();

  const trigger = page.getByRole("button", { name: "+ New Request" });
  await trigger.click();
  const dialog = page.getByRole("dialog", {
    name: "New Engagement Request",
  });
  await expect.poll(
    () => dialog.evaluate((element) => element.contains(document.activeElement))
  ).toBe(true);

  for (let index = 0; index < 24; index += 1) {
    await page.keyboard.press("Tab");
  }
  expect(
    await page.evaluate(
      () => document.activeElement?.closest('[role="dialog"]') !== null
    )
  ).toBe(true);

  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
  await expect(trigger).toBeFocused();
});

test("mobile navigation closes with Escape and restores focus", async ({
  page,
}) => {
  await openRequestsPage(page);
  await page.setViewportSize({ width: 390, height: 844 });

  const menuButton = page.getByRole("button", {
    name: "Toggle navigation",
  });
  await menuButton.click();
  const approvalsLink = page.getByRole("link", {
    name: "Approvals",
    exact: true,
  });
  await approvalsLink.focus();
  await expect(approvalsLink).toBeFocused();

  await page.keyboard.press("Escape");
  await expect(
    page.locator('aside[aria-label="Main navigation"]')
  ).toHaveAttribute("aria-hidden", "true");
  const closedMenuButton = page.getByRole("button", {
    name: "Toggle navigation",
  });
  await expect(closedMenuButton).toHaveAttribute("aria-expanded", "false");
  await expect(closedMenuButton).toBeFocused();
});

test("request form associates required-field errors and focuses the first", async ({
  page,
}) => {
  await openRequestsPage(page);
  await page.getByRole("button", { name: "+ New Request" }).click();
  await page.getByRole("button", { name: "Submit", exact: true }).click();

  const employeeInput = page.getByRole("textbox", {
    name: "Employee Name",
  });
  const employeeError = page.locator("#request-employee-error");
  await expect(employeeInput).toBeFocused();
  await expect(employeeInput).toHaveAttribute("aria-required", "true");
  await expect(employeeInput).toHaveAttribute("aria-invalid", "true");
  await expect(employeeInput).toHaveAttribute(
    "aria-describedby",
    "request-employee-error"
  );
  await expect(employeeError).toHaveText("Employee name is required.");
});

test("request grid exposes keyboard-operable row actions", async ({ page }) => {
  await openRequestsPage(page, [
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
  ]);

  const grid = page.getByRole("grid");
  const editButton = page.getByRole("button", { name: "Edit 101" });
  await expect(editButton).toBeVisible();
  await expect(grid).toBeVisible();
  const firstCell = grid.getByRole("gridcell", { name: "Jane Doe" });
  await firstCell.focus();
  await expect(firstCell).toBeFocused();
  await page.keyboard.press("ArrowUp");
  const focusedHeader = grid.locator('[role="columnheader"]:focus');
  await expect(focusedHeader).toHaveAttribute("col-id", "employee");
  await page.keyboard.press("ArrowRight");
  await expect(focusedHeader).toHaveAttribute("col-id", "department");

  await editButton.focus();
  await expect(editButton).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("dialog", { name: "Edit Engagement Request" })
  ).toBeVisible();
});

test("notification menu reports expanded state and closes with Escape", async ({
  page,
}) => {
  await openRequestsPage(page);
  const trigger = page.locator('header button[aria-haspopup="menu"]');
  await expect(trigger).toHaveAccessibleName("Notifications, 0 unread");

  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await trigger.click();
  await expect(trigger).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByRole("menu")).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(page.getByRole("menu")).not.toBeVisible();
  await expect(trigger).toBeFocused();
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
});
