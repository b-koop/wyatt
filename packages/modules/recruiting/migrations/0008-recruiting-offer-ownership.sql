ALTER TABLE recruiting.candidate_applications
  DROP CONSTRAINT candidate_applications_organization_id_vacancy_id_fkey,
  ADD CONSTRAINT candidate_applications_organization_id_vacancy_id_fkey
    FOREIGN KEY (organization_id, vacancy_id)
    REFERENCES recruiting.vacancies (organization_id, id) ON DELETE CASCADE;

ALTER TABLE recruiting.selection_decisions
  DROP CONSTRAINT selection_decisions_organization_id_application_id_fkey,
  ADD CONSTRAINT selection_decisions_organization_id_application_id_fkey
    FOREIGN KEY (organization_id, application_id)
    REFERENCES recruiting.candidate_applications (organization_id, id) ON DELETE CASCADE;

ALTER TABLE recruiting.offer_terms
  DROP CONSTRAINT offer_terms_organization_id_selection_decision_id_fkey,
  ADD CONSTRAINT offer_terms_organization_id_selection_decision_id_fkey
    FOREIGN KEY (organization_id, selection_decision_id)
    REFERENCES recruiting.selection_decisions (organization_id, id) ON DELETE CASCADE;

ALTER TABLE recruiting.offers
  DROP CONSTRAINT offers_organization_id_offer_terms_id_fkey,
  ADD CONSTRAINT offers_organization_id_offer_terms_id_fkey
    FOREIGN KEY (organization_id, offer_terms_id)
    REFERENCES recruiting.offer_terms (organization_id, id) ON DELETE CASCADE;

REVOKE UPDATE (status, responded_at) ON TABLE recruiting.offers FROM wyatt_app;
