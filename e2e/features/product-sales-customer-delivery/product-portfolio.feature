@lifecycle_active_work @platform_erp
Feature: Manage product or service offerings

  Rule: Portfolio decisions describe proposed business practice, not a universal legal or software requirement.

    @actor_sales @process_sales @operation_review @evidence_domain_reference @coverage_suggested
    @important
    Scenario: Review customer feedback before changing an offering
      Given the offering owner has collected customer feedback plus delivery outcomes
      When the owner reviews the offering for continued sale
      Then the owner can record a decision to retain, change, or retire it
      And the supporting feedback remains available to authorized reviewers
      # Process framing only: the APQC PCF classifies product/service development; it does not establish this workflow. (https://www.apqc.org/resource-library/resource-listing/apqc-process-classification-framework-pcf-cross-industry-pdf-13)

    @actor_sales @process_sales @operation_update @evidence_domain_reference @coverage_suggested
    Scenario: Record an offering change before it is sold
      Given an offering has an approved change, plus an effective date
      When the offering owner publishes the revised description
      Then the revised description shows its effective date
      And authorized sales users can distinguish it from the prior version
      # Process framing only: the APQC PCF classifies product/service development; it does not establish this workflow. (https://www.apqc.org/resource-library/resource-listing/apqc-process-classification-framework-pcf-cross-industry-pdf-13)
