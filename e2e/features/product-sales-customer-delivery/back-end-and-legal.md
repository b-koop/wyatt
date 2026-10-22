# Processing handoffs across legal boundaries

This capability spans offering development, demand, sales, order acceptance, fulfillment or service delivery, invoicing, collection, plus support. APQC classifies these as connected business processes; it does not establish software behavior. See the [capability map](../hr-erp/classification-map.md), [tag system](../hr-erp/tags.md), plus [source register](../hr-erp/source-register.md).

## Processing handoffs

1. **Offering management:** An authorized owner defines the offering, terms, effective date, plus availability. Sales materials should use the applicable version.
2. **Demand generation, sales:** Sales records customer requirements, then checks availability, capacity, commercial authority, plus applicable terms before confirming a commitment.
3. **Order management:** An accepted order records the agreed scope, quantity, dates, price basis, plus customer contact. A requested amendment must remain distinguishable from the accepted terms until approval.
4. **Delivery:** Operations receives the accepted requirements together with the commitment. Supply or capacity constraints, along with failed deliveries, return to the order owner for customer communication, followed by an agreed next step.
5. **Billing:** Completion evidence, along with order terms, passes to billing. Invoice creation plus payment collection are separate events. Disputes should connect the invoice to its order, including delivery evidence.
6. **Support through closure:** Support assigns an owner, records communications plus the resolution, escalates unresolved matters, then makes the closure status visible to the customer where appropriate.

These are generic workflow proposals, not claims that a platform provides a particular feature or a guaranteed service level. The scenarios use `@coverage_suggested` unless a cited source supports a scoped requirement.

## Jurisdictional duties, limits

- **United States, consumer merchandise shipment:** The FTC Mail, Internet, or Telephone Order Merchandise Rule applies to covered merchandise orders. It requires shipment within the promised time, or generally within 30 days when no time was stated. For delay, sellers must give notice, obtain consent to the delay, or provide a refund as required. Applicability varies by order or transaction, including exceptions. [16 CFR Part 435](https://www.ecfr.gov/current/title-16/chapter-I/subchapter-B/part-435); [FTC consumer guidance](https://consumer.ftc.gov/articles/what-do-if-youre-billed-things-you-never-got-or-you-get-unordered-products).
- **United States, credit-card billing error:** The Fair Credit Billing Act, together with Regulation Z, specifies duties for covered card issuers after a qualifying written billing-error notice. This is not a general merchant dispute deadline or a universal invoice rule. [15 U.S.C. § 1666](https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title15-section1666&num=0&edition=prelim); [12 CFR § 1026.13](https://www.consumerfinance.gov/rules-policy/regulations/1026/13/).
- **Accessibility:** WCAG 2.2 provides technical success criteria for accessible digital content. The standard alone does not establish which laws apply to a particular seller or customer-service channel. Assess applicable accessibility law separately. [W3C WCAG 2.2](https://www.w3.org/TR/WCAG22/).
- **Privacy, retention:** Limit customer, order data to authorized purposes. Protect it from unauthorized access. Retain it under documented legal, business schedules. No single global retention period is established here. Identify applicable privacy laws, transaction records, contract duties, deletion holds by jurisdiction before setting retention periods. [EU GDPR, Article 5](https://eur-lex.europa.eu/eli/regulation/2016/679/oj) provides a scoped legal example; this is not a global rule.

## Permissions, records access

Restrict access by work role: sales staff need relevant customer, order details; fulfillment staff need delivery requirements; billing staff need terms plus completion evidence; support staff need case context. Limit sensitive payment details, customer information to roles with a defined need. Preserve the accepted order, amendments, fulfillment outcomes, invoice, dispute references, customer communications, closure record under the applicable retention schedule.

## Research gaps

- Establish legal entities, sales regions, business-to-business versus consumer scope, plus physical-goods versus service scope.
- Confirm the contract's binding point, authorized amendment approvers, plus cancellation or refund rights under the applicable contract in each region.
- No product evidence was used. These sources do not prove particular system functionality, integrations, response times, or commercial entitlements.
