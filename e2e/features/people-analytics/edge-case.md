# People analytics: edge cases, research gaps

See the [capability map](../hr-erp/classification-map.md), [tag system](../hr-erp/tags.md), plus [source register](../hr-erp/source-register.md). These cases are not established product behavior. Legal duties depend on jurisdiction, purpose, worker category, decision context.

## Small groups, disclosure

A report can expose a person through a small count or a combination of group, role, location, period. Removing names or aggregating records does not automatically remove privacy risk. A recipient may also infer a suppressed value by comparing multiple reports. Government statistical guidance describes suppression plus other disclosure safeguards, but does not establish a universal workforce cell-size threshold. [U.S. Census statistical safeguards](https://www.census.gov/about/policies/privacy/statistical_safeguards.html); [U.S. Census disclosure avoidance](https://www.census.gov/topics/business-economy/disclosure/about.html).

**Unresolved:** Define a risk-based review for small cells, overlapping tables, repeated queries, exports. Decide who approves exceptions, how to explain suppression, how to prevent reconstruction without blocking legitimate protected-group impact analysis.

## Stale or incomplete source data

A report may combine different refresh dates, omit contingent workers, or use incomplete records. An accurate formula can still produce a misleading result when its input population or period is unclear. GDPR requires accuracy. Where needed, it also requires keeping personal data up to date for processing within its scope. [GDPR Article 5(1)(d)](https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng/).

**Unresolved:** Establish acceptable freshness by use, how to show missing coverage, who confirms worker population alongside source timestamps, when a report must be withheld rather than caveated.

## Disputed metric definitions

Two teams may define headcount, turnover, absence, or representation differently. Results should not be compared as equivalent until the metric definition, reporting period are clear. This is a recommended reporting safeguard; no universal formula is established by the cited sources.

**Unresolved:** Name an accountable definition owner, effective date, change history, treatment of transfers alongside leave; define a process for correcting reports already shared.

## Access denial, role changes

A person may request a report without a documented purpose, or may retain access after changing teams. Least-detail access plus review are recommended safeguards. GDPR requires appropriate security where it applies, but does not specify one universal people-report role model. [GDPR Article 32](https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng/).

**Unresolved:** Determine how authorization is approved, reviewed, expired, appealed; whether a denial can be explained without exposing sensitive report contents; identify who can approve exceptional access.

## Exports, unauthorized disclosure

An authorized on-screen view can become an unauthorized disclosure after download, forwarding, or storage in another location. Small-group details may become identifying when combined with external knowledge. Disclosure controls used by statistical agencies are useful references, not proof that a particular HR export is safe. [U.S. Census statistical safeguards](https://www.census.gov/about/policies/privacy/statistical_safeguards.html).

**Unresolved:** Define permitted destinations, recipient checks, export detail, handling of onward sharing, response to accidental disclosure. Decide whether access or export records meet necessity requirements, proportionality standards. Also decide whether those records are needed.

## Correction, downstream use

A worker may dispute a source record after reports have been distributed. A correction to the source may not automatically correct cached, downloaded, or decision records. GDPR accuracy obligations apply to covered personal-data processing, but required procedures plus other rights depend on context. [GDPR Article 5](https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng/).

**Unresolved:** Identify the source owner, route disputes, track affected report periods alongside recipients; decide when a corrected report or decision review is needed.

## Discrimination, individual decisions

A group average can conceal unequal outcomes. An aggregate report can also be misused as a proxy for assessing a named worker. For U.S. employment selection procedures, the EEOC Uniform Guidelines address adverse impact; applicability to a particular measure depends on how it is used. GDPR Article 22 applies to certain solely automated decisions with legal or similarly significant effects, not every report. [EEOC Uniform Guidelines Q&A](https://www.eeoc.gov/laws/guidance/questions-and-answers-clarify-and-provide-common-interpretation-uniform-guidelines); [GDPR Article 22](https://eur-lex.europa.eu/eli/reg/2016/679/oj/).

**Unresolved:** Identify which analytics influence hiring, pay, promotion, performance, discipline, or termination; test for relevant impact where lawful; define meaningful human review, routes to contest where required.

## Retention, derived data

Source records, report extracts, validation evidence, derived tables may have different purposes alongside distinct retention needs. Keeping derived information indefinitely can preserve personal data or permit later re-identification. GDPR storage limitation applies within its scope, but it supplies no universal people-analytics schedule. [GDPR Article 5(1)(e)](https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng/).

**Unresolved:** Set retention by record purpose, jurisdiction. Define deletion or safer transformation. Document any lawful exception, review date, access controls.