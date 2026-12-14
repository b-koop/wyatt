import { expect } from "@playwright/test";
import { Given, When, Then } from "../../support/fixtures";

Given("I am signed in as a line manager in {string}", async ({ authScenario, dashboardAcceptanceScenario, page }, workspaceName: string) => {
  void workspaceName;
  await dashboardAcceptanceScenario.signIn(page, authScenario, "line-manager");
  await expect(page.getByRole("heading", { name: "My dashboard", exact: true })).toBeVisible();
});

Given("a pending time-off request is assigned to me to decide", async ({ dashboardAcceptanceScenario }) => {
  const { actor, wyatt, owner } = dashboardAcceptanceScenario;
  if (!actor || !wyatt || !owner) throw new Error("Sign in as a line manager before provisioning the assigned request");
  const requester = {
    ...actor,
    principal: { ...dashboardAcceptanceScenario.peer(), permissions: ["timekeeping.time_away.submit.own"] },
  };
  const submitted = await wyatt.modules.timekeeping.submitTimeAwayRequest(requester, {
    requestReference: "manager-dashboard-direct-report-request",
    policyReference: "paid-time-off",
    startDate: "2027-04-12",
    endDate: "2027-04-13",
  });
  if (!submitted.ok) throw new Error(`Could not provision the assigned time-off request (${submitted.error.code})`);

  const assigned = await wyatt.modules.timekeeping.assignTimeAwayRequestDecision(
    owner,
    { requestId: submitted.value, approverPrincipalId: actor.principal.id },
  );
  if (!assigned.ok) throw new Error(`Could not assign the time-off request (${assigned.error.code})`);
});

Given("another employee's time-off request is assigned to a different approver", async ({ dashboardAcceptanceScenario }) => {
  const { actor, wyatt, owner } = dashboardAcceptanceScenario;
  if (!actor || !wyatt || !owner) throw new Error("Sign in as a line manager before provisioning the out-of-scope request");
  const requester = {
    ...actor,
    principal: {
      ...dashboardAcceptanceScenario.peer(),
      id: "dashboard-out-of-scope-employee" as typeof actor.principal.id,
      permissions: ["timekeeping.time_away.submit.own"],
    },
  };
  const submitted = await wyatt.modules.timekeeping.submitTimeAwayRequest(requester, {
    requestReference: "manager-dashboard-out-of-scope-request",
    policyReference: "paid-time-off",
    startDate: "2027-04-19",
    endDate: "2027-04-20",
  });
  if (!submitted.ok) throw new Error(`Could not provision the other employee's time-off request (${submitted.error.code})`);

  const assigned = await wyatt.modules.timekeeping.assignTimeAwayRequestDecision(
    owner,
    { requestId: submitted.value, approverPrincipalId: "different-team-manager" as typeof actor.principal.id },
  );
  if (!assigned.ok) throw new Error(`Could not assign the other employee's request to a different approver (${assigned.error.code})`);
});

When("I open my line manager dashboard", async ({ page, dashboardAcceptanceScenario }) => {
  await dashboardAcceptanceScenario.open(page);
});

Then("my team requests show the assigned time-off request as pending", async ({ page }) => {
  const requests = page.locator("#team-time-away");
  await expect(requests.getByRole("heading", { name: "Assigned time-off requests", exact: true })).toBeVisible();
  await expect(requests.getByRole("link", { name: "Time off: 2027-04-12 to 2027-04-13", exact: true })).toBeVisible();
  await expect(requests.getByText("Pending", { exact: true })).toBeVisible();
});

Then("the request assigned to a different approver is absent from my team requests", async ({ page }) => {
  const requests = page.locator("#team-time-away");
  await expect(requests.getByRole("link", { name: "Time off: 2027-04-19 to 2027-04-20", exact: true })).toHaveCount(0);
});

When("I open and approve the assigned request", async ({ page }) => {
  await page.getByRole("link", { name: "Time off: 2027-04-12 to 2027-04-13", exact: true }).click();
  await page.getByRole("button", { name: "Approve request", exact: true }).click();
});

Then("I see confirmation that the request was approved", async ({ page }) => {
  await expect(page.getByRole("status")).toHaveText("Time-off request approved.");
});

Then("that request no longer appears in my pending queue", async ({ page }) => {
  const requests = page.locator("#team-time-away");
  await expect(requests.getByRole("link", { name: "Time off: 2027-04-12 to 2027-04-13", exact: true })).toHaveCount(0);
  await expect(requests.getByText("No time-off requests are awaiting your decision.", { exact: true })).toBeVisible();
});
