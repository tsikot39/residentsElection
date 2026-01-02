import { faker } from '@faker-js/faker';

export interface CandidateFactoryOptions {
  userId?: string;
  positionId?: string;
  manifesto?: string;
  photoUrl?: string;
  approved?: boolean;
  approvedBy?: string;
}

export class CandidateFactory {
  /**
   * Create a candidate object (not persisted to DB)
   */
  static build(options: CandidateFactoryOptions = {}) {
    return {
      id: faker.string.uuid(),
      userId: options.userId || faker.string.uuid(),
      positionId: options.positionId || faker.string.uuid(),
      manifesto: options.manifesto || faker.lorem.paragraphs(3),
      photoUrl: options.photoUrl || faker.image.avatar(),
      approved: options.approved ?? true,
      approvedBy: options.approvedBy || null,
      approvedAt: options.approved ? new Date() : null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  }

  /**
   * Create multiple candidates
   */
  static buildList(count: number, options: CandidateFactoryOptions = {}) {
    return Array.from({ length: count }, () => this.build(options));
  }

  /**
   * Create an approved candidate
   */
  static buildApproved(options: Omit<CandidateFactoryOptions, 'approved'> = {}) {
    return this.build({
      ...options,
      approved: true,
      approvedBy: options.approvedBy || faker.string.uuid(),
    });
  }

  /**
   * Create a pending candidate (not approved)
   */
  static buildPending(options: Omit<CandidateFactoryOptions, 'approved'> = {}) {
    return this.build({
      ...options,
      approved: false,
      approvedBy: null,
    });
  }
}
