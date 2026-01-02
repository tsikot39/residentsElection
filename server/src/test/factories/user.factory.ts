import { faker } from '@faker-js/faker';
import bcrypt from 'bcrypt';
import { UserRole } from '@prisma/client';

export interface UserFactoryOptions {
  email?: string;
  password?: string;
  role?: UserRole;
  name?: string;
  department?: string;
  yearOfResidency?: number;
  emailVerified?: boolean;
  twoFactorEnabled?: boolean;
}

export class UserFactory {
  /**
   * Create a user object (not persisted to DB)
   */
  static async build(options: UserFactoryOptions = {}) {
    const password = options.password || 'Password123!';
    const hashedPassword = await bcrypt.hash(password, 10);

    return {
      id: faker.string.uuid(),
      email: options.email || faker.internet.email().toLowerCase(),
      password: hashedPassword,
      role: options.role || UserRole.VOTER,
      name: options.name || faker.person.fullName(),
      department: options.department || faker.helpers.arrayElement([
        'Internal Medicine',
        'Surgery',
        'Pediatrics',
        'Emergency Medicine',
        'Radiology',
        'Anesthesiology',
      ]),
      yearOfResidency: options.yearOfResidency || faker.number.int({ min: 1, max: 5 }),
      emailVerified: options.emailVerified ?? true,
      twoFactorEnabled: options.twoFactorEnabled ?? false,
      twoFactorSecret: null,
      verificationToken: null,
      resetPasswordToken: null,
      resetPasswordExpires: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  }

  /**
   * Create multiple users
   */
  static async buildList(count: number, options: UserFactoryOptions = {}) {
    return Promise.all(
      Array.from({ length: count }, () => this.build(options))
    );
  }

  /**
   * Create a voter user
   */
  static async buildVoter(options: Omit<UserFactoryOptions, 'role'> = {}) {
    return this.build({ ...options, role: UserRole.VOTER });
  }

  /**
   * Create a candidate user
   */
  static async buildCandidate(options: Omit<UserFactoryOptions, 'role'> = {}) {
    return this.build({ ...options, role: UserRole.CANDIDATE });
  }

  /**
   * Create an admin user
   */
  static async buildAdmin(options: Omit<UserFactoryOptions, 'role'> = {}) {
    return this.build({ ...options, role: UserRole.ADMIN });
  }

  /**
   * Create a user with raw password (for testing login)
   */
  static async buildWithRawPassword(password: string = 'Password123!', options: UserFactoryOptions = {}) {
    const user = await this.build({ ...options, password });
    return { ...user, rawPassword: password };
  }
}
