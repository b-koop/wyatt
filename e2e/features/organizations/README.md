# Organization creation and setup flows

Wyatt organization creation provisions a product workspace (organization). It does not form a company with a state, confer nonprofit status, or determine employment classification. The current proposal is captured in [organization-creation.feature](organization-creation.feature) and remains draft until the first launch states and supported services are confirmed.

## Proposed form flow

After social signup and verified contact email, the person chooses **Create an organization**. The shared form asks for:

| Field | Requirement | Purpose |
| --- | --- | --- |
| Organization name | Required | Name shown in Wyatt. Use a separate registered legal name only when contracts, invoices, or a jurisdiction-specific service needs it. |
| Primary operating jurisdiction | Required; for the US, country and state/territory | Select applicable setup guidance. This does not replace work-location data for each worker or establish where the entity was legally formed. |
| Organization type | Required | Selects one of the setup subflows below. |
| Creator | From the signed-in Wyatt account | Becomes the initial organization administrator; reuse verified account contact information rather than asking for it again. |

### For-profit business

Offer a self-reported legal structure when it helps tailor later setup: sole proprietorship, partnership, LLC, corporation, cooperative, or other. Keep it optional during workspace creation unless a specific enabled feature requires it. Keep legal structure distinct from tax classification (for example, an S corporation election). Don't ask for an EIN, state filing number, registered agent, formation papers, or business address just to make a Wyatt workspace. If collected later for payroll, tax, contracting, invoicing, or another feature, state the purpose and limit access appropriately. State formation rules and documents vary by structure and state; Wyatt's workspace flow must not imply that it has registered the business. The SBA lists the typical structures and explains that requirements vary by state and structure: [SBA business structure and launch guidance](https://www.sba.gov/counseling/launch-your-business/).

### Nonprofit organization

Use a separate nonprofit path. The workspace name and operating jurisdiction are shared fields. Organizational form (for example, corporation, association, or trust) and tax-exemption status (not applied, pending, recognized, or not applicable) may be collected when relevant, but should not block generic workspace creation. Explain that state nonprofit organization and federal tax-exempt status are distinct. A 501(c)(3) organization generally applies to the IRS using Form 1023 or 1023-EZ, with limited exceptions; other exempt classifications use different rules. Ask for EIN, determination letter, organizing documents, or exemption evidence only when a particular service genuinely needs it. [IRS nonprofit corporation tax obligations](https://www.irs.gov/charities-non-profits/federal-tax-obligations-of-nonprofit-corporations), [IRS tax-exempt application paths](https://www.irs.gov/charities-non-profits/applying-for-tax-exempt-status).

### Public-sector organization

Use the shared fields and optionally collect the agency/department name. Request procurement, contract, or vendor identifiers only when a contracting or billing workflow requires them. Do not ask for employee records during organization setup.

### Other organization

Use the shared fields and ask for a short organization-type description. Keep an escape path for groups that do not fit a for-profit, nonprofit, or public-sector label; don't force a legal entity classification.

## Keep worker onboarding separate

Contractor, employee, and other worker flows belong to workforce onboarding after the Wyatt organization exists. Worker type is not the organization type, and self-selection alone must not be treated as a legal determination. For US federal tax purposes, the IRS considers behavioral control, financial control, and the relationship of the parties; the substance of the relationship governs. [IRS common-law employee guidance](https://www.irs.gov/businesses/small-businesses-self-employed/employee-common-law-employee).

Examples of separate US workflows:

- Employees complete Form I-9 after accepting an offer. Section 1 is due no later than the first day; the employer completes Section 2 within three business days. Employees choose acceptable documents. Form W-4 supplies employee withholding information. [USCIS I-9 instructions](https://www.uscis.gov/sites/default/files/document/forms/i-9instr.pdf), [IRS W-4 guidance](https://www.irs.gov/taxtopics/tc753).
- A U.S. payee may provide Form W-9 to a payer that needs a TIN for information reporting. That is a payer/tax workflow, not general signup. [IRS W-9 guidance](https://www.irs.gov/forms-pubs/about-form-w-9).
- New-hire reporting fields, deadlines, and contractor-reporting rules vary by state. Resolve these against the customer's relevant state(s) before shipping reporting automation. [HHS state new-hire reporting reference](https://ocsp.acf.hhs.gov/irg/irgpdf.pdf?addrClassType=EMP&addrType=NHR&geoType=OGP&groupCode=EMP).

## Open decisions before implementation

- Choose launch states and the supported organization structures/services.
- Decide whether business structure, nonprofit organizational form, tax-exemption status, and public agency details are collected at setup or deferred to optional service configuration.
- Define required legal-name/address/registration fields per enabled billing, payroll, tax, and contracting capability.
- Define worker onboarding separately for employees, U.S. contractors, and workers outside the initial supported jurisdiction, including retention and role-based access for tax and identity data.
- Have counsel validate all jurisdiction-specific form triggers, notices, retention, and access before compliance workflows are implemented.
