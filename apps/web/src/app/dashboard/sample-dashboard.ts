import type { testAccounts } from "@/server/test-accounts";

type TestRole = (typeof testAccounts)[number]["id"];

type DashboardSample = {
  title: string;
  summary: string;
  metrics: readonly [label: string, value: string][];
  work: readonly [label: string, detail: string, status: string][];
};

export const dashboardSamples = {
  "workspace-admin": {
    title: "Workspace operations",
    summary: "See where approvals, access, and onboarding need attention.",
    metrics: [["Active workers", "48"], ["Pending approvals", "6"], ["Open access reviews", "3"]],
    work: [
      ["Quarterly access review", "Operations · 3 accounts to review", "Needs review"],
      ["Equipment request", "Field Services · 2 laptops", "Awaiting approval"],
      ["New team onboarding", "Customer Support · 4 starters", "In progress"],
    ],
  },
  "hr-admin": {
    title: "People operations",
    summary: "Keep track of onboarding, recruiting, and employee requests.",
    metrics: [["Workers onboarding", "7"], ["Open requisitions", "3"], ["Open people requests", "5"]],
    work: [
      ["New starter paperwork", "Customer Support · 2 starters", "Needs review"],
      ["Interview scheduling", "Operations coordinator · 3 candidates", "In progress"],
      ["Employee record corrections", "People team · 2 requests", "Awaiting review"],
    ],
  },
  "line-manager": {
    title: "Team overview",
    summary: "Review team requests and upcoming changes in one place.",
    metrics: [["Team members", "9"], ["Requests to review", "4"], ["Upcoming absences", "2"]],
    work: [
      ["Weekly timesheets", "Field Services · 2 submissions", "Needs review"],
      ["Time-off request", "Customer Support · 1 request", "Awaiting approval"],
      ["New starter check-in", "First-week conversation", "Upcoming"],
    ],
  },
  employee: {
    title: "My work",
    summary: "See your recent requests, tracked time, and upcoming tasks.",
    metrics: [["Hours logged this week", "32"], ["Open requests", "2"], ["Tasks due this week", "1"]],
    work: [
      ["Weekly timesheet", "32 hours entered", "Draft"],
      ["Time-off request", "Two days requested", "Awaiting review"],
      ["Update emergency contact", "Personal information checklist", "Due this week"],
    ],
  },
  contractor: {
    title: "My engagement",
    summary: "Keep track of onboarding, submitted time, and invoices.",
    metrics: [["Onboarding tasks left", "2"], ["Hours submitted this week", "18"], ["Invoices in review", "1"]],
    work: [
      ["Confirm payment details", "Contractor onboarding", "To do"],
      ["Review engagement documents", "Contractor onboarding", "To do"],
      ["Workshop invoice", "18 hours submitted", "In review"],
    ],
  },
} satisfies Record<TestRole, DashboardSample>;
