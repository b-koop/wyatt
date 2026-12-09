import { randomUUID } from 'node:crypto';
import { sql } from 'drizzle-orm';
import type { DatabaseTransaction } from '@wyatt/db';
import type { OrganizationId, PrincipalId } from '@wyatt/kernel';
import type { CandidateApplication, CandidateApplicationWithdrawal, CandidateOffer, OfferRepository, OfferResponse, OfferResponseStatus, OfferTerms, SelectionDecision } from '../application/offer-ports.js';

export class PostgresOfferRepository implements OfferRepository {
  constructor(private readonly transaction: DatabaseTransaction) {}
  async submitApplication(organizationId: OrganizationId, vacancyId: string, candidatePrincipalId: PrincipalId, verifiedEmail: string, at: Date): Promise<CandidateApplication | 'closed' | undefined> {
    const result = await this.transaction.execute(sql`INSERT INTO recruiting.candidate_applications (organization_id,id,vacancy_id,candidate_principal_id,verified_email,applied_at)
      SELECT ${organizationId}::uuid,${randomUUID()}::uuid,v.id,${candidatePrincipalId}::uuid,${verifiedEmail},${at} FROM recruiting.vacancies v
      WHERE v.organization_id=${organizationId}::uuid AND v.id=${vacancyId}::uuid AND (v.closes_at IS NULL OR v.closes_at > ${at})
      ON CONFLICT (organization_id,vacancy_id,candidate_principal_id) DO NOTHING
      RETURNING id,organization_id,vacancy_id,candidate_principal_id,verified_email,applied_at`);
    const row = result.rows[0];
    if (row) return application(row);
    const closed = await this.transaction.execute(sql`SELECT 1 FROM recruiting.vacancies
      WHERE organization_id=${organizationId}::uuid AND id=${vacancyId}::uuid AND closes_at <= ${at}`);
    return closed.rows[0] ? 'closed' : undefined;
  }
  async getApplication(organizationId: OrganizationId, id: string): Promise<CandidateApplication | undefined> {
    const result = await this.transaction.execute(sql`SELECT id,organization_id,vacancy_id,candidate_principal_id,verified_email,applied_at FROM recruiting.candidate_applications WHERE organization_id=${organizationId}::uuid AND id=${id}::uuid`);
    const row = result.rows[0]; return row ? application(row) : undefined;
  }
  async recordSelection(organizationId: OrganizationId, applicationId: string, decision: 'selected' | 'not_selected', recordedBy: PrincipalId, at: Date): Promise<SelectionDecision | 'already_decided' | undefined> {
    await this.lockApplicationLifecycle(organizationId, applicationId);
    const withdrawn = await this.transaction.execute(sql`SELECT 1 FROM recruiting.candidate_application_withdrawals WHERE organization_id=${organizationId}::uuid AND application_id=${applicationId}::uuid`);
    if (withdrawn.rows[0]) return 'already_decided';
    const result = await this.transaction.execute(sql`INSERT INTO recruiting.selection_decisions (organization_id,id,application_id,decision,recorded_by_principal_id,recorded_at)
      SELECT a.organization_id,${randomUUID()}::uuid,a.id,${decision},${recordedBy}::uuid,${at} FROM recruiting.candidate_applications a
      WHERE a.organization_id=${organizationId}::uuid AND a.id=${applicationId}::uuid ON CONFLICT (organization_id,application_id) DO NOTHING
      RETURNING id,application_id,decision,recorded_by_principal_id,recorded_at`);
    const row = result.rows[0];
    if (row) return selection(row);
    const existing = await this.transaction.execute(sql`SELECT id FROM recruiting.selection_decisions WHERE organization_id=${organizationId}::uuid AND application_id=${applicationId}::uuid`);
    return existing.rows[0] ? 'already_decided' : undefined;
  }
  async withdrawApplication(organizationId: OrganizationId, applicationId: string, candidatePrincipalId: PrincipalId, at: Date): Promise<CandidateApplicationWithdrawal | 'already_withdrawn' | 'already_decided' | undefined> {
    await this.lockApplicationLifecycle(organizationId, applicationId);
    const ownedApplication = await this.transaction.execute(sql`SELECT id FROM recruiting.candidate_applications
      WHERE organization_id=${organizationId}::uuid AND id=${applicationId}::uuid AND candidate_principal_id=${candidatePrincipalId}::uuid`);
    if (!ownedApplication.rows[0]) return undefined;
    const decision = await this.transaction.execute(sql`SELECT 1 FROM recruiting.selection_decisions
      WHERE organization_id=${organizationId}::uuid AND application_id=${applicationId}::uuid`);
    if (decision.rows[0]) return 'already_decided';
    const inserted = await this.transaction.execute(sql`INSERT INTO recruiting.candidate_application_withdrawals
      (organization_id,id,application_id,candidate_principal_id,withdrawn_at)
      VALUES (${organizationId}::uuid,${randomUUID()}::uuid,${applicationId}::uuid,${candidatePrincipalId}::uuid,${at})
      ON CONFLICT (organization_id,application_id) DO NOTHING RETURNING application_id,withdrawn_at`);
    const row = inserted.rows[0];
    return row
      ? { applicationId: String(row.application_id), status: 'withdrawn', withdrawnAt: date(row.withdrawn_at) }
      : 'already_withdrawn';
  }

  private async lockApplicationLifecycle(organizationId: OrganizationId, applicationId: string) {
    const key = `recruiting.application:${organizationId}:${applicationId}`;
    await this.transaction.execute(sql`SELECT pg_advisory_xact_lock(hashtextextended(${key}, 0))`);
  }
  async getDecision(organizationId: OrganizationId, id: string): Promise<SelectionDecision | undefined> {
    const result = await this.transaction.execute(sql`SELECT id,application_id,decision,recorded_by_principal_id,recorded_at FROM recruiting.selection_decisions WHERE organization_id=${organizationId}::uuid AND id=${id}::uuid`);
    const row = result.rows[0]; return row ? selection(row) : undefined;
  }
  async createTerms(organizationId: OrganizationId, selectionDecisionId: string, title: string, document: string, respondBy: Date, at: Date): Promise<OfferTerms | undefined> {
    const result = await this.transaction.execute(sql`INSERT INTO recruiting.offer_terms (organization_id,id,selection_decision_id,title,document,respond_by,created_at)
      SELECT d.organization_id,${randomUUID()}::uuid,d.id,${title},${document},${respondBy},${at} FROM recruiting.selection_decisions d
      WHERE d.organization_id=${organizationId}::uuid AND d.id=${selectionDecisionId}::uuid AND d.decision='selected'
      ON CONFLICT (organization_id,selection_decision_id) DO NOTHING RETURNING id,selection_decision_id,title,document,respond_by,created_at`);
    const row = result.rows[0]; return row ? terms(row) : undefined;
  }
  async getTerms(organizationId: OrganizationId, id: string): Promise<OfferTerms | undefined> {
    const result = await this.transaction.execute(sql`SELECT id,selection_decision_id,title,document,respond_by,created_at FROM recruiting.offer_terms WHERE organization_id=${organizationId}::uuid AND id=${id}::uuid`);
    const row = result.rows[0]; return row ? terms(row) : undefined;
  }
  async send(organizationId: OrganizationId, termsValue: OfferTerms, tokenHash: string, at: Date): Promise<OfferResponseStatus | undefined> {
    const id = randomUUID();
    const result = await this.transaction.execute(sql`WITH inserted AS (
      INSERT INTO recruiting.offers (organization_id,id,offer_terms_id,token_hash,status,sent_at)
      SELECT t.organization_id,${id}::uuid,t.id,${tokenHash},'pending_response',${at} FROM recruiting.offer_terms t
      JOIN recruiting.selection_decisions d ON d.organization_id=t.organization_id AND d.id=t.selection_decision_id AND d.decision='selected'
      WHERE t.organization_id=${organizationId}::uuid AND t.id=${termsValue.id}::uuid
      ON CONFLICT (organization_id,offer_terms_id) DO NOTHING RETURNING id,status,responded_at
    ) SELECT id,status,responded_at FROM inserted`);
    const row = result.rows[0]; return row ? offerStatus(row) : undefined;
  }
  async review(organizationId: OrganizationId, offerId: string, tokenHash: string, at: Date): Promise<CandidateOffer | undefined> {
    const result = await this.transaction.execute(sql`SELECT t.title,t.document,t.respond_by FROM recruiting.offers o JOIN recruiting.offer_terms t ON t.organization_id=o.organization_id AND t.id=o.offer_terms_id
      WHERE o.organization_id=${organizationId}::uuid AND o.id=${offerId}::uuid AND o.token_hash=${tokenHash} AND o.status='pending_response' AND t.respond_by>${at}`);
    const row = result.rows[0]; return row ? { title: String(row.title), document: String(row.document), respondBy: date(row.respond_by) } : undefined;
  }
  async respond(organizationId: OrganizationId, offerId: string, tokenHash: string, response: OfferResponse, at: Date): Promise<OfferResponseStatus | 'expired' | undefined> {
    const result = await this.transaction.execute(sql`SELECT * FROM recruiting.consume_offer_token(${organizationId}::uuid,${offerId}::uuid,${tokenHash},${response},${at})`);
    const row = result.rows[0]; if (!row) return undefined; return row.expired ? 'expired' : { offerId, status: String(row.status) as OfferResponseStatus['status'], respondedAt: date(row.responded_at) };
  }
  async status(organizationId: OrganizationId, offerId: string): Promise<OfferResponseStatus | undefined> {
    const result = await this.transaction.execute(sql`SELECT id,status,responded_at FROM recruiting.offers WHERE organization_id=${organizationId}::uuid AND id=${offerId}::uuid`);
    const row = result.rows[0]; return row ? offerStatus(row) : undefined;
  }
}
function application(row: Record<string, unknown>): CandidateApplication { return { id: String(row.id), organizationId: String(row.organization_id), vacancyId: String(row.vacancy_id), candidatePrincipalId: String(row.candidate_principal_id), verifiedEmail: String(row.verified_email), appliedAt: date(row.applied_at) }; }
function selection(row: Record<string, unknown>): SelectionDecision { return { id: String(row.id), applicationId: String(row.application_id), decision: String(row.decision) as SelectionDecision['decision'], recordedBy: String(row.recorded_by_principal_id), recordedAt: date(row.recorded_at) }; }
function terms(row: Record<string, unknown>): OfferTerms { return { id: String(row.id), selectionDecisionId: String(row.selection_decision_id), title: String(row.title), document: String(row.document), respondBy: date(row.respond_by), createdAt: date(row.created_at) }; }
function offerStatus(row: Record<string, unknown>): OfferResponseStatus { return { offerId: String(row.id), status: String(row.status) as OfferResponseStatus['status'], ...(row.responded_at ? { respondedAt: date(row.responded_at) } : {}) }; }
function date(value: unknown): Date { return value instanceof Date ? value : new Date(String(value)); }
