# DEC-0006: Keep workspace identity separate from the contracting business identity

Status: accepted for the first U.S. contractor-onboarding slice; operational verification details open
Authority: human
Decision owner: human
Recorded: 2026-10-24
Affected: [ORG-001](../../e2e/features/organizations/organization-creation.feature), [ONBOARDING-001](../../e2e/features/onboarding/contractor.feature), [ONBOARDING-002](../../e2e/features/onboarding/contractor.feature), contractor onboarding first-slice status in [feature map](../../e2e/features/README.md)
Supersedes: none
Superseded by: none

## Context and constraints

The first delivery target is a U.S. business setting up Wyatt and starting onboarding for a contractor. The existing organization creation draft asks for an organization name and primary operating jurisdiction and does not require an EIN or formation documents merely to create a workspace. The existing contractor flow is a stub after an approved engagement; it does not yet define the connection between the Wyatt workspace and the business that contracts with the worker.

Research on October 24, 2026 compared the public business setup flows for Deel and Rippling. Deel asks for organization and legal entity information during client setup, then uses a separate onboarding checklist. Rippling's public Payroll signup starts with company details and gathers registration, banking, and tax information during product setup. These product-specific vendor flows are reference evidence, not binding requirements for Wyatt.

## Authority and user evidence

After the recommendation to create a workspace from a business name and primary operating jurisdiction, then identify the contracting business before onboarding and defer EIN, formation, and payment details until a selected service needs them, the user replied: “yes.” This accepts that staged identity policy for the first U.S. contractor-onboarding slice. It does not accept the rest of the organization-creation feature or settle the outstanding verification and task details.

## Candidates considered

| ID | Candidate | Disposition | Evidence and assessments |
| --- | --- | --- | --- |
| DEC-0006-A | Require legal-entity registration details and documents before creating a Wyatt workspace. | Not chosen | Would make business setup dependent on legal-entity and jurisdiction-specific evidence before any service need is known. |
| DEC-0006-B | Create the workspace from its name and primary operating jurisdiction; identify the contracting business by legal name and address before contractor onboarding proceeds; request EIN, formation, and payment details only when an enabled service requires them. | Chosen | Explicit user acceptance of the staged approach. Deel and Rippling illustrate that product setup can collect deeper entity, payroll, and payment information in later steps; their exact flows are product-specific. |

## Agent assessments

| Candidate | Agent / archetype | Pros | Cons | Score or abstention | Evidence |
| --- | --- | --- | --- | --- | --- |
| DEC-0006-B | Research subagent | Staging separates workspace creation from the entity, verification, and payment steps that depend on products; identifies open field and jurisdiction questions. | Vendor examples do not prove Wyatt users expect the same sequence; Rippling source reviewed is specifically Payroll signup. | No score | [Deel client onboarding](https://help.letsdeel.com/hc/en-gb/articles/4407745597969-How-to-Create-a-Deel-Account-as-a-Client-and-Complete-the-Onboarding); [Rippling Payroll signup](https://www.rippling.com/blog/how-to-sign-up-for-rippling-payroll), retrieved 2026-10-24. |

## Product recommendation

Use the selected staged approach for this first slice. Keep the workspace and contracting business conceptually separate even when the user confirms that their details are the same. Do not use workspace creation or a contractor label as proof of legal formation, tax status, or worker classification.

## Chosen option and rationale

Chosen: **DEC-0006-B**, by the human on 2026-10-24. Create the Wyatt business workspace with its name and primary operating jurisdiction. Before contractor onboarding proceeds, ask an authorized organization administrator to confirm the contracting business's legal name and address. Allow the workspace name to serve as the legal name when the administrator confirms it is correct. The workspace does not currently collect a street address, so the address type and entry behavior remain open. Do not require an EIN, formation documents, or payment details unless an enabled service requires them. Explain why any additional sensitive information is needed.

## Consequences and reversal

The product must preserve a distinction between the Wyatt organization workspace and the business identity tied to a contractor engagement. Deeper entity and payment information can be collected when justified by an enabled service. The exact data model, verification source, and legal effect of a confirmation remain unspecified; do not imply that a name/address confirmation verifies business authority or formation.

## Reopening conditions

Reopen if the first release adds a service that requires entity or payment verification before contractor onboarding, if a launch jurisdiction requires different information, or if the human changes the workspace/contracting-business boundary. Human owner; review with the affected contractor onboarding scenarios.

## Related research and follow-up

- [Deel client account and onboarding](https://help.letsdeel.com/hc/en-gb/articles/4407745597969-How-to-Create-a-Deel-Account-as-a-Client-and-Complete-the-Onboarding) and [entity verification](https://help.letsdeel.com/hc/en-gb/articles/42054222448401-Adding-an-Entity-and-Completing-the-Entity-Verification-Process), official Deel help articles updated August 7, 2026.
- [Rippling Payroll signup](https://www.rippling.com/blog/how-to-sign-up-for-rippling-payroll), official Rippling article updated April 21, 2026. Its checklist is specifically for Payroll, not generic organization creation.
- Open: define which address is needed, what evidence (if any) establishes it, how sole proprietors are represented, and how multiple legal entities are selected.
- Open next behavior: refine what qualifies as an approved contractor engagement and the tasks, owners, status transitions, and recovery paths shown after onboarding starts.
