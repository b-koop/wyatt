ALTER TABLE workforce.employee_enrollment_offers
  ADD COLUMN late_election_policy text,
  ADD CONSTRAINT employee_enrollment_late_election_policy_check CHECK (
    late_election_policy IS NULL OR (
      election_effective_on IS NOT NULL
      AND late_election_policy IN ('closed', 'exception_review')
    )
  );
