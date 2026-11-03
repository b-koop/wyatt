import { randomUUID } from 'node:crypto';
import { createDatabase, type Database } from '@wyatt/db';
import type { SubmitExpenseClaimInput } from '@wyatt/finance';
import { migrateModule } from '@wyatt/db/migrate';
import type { ExecutionContext, Result } from '@wyatt/kernel';
import { organizationMigrations } from '@wyatt/organization/migrations';
import { financeMigrations } from '@wyatt/finance/migrations';
import { createWyattApplication, type WyattApplication } from '@wyatt/service';

export class FinanceScenario {
  private ownerDatabase?: Database;
  private database?: Database;
  private wyatt?: WyattApplication;
  private context?: ExecutionContext;
  private created = false;
  private correctionResult?: Result<unknown>;
  private returnResult?: Result<unknown>;
  readonly expense = {
    amount: 42.75,
    transactionDate: '2026-01-14',
    currency: 'USD',
    purpose: 'Parking for a customer site visit',
    receiptReference: 'receipts/expense-001',
  };
  readonly returnReason = 'Please update the receipt evidence to match the submitted expense.';
  readonly correctedExpense = {
    purpose: 'Parking for the customer visit at the corrected location',
    receiptReference: 'receipts/expense-001-corrected',
  };

  readonly possibleDuplicateExpense = {
    ...this.expense,
    purpose: 'Taxi fare after the customer visit',
    receiptReference: 'receipts/expense-002',
  };


  readonly expenseWithoutReceipt = {
    amount: 42.75,
    transactionDate: '2026-01-14',
    currency: 'USD',
    purpose: 'Parking for a customer site visit',
    missingReceiptExplanation: 'The supplier did not provide a receipt for the parking purchase.',
  };
  readonly foreignExpense = {
    ...this.expense,
    currency: 'EUR',
  };

  async setUpEmployee(): Promise<void> {
    const ownerUrl = process.env.DATABASE_OWNER_URL;
    const appUrl = process.env.DATABASE_APP_URL;
    if (!ownerUrl || !appUrl) throw new Error('DATABASE_OWNER_URL and DATABASE_APP_URL are required for finance scenarios');
    await migrateModule(ownerUrl, 'organization', organizationMigrations);
    await migrateModule(ownerUrl, 'finance', financeMigrations);
    this.ownerDatabase = createDatabase(ownerUrl);
    this.database = createDatabase(appUrl);
    this.wyatt = createWyattApplication({ database: this.database, organizationBaseDomain: 'example.test' });
    const creator = {
      id: randomUUID() as ExecutionContext['principal']['id'],
      kind: 'user' as const,
      permissions: ['organization.create'],
    };
    const workspace = await this.wyatt.bootstrap.organization.createWorkspace(creator, {
      name: 'Finance Workspace',
      primaryOperatingJurisdiction: 'United States',
    });
    if (!workspace.ok) throw new Error('Given step must create the finance organization');
    this.created = true;
    this.context = {
      organizationId: workspace.value.id,
      principal: {
        id: randomUUID() as ExecutionContext['principal']['id'],
        kind: 'user',
        permissions: ['finance.expense.submit', 'finance.expense.read.own'],
      },
      now: new Date('2026-01-20T00:00:00.000Z'),
    };
  }

  async submitExpense(expense: SubmitExpenseClaimInput = this.expense): Promise<void> {
    if (!this.wyatt || !this.context) throw new Error('Given steps must establish an employee expense context first');
    this.result = await this.wyatt.modules.finance.submitExpenseClaim(this.context, expense);
  }

  async submitExpenseWithoutReceipt(): Promise<void> {
    await this.submitExpense(this.expenseWithoutReceipt);
  }
  async returnExpenseForReview(): Promise<void> {
    if (!this.wyatt || !this.context || !this.result?.ok) {
      throw new Error('Given steps must submit an expense claim before a reviewer can return it');
    }
    const claim = this.result.value as { readonly id?: unknown };
    if (typeof claim.id !== 'string') throw new Error('The submitted claim must have an identifier');
    this.returnResult = await this.wyatt.modules.finance.returnExpenseClaim({
      ...this.context,
      principal: {
        id: randomUUID() as ExecutionContext['principal']['id'],
        kind: 'user',
        permissions: ['finance.expense.review.return'],
      },
    }, {
      claimId: claim.id,
      reason: this.returnReason,
    });
  }

  async reviewReturnedExpense(): Promise<void> {
    if (!this.wyatt || !this.context || !this.returnResult?.ok) {
      throw new Error('Given steps must have a reviewer return the claim before it can be reviewed by the employee');
    }
    const returnedClaim = this.returnResult.value as { readonly id?: unknown };
    if (typeof returnedClaim.id !== 'string') throw new Error('The returned claim must have an identifier');
    this.reviewResult = await this.wyatt.modules.finance.getOwnExpenseClaim(this.context, {
      claimId: returnedClaim.id,
    });
  }
  async setUpReturnedExpense(): Promise<void> {
    await this.setUpEmployee();
    await this.submitExpense();
    await this.returnExpenseForReview();
  }

  async correctReturnedExpense(): Promise<void> {
    if (!this.wyatt || !this.context || !this.returnResult?.ok) {
      throw new Error('Given steps must have a reviewer return the claim before it can be corrected');
    }
    const returnedClaim = this.returnResult.value as { readonly id?: unknown };
    if (typeof returnedClaim.id !== 'string') throw new Error('The returned claim must have an identifier');
    this.correctionResult = await this.wyatt.modules.finance.correctReturnedExpenseClaim({
      ...this.context,
      principal: {
        ...this.context.principal,
        permissions: [...this.context.principal.permissions, 'finance.expense.correct.own'],
      },
    }, {
      claimId: returnedClaim.id,
      ...this.correctedExpense,
    });
  }

  async reviewCorrectedExpense(): Promise<void> {
    if (!this.wyatt || !this.context || !this.correctionResult?.ok) {
      throw new Error('When steps must correct the returned claim before the employee reviews it');
    }
    const correctedClaim = this.correctionResult.value as { readonly id?: unknown };
    if (typeof correctedClaim.id !== 'string') throw new Error('The corrected claim must have an identifier');
    this.reviewResult = await this.wyatt.modules.finance.getOwnExpenseClaim(this.context, {
      claimId: correctedClaim.id,
    });
  }


  async reviewExpenseDetails(): Promise<void> {
    if (!this.wyatt || !this.context || !this.result?.ok) {
      throw new Error('Given steps must submit an expense claim before it can be reviewed');
    }
    const submittedClaim = this.result.value as { readonly id?: unknown };
    if (typeof submittedClaim.id !== 'string') throw new Error('The submitted claim must have an identifier');
    this.reviewResult = await this.wyatt.modules.finance.getOwnExpenseClaim(this.context, {
      claimId: submittedClaim.id,
    });
  }

  get reviewedClaim(): Result<unknown> | undefined {
    return this.reviewResult;
  }

  get submittedClaim(): Result<unknown> | undefined {
    return this.result;
  }

  async close(): Promise<void> {
    const ownerDatabase = this.ownerDatabase;
    const database = this.database;
    try {
      if (ownerDatabase && this.context && this.created) {
        await ownerDatabase.pool.query('DELETE FROM organization.workspaces WHERE organization_id=$1', [this.context.organizationId]);
      }
    } finally {
      await Promise.all([ownerDatabase?.close(), database?.close()]);
    }
  }
}
