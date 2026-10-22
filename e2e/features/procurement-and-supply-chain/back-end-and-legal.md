# Processing; legal boundaries

See the [capability map](../hr-erp/classification-map.md), [tag system](../hr-erp/tags.md), [source register](../hr-erp/source-register.md). These specifications describe candidate workflows, not guaranteed software functions.

## Process handoffs; records

 A procure-to-pay flow can connect need definition, sourcing, supplier approval, purchase authorization, order issue, receipt, invoice review, payment release, then accounting. CIPS describes a procurement supply cycle spanning specification, tender, award, delivery, performance, asset management. [CIPS supply cycle](https://www.cips.org/intelligence-hub/procurement/procurement-supply-cycle)

 Keep the request, sourcing rationale, supplier evaluation, authorization, purchase order, supplier confirmation, receipt, discrepancy, invoice, payment decision, accounting record linked for review. This is a workflow proposal, not a prescribed universal record model. [CIPS supply cycle](https://www.cips.org/intelligence-hub/procurement/procurement-supply-cycle)

 Invoice review may compare order terms, accepted receipt, invoiced quantity or price. A mismatch should remain visible for review rather than silently treated as an approved payment. The required tolerances, dispute path, release authority remain product/policy questions; the CIPS cycle supports procurement stages but does not prescribe invoice matching behavior. [CIPS supply cycle](https://www.cips.org/intelligence-hub/procurement/procurement-supply-cycle)

 A payment handoff may send an approved payable to an authorized finance process, then retain payment status, accounting references. Who can release payment, whether approvals must be separate, how failed transfers recover require organizational or product evidence. The capability map classifies procure-to-pay across purchasing, receipt, invoice, payment, accounting; it does not establish implementation. [Capability map](../hr-erp/classification-map.md)

## Due diligence; supplier risk

 OECD guidance describes risk-based due diligence for responsible business conduct across operations, supply chains, business relationships. It includes identifying impacts, preventing or mitigating them, tracking responses, communicating, with remediation where appropriate. This guidance is not a universal statutory supplier-approval requirement. Applicable legal duties depend on jurisdiction, sector, entity, supply-chain facts. [OECD Due Diligence Guidance](https://www.oecd.org/en/topics/sub-issues/due-diligence-guidance-for-responsible-business-conduct.html); [OECD due diligence policy mapping](https://www.oecd.org/en/data/tools/due-diligence-policy-mapping.html)

 Supplier reviews can retain the risk identified, evidence, assessment, action owner, response, review status. Avoid treating a screening result as proof of misconduct. The required checks, risk threshold, supplier suspension authority, remediation period, grievance process remain open without a defined jurisdiction or policy. [OECD Due Diligence Guidance](https://www.oecd.org/en/topics/sub-issues/due-diligence-guidance-for-responsible-business-conduct.html)

## Inventory; safety; imports

 For entities applying IFRS Accounting Standards, IAS 2 addresses inventory cost, recognition as expense, write-downs to net realisable value, cost formulas. It does not prescribe how an organization must perform a stock count or resolve a discrepancy. Other reporting frameworks may differ. [IFRS IAS 2 Inventories](https://www.ifrs.org/issued-standards/list-of-standards/ias-2-inventories/)

 In the United States, OSHA warehouse guidance identifies hazards such as loading docks, forklifts, storage, hazardous substances. Applicable duties arise from U.S. occupational safety rules, circumstances; other jurisdictions need local review. The receiving scenario does not replace site-specific safety procedures or legal advice. [OSHA Warehousing: Hazards, Solutions](https://www.osha.gov/warehousing/hazards-solutions)

 For U.S. imports, CBP describes commercial-invoice information used with entry documentation, general entry-record retention obligations. Requirements, deadlines can depend on entry type or exceptions. Confirm current CBP rules, broker guidance for each shipment; do not apply U.S. rules globally. [CBP commercial invoice requirements](https://www.help.cbp.gov/s/article/Article-1175?language=en_US); [CBP entry summary record-keeping](https://www.help.cbp.gov/s/article/Article1840)

## Privacy; access; retention

 Supplier files may contain contact details, bank details, insurance evidence, audit records, allegations. Limit access to the roles that need each record; use the applicable privacy, security, retention rules. No jurisdiction-neutral retention period or data-access model is established by the sources used here. Establish applicable rules before specifying deletion, disclosure, or supplier access behavior.

## Research gaps

 - Identify the organization's sourcing thresholds, purchasing authority, emergency-buy process, unauthorized-commitment remediation.
 - Establish supplier qualification, beneficial ownership, sanctions, safety, sustainability, evidence-expiry rules by jurisdiction, sector.
 - Determine invoice tolerances, tax treatment, credit-note handling, duplicate detection, payment approval, accounting handoff.
 - Define receipt acceptance, partial-delivery closure, return-to-supplier, inventory adjustment, stock-loss investigation rules.
 - Identify product evidence for supplier access, sourcing events, approvals, order communication, invoice matching, payment status before claiming software behavior.
