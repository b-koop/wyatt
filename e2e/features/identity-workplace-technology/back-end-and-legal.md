# Back-end processing, plus legal boundaries

This folder describes generic identity, access, equipment, plus software workflows. It does not claim that a particular system or service supports them.

See the [capability map](../hr-erp/classification-map.md), [tag rules](../hr-erp/tags.md), plus the [source register](../hr-erp/source-register.md).

## Processing handoffs, records

- An authorized worker or engagement record can trigger onboarding work. A manager or accountable sponsor states the work purpose; designated approvers authorize access. The source record does not establish a universal start-to-provision deadline.
- Provisioning assigns only approved permissions. Failed provisioning needs a visible unresolved status, owner, plus outcome. Reconcile the granted access with the approved request; do not treat request approval as proof of successful access.
- A mover event should prompt access review: compare current permissions with the new role, location, plus duties. Revoke access that no longer has an approved purpose; avoid adding access before authorization.
- A leaver event should notify access owners, disable or remove accounts or credentials, then track equipment return. NIST requires organizations to define notification periods, along with disabling periods; it does not set one universal deadline. Record late actions, ownership, plus reason so delayed removal remains visible.
- Account records should support authorized users, account owners, approvals, privileges, status, alongside lifecycle changes. Asset records should support inventory, accountability, custody, plus disposition. Keep worker identity data, access records, incident details, plus asset records limited to authorized purposes for authorized users.
- Lost equipment is an incident handoff: identify the asset with relevant access, assess exposure, assign response ownership, then record status. The appropriate response depends on the organization’s security procedures plus incident facts.
- Avoid shared credentials where individual accountability is needed. When a person leaves a shared-account group, NIST calls for changing shared-account authenticators in the circumstances defined by its control; organizations must establish their procedures.

## Evidence, legal scope

NIST SP 800-53 Rev. 5 is a security, privacy control catalog. Its account-management, least-privilege controls support access approvals, account lifecycle management, reviews, plus termination/transfer coordination. CM-8 supports component inventory; IR-6 supports incident reporting. These controls are not a jurisdiction-neutral employment law or proof of product behavior. [NIST SP 800-53 Rev. 5.1](https://csrc.nist.gov/CSRC/media/Projects/risk-management/800-53%20Downloads/800-53r5/SP_800-53_v5_1-derived-OSCAL.pdf)

For UK workers, UK GDPR, the Data Protection Act 2018 may apply to personal data in access, asset, plus monitoring records. The ICO says employers should define a purpose, lawful basis, use proportionate monitoring, inform workers, plus assess high-risk monitoring. Monitoring personal devices or homeworking can expose private information. Apply current local law; seek qualified advice. The ICO monitoring guidance is under review. [ICO: Worker data protection](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/employment/monitoring-workers/data-protection-and-monitoring-workers/); [ICO: monitoring methods](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/employment/monitoring-workers/specific-data-protection-considerations-for-different-ways-or-methods-of-monitoring-workers/); [UK GDPR text](https://www.legislation.gov.uk/eur/2016/679/contents)

Do not infer identical duties across jurisdictions, employees, contractors, or equipment ownership models. The applicable legal entity, work location, worker status, contract, plus system context need review.
