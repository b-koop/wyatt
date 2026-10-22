# Payroll, compensation, tax edge cases

`Supported` means a cited authority supports the stated legal or process boundary. `Unknown` means research does not establish product behavior. Scenarios are candidates, not promises of capability. See the [classification map](../hr-erp/classification-map.md), [tag taxonomy](../hr-erp/tags.md), plus [source register](../hr-erp/source-register.md).

## Supported boundaries

| Case | Boundary | Source |
|---|---|---|
| U.S. wage records | FLSA recordkeeping duties apply to covered employers; the authority does not prove a specific payroll product workflow. | [DOL Fact Sheet 21](https://www.dol.gov/agencies/whd/fact-sheets/21-flsa-recordkeeping) |
| U.S. wage statements | IRS instructions govern W-2 filing, furnishing; electronic delivery has consent requirements plus access requirements. Check the applicable tax year. | [IRS W-2/W-3 instructions](https://www.irs.gov/instructions/iw2w3); [IRS electronic furnishing FAQ](https://www.irs.gov/faqs/irs-procedures/w-2-additional-incorrect-lost-non-receipt-omitted) |
| W-2 correction | IRS instructions describe Form W-2c for correcting a filed Form W-2. Responsible filer; current-year instructions govern. | [IRS W-2/W-3 instructions](https://www.irs.gov/instructions/iw2w3) |
| Contractor reporting | Reporting depends on payer plus payment facts, worker classification, applicable tax-year instructions. Do not repeat a threshold or deadline without citing the current official year-specific rule. | [IRS contractor reporting](https://www.irs.gov/businesses/small-businesses-self-employed/reporting-payments-to-independent-contractors); [IRS classification](https://www.irs.gov/businesses/small-businesses-self-employed/independent-contractor-self-employed-or-employee) |
| Payroll outsourcing | A payroll service does not by itself establish that the employer's federal tax duties have transferred. | [IRS outsourcing payroll duties](https://www.irs.gov/businesses/small-businesses-self-employed/outsourcing-payroll-duties) |
| U.S. overtime | FLSA overtime rules apply to covered, nonexempt employees; state or local rules may add duties. Avoid fixed rate claims without current jurisdictional scope. | [DOL Fact Sheet 23](https://www.dol.gov/agencies/whd/fact-sheets/23-flsa-overtime-pay) |

## Unknown product behavior: research actions

| Case | Why it matters | Research action |
|---|---|---|
| Missing or inconsistent input | No general source defines product validation, blocking, or resolution ownership. | Test an incomplete input, then a conflicting input, with an authorized payroll role; record visible result, recovery path. |
| Compensation change after cutoff | No universal cutoff or retroactive treatment is established here. | Obtain employer-specific period rules; verify the displayed calculation plus correction path. |
| Calculation discrepancy | A legal source does not establish which calculation details the system exposes. | Compare an approved input set with a reviewed result; record explainability, escalation, plus adjustment authority. |
| Unauthorized approval | Role permissions are product-specific, employer-specific. | Test each assigned role; confirm denied actions leave an observable decision record. |
| Payment pending, rejected, or duplicated | Transfer status, notification, retry, plus reversal behavior are not established. | Confirm payer responsibilities; observe each supported payment outcome without assuming retries. |
| Missing or inaccessible wage statement | Legal furnishing duties do not prove a particular self-service channel. | Confirm the responsible filer, delivery method, employee consent where required, access, plus escalation. |
| Incorrect filed wage statement | The correction obligation does not establish product notices or correction workflow. | Confirm the responsible filer, current tax-year Form W-2c process, plus how the worker receives a corrected form. |
| Contractor classification uncertain | IRS tax tests can differ from other legal tests. | Determine worker status under applicable jurisdictional law before selecting reporting treatment. |
| Tax-year boundary | Forms, thresholds, rates, deadlines, plus exceptions can change by year. | Name the tax year, jurisdiction; verify each claim in the current official form instructions before publishing. |
| Privacy, retention, or audit access | A generic workflow source does not establish legal retention periods or privacy permissions. | Identify jurisdictions, record categories; check applicable law plus employer policy, then test role access, audit history. |
| Invoice discrepancy or failed payment | Agreement terms govern contractor payment; generic sources do not establish dispute or recovery steps. | Review the contract; document the visible decision, responsible person, notice, plus resolution. |

## Benefits or leave content to relocate

Earlier versions of this directory included leave requests, paid-leave treatment, holidays, retirement enrollment plus contributions, alongside health or insurance benefits. Those topics belong in the relevant leave/time, benefits, or retirement capability documentation, not payroll specifications. Payroll may receive an authorized pay input arising from another process, but this directory does not specify that originating workflow.

## Jurisdiction, tax-year reminder

The legal references here are U.S. federal sources. State, local, non-U.S. requirements need separate sources. The feature scenarios refer to tax year 2025 for annual reporting examples; do not treat that as a current-rule citation for later years. Confirm current IRS forms, instructions for the stated tax year before asserting a rate, threshold, or deadline. This is not legal advice.
