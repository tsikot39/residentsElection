import { faker } from '@faker-js/faker';
import { ElectionStatus, VotingType } from '@prisma/client';

export interface ElectionFactoryOptions {
  title?: string;
  description?: string;
  startDate?: Date;
  endDate?: Date;
  status?: ElectionStatus;
  votingType?: VotingType;
  maxRankings?: number;
  allowedDepartments?: string[];
  allowedYears?: number[];
}

export class ElectionFactory {
  /**
   * Create an election object (not persisted to DB)
   */
  static build(options: ElectionFactoryOptions = {}) {
    const now = new Date();
    const startDate = options.startDate || new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000); // 7 days ago
    const endDate = options.endDate || new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000); // 7 days from now

    return {
      id: faker.string.uuid(),
      title: options.title || faker.helpers.arrayElement([
        'Annual Resident Council Elections',
        'Chief Resident Selection',
        'Department Representative Election',
        'Program Director Advisory Board',
      ]),
      description: options.description || faker.lorem.paragraph(),
      startDate,
      endDate,
      status: options.status || ElectionStatus.ACTIVE,
      votingType: options.votingType || VotingType.STANDARD,
      maxRankings: options.maxRankings || (options.votingType === VotingType.RANKED_CHOICE ? 3 : null),
      allowedDepartments: options.allowedDepartments || null,
      allowedYears: options.allowedYears || null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  }

  /**
   * Create multiple elections
   */
  static buildList(count: number, options: ElectionFactoryOptions = {}) {
    return Array.from({ length: count }, () => this.build(options));
  }

  /**
   * Create an active election
   */
  static buildActive(options: Omit<ElectionFactoryOptions, 'status'> = {}) {
    const now = new Date();
    return this.build({
      ...options,
      status: ElectionStatus.ACTIVE,
      startDate: options.startDate || new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000),
      endDate: options.endDate || new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000),
    });
  }

  /**
   * Create a completed election
   */
  static buildCompleted(options: Omit<ElectionFactoryOptions, 'status'> = {}) {
    const now = new Date();
    return this.build({
      ...options,
      status: ElectionStatus.COMPLETED,
      startDate: options.startDate || new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000),
      endDate: options.endDate || new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000),
    });
  }

  /**
   * Create a draft election
   */
  static buildDraft(options: Omit<ElectionFactoryOptions, 'status'> = {}) {
    return this.build({ ...options, status: ElectionStatus.DRAFT });
  }

  /**
   * Create a ranked-choice election
   */
  static buildRankedChoice(options: Omit<ElectionFactoryOptions, 'votingType'> = {}) {
    return this.build({
      ...options,
      votingType: VotingType.RANKED_CHOICE,
      maxRankings: options.maxRankings || 3,
    });
  }

  /**
   * Create an election with eligibility rules
   */
  static buildWithEligibility(
    departments: string[],
    years: number[],
    options: ElectionFactoryOptions = {}
  ) {
    return this.build({
      ...options,
      allowedDepartments: departments,
      allowedYears: years,
    });
  }
}
