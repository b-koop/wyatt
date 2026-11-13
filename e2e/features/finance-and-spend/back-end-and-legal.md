# Finance & spend: process handoffs; legal boundaries

This folder describes generic process candidates. It does not establish system support or that any workflow is required in every jurisdiction. See the [capability map](../hr-erp/classification-map.md), [tag system](../hr-erp/tags.md), plus the [source register](../hr-erp/source-register.md).

## Process handoffs

- **Expense claim:** A worker supplies business purpose, amount, currency, date, plus available evidence. A reviewer may request information, approve, or reject under organization policy. The policy, required evidence, limits, plus approval routing remain unknown without local evidence. [APQC Cross-Industry PCF](https://www.apqc.org/resource-library/resource-listing/apqc-process-classification-framework-pcf-cross-industry-pdf-13)
- **Invoice; payment:** Invoice review, payment authorization, payment execution, plus accounting entry are distinct process events. A failed or rejected transfer needs a visible exception with a defined responsible role; retry rules require evidence about bank requirements plus organizational controls. [APQC Cross-Industry PCF](https://www.apqc.org/resource-library/resource-listing/apqc-process-classification-framework-pcf-cross-industry-pdf-13)
- **Accounting; reconciliation:** Transaction records may flow into accounting records, then be compared with payment or bank activity. Reconciliation differences need investigation with documented resolution. Account mapping, close schedule, materiality, plus correction approach depend on the organization or applicable framework. [IAS 1](https://www.ifrs.org/issued-standards/list-of-standards/ias-1-presentation-of-financial-statements/)
- **Foreign currency:** Keep transaction currency, reporting currency, transaction date, plus any applied conversion basis distinguishable. IAS 21 addresses foreign-currency transactions plus exchange-rate changes within IFRS scope; it does not establish one universal system display or conversion workflow. [IAS 21](https://www.ifrs.org/issued-standards/list-of-standards/ias-21-the-effects-of-changes-in-foreign-exchange-rates/)
- **Assets:** Financial asset recognition differs from operational custody records; measurement does too. IAS 16 applies within its scope to assets classified as property, plant, equipment; it does not prescribe a custodian assignment process. [IAS 16](https://www.ifrs.org/issued-standards/list-of-standards/ias-16-property-plant-and-equipment/)

## Legal, privacy; record boundaries

The standards cited above are IFRS sources; applicability depends on the reporting entity, with jurisdiction also affecting scope. They are not legal advice. Other accounting frameworks may apply; local tax laws may also apply. This research does not establish expense deductibility, VAT/GST treatment, receipt thresholds, retention periods, or mandatory reimbursement timing. Obtain advice specific to the jurisdiction for each tax year before asserting such duties.

Financial records can contain worker identity, travel, location, payment, plus receipt data. Limit access to authorized roles; apply the organization's privacy, security, plus retention rules. No universal retention period or worker access right is asserted here; separate research is needed on applicable privacy laws plus tax laws.

Keep an auditable account of claim or invoice decisions, payment status, posting, correction, plus reconciliation outcomes where the organization's accounting controls require it. Questions about user-visible history remain product questions; role permissions are also unestablished software behavior.

## Research questions

- Which evidence is accepted? How are missing receipts, duplicates, split transactions, or personal portions decided?
- Which currencies, date conventions, exchange-rate sources, plus accounting dates apply?
- How are approver conflicts, delegation, rejection, appeal, plus correction governed?
- Which roles can approve, release payment, post, reconcile, correct, plus view sensitive supporting evidence?
- What happens after a bank rejects payment? Who may correct details or retry?
- Which accounting framework, legal entity, tax jurisdiction, close period, plus retention schedule apply?
- How are fixed assets classified, depreciated, transferred, returned, plus retired?
- How are financial reports scoped, reconciled to source records, plus corrected after close?

## Source review and legal boundaries (2026-11-06)

### U.S. employee expense reimbursement

- IRS Publication 15 (2026), *Employer's Tax Guide*, states that an employee reimbursement arrangement is an accountable plan for federal employment-tax treatment only when it has a business connection, requires substantiation within a reasonable period, and requires return of excess advances/reimbursements within a reasonable period. Its 30/60/120-day examples are safe-harbor examples within that tax guidance, not a universal legal deadline or product default. This does not require a particular application, receipt format, workflow, or policy; verify the expense and tax-year facts. [IRS Publication 15, Employee business expense reimbursements](https://www.irs.gov/publications/p15#en_US_2026_publink1000202318), retrieved 2026-11-06.
- IRS Publication 463 (2025) addresses specified individual travel, gift, car, and related deduction/record substantiation rules; it is not a general employee reimbursement mandate. Tax deductibility, employer reimbursement, and what evidence a claim workflow accepts are separate questions. [IRS Publication 463](https://www.irs.gov/pub/irs-pdf/p463.pdf), retrieved 2026-11-06.
- U.S. FLSA expense treatment is narrower and fact-dependent. DOL Opinion Letter FLSA2020-12 (2020-08-31) addresses a described nonexempt delivery-driver/personal-vehicle situation: employer-benefit expenses cannot cut into minimum/overtime wages; a reasonable approximation may be used under the cited regulations. The letter is not a universal reimbursement entitlement or reimbursement product rule. [DOL Opinion Letter FLSA2020-12](https://www.dol.gov/sites/dolgov/files/WHD/opinion-letters/FLSA/2020_08_31_12_FLSA.pdf), retrieved 2026-11-06.
- The cited IFRS standards remain scoped to reporting entities and accounting periods for which IFRS applies. IAS 1/IAS 21/IAS 16 do not prescribe employee claim approval, duplicate detection, reimbursement timing, invoice-rejection recovery, or a software reconciliation UI. Other frameworks, tax rules, contracts, employment law, and local rules may govern.

### Current vendor evidence; not legal authority

- Rippling's official product page markets policy-based expense capture/reconciliation, role/data-based approval rules, role-scoped spend views, reimbursement in multiple currencies, duplicate/receipt mismatch warnings, and accounting sync. It is public marketing, with no tenant walkthrough, plan verification, version date, or contract entitlement; do not treat claims as universal or as Wyatt requirements. [Rippling Expense Management](https://www.rippling.com/products/finance/expense-management), retrieved 2026-11-06.
- Deel's official employee guide (updated 2026-08-06) describes the **Deel Expense Card** only: employer must enable it; employee requests/activates a card; card charges produce a draft expense that the worker submits with a supporting document (receipt, invoice, or proof of payment) for the employer's configured approval process. This is a card workflow, not general reimbursement law or proof of ordinary out-of-pocket reimbursement features/entitlement. The guide notes unapproved expenses may be deducted from payroll; never generalize that as legally permitted in every jurisdiction. [Deel: How Employees Can Activate and Use the Deel Expense Card](https://help.letsdeel.com/hc/en-gb/articles/33066065109649-How-Employees-Can-Activate-and-Use-the-Deel-Expense-Card), retrieved 2026-11-06.

These sources do not identify Wyatt's jurisdiction, employment/tax status, receipt standard, expense policy, accounting framework, payment provider, record-retention basis, or authority to move funds. Set those before implementing legal/tax decisions; use local deterministic adapters in E2E.

### NotebookLM source record

Notebook `74eb7392-60df-4a35-9690-a611deb1d23a` was queried for vendor procurement evidence on 2026-11-06. Its cited material did not provide primary procurement documentation; it surfaced Deel onboarding, vendor comparisons, and generated analysis, which do not establish purchasing/receiving behavior. The official Rippling procurement page was directly reviewed, then added as a dated, limitation-labeled text excerpt, source ID `fa82ab30-836d-45dd-b9da-bdddbb6bb2d4`. The separate Rippling Expense Management page excerpt is source `c35c77f8-c711-4205-bcb0-e957145fc28a`. Both excerpts state they are vendor marketing, not independent product verification or legal authority. No official Deel supplier procurement/receiving source was found in this review; Deel contractor invoice guides are not evidence for supplier invoices or goods receiving.

NotebookLM source-ID-constrained query `c59c1aef-4297-4723-a180-cda95a504969` returned no sources/citations and unsupported extra Expense Management claims. Exclude that answer; the dated Rippling Expense Management excerpt `c35c77f8-c711-4205-bcb0-e957145fc28a` is directly checked against the public product page and remains vendor marketing, not independent verification or legal authority.
