import cron from 'node-cron';
import { prisma } from '../db/prisma.js';
import { sendElectionEndingEmail } from './email.js';

export class ReminderService {
  private static instance: ReminderService;
  private jobs: Map<string, cron.ScheduledTask> = new Map();

  private constructor() {}

  static getInstance(): ReminderService {
    if (!ReminderService.instance) {
      ReminderService.instance = new ReminderService();
    }
    return ReminderService.instance;
  }

  // Start the reminder service with daily checks
  start() {
    // Run every day at 9 AM
    const dailyReminder = cron.schedule('0 9 * * *', async () => {
      console.log('Running daily voting reminders...');
      await this.sendDailyReminders();
    });

    this.jobs.set('daily-reminder', dailyReminder);
    console.log('📧 Reminder service started - Daily reminders at 9 AM');
  }

  // Send reminders to users who haven't voted in active elections
  async sendDailyReminders() {
    try {
      const activeElections = await prisma.election.findMany({
        where: {
          status: 'ACTIVE',
        },
        include: {
          positions: {
            include: {
              votes: {
                include: {
                  user: true,
                },
              },
            },
          },
        },
      });

      if (activeElections.length === 0) {
        console.log('No active elections - skipping reminders');
        return;
      }

      for (const election of activeElections) {
        // Calculate hours remaining
        const now = new Date();
        const hoursRemaining = Math.max(
          0,
          Math.floor((election.endDate.getTime() - now.getTime()) / (1000 * 60 * 60))
        );

        // Only send reminders if election is ending within 48 hours or if it's been active for more than 24 hours
        const hoursSinceStart = Math.floor((now.getTime() - election.startDate.getTime()) / (1000 * 60 * 60));
        
        if (hoursRemaining > 48 && hoursSinceStart < 24) {
          console.log(`Skipping election "${election.title}" - not urgent yet`);
          continue;
        }

        await this.sendElectionReminders(election.id);
      }
    } catch (error) {
      console.error('Error sending daily reminders:', error);
    }
  }

  // Send reminders for a specific election
  async sendElectionReminders(electionId: string) {
    try {
      const election = await prisma.election.findUnique({
        where: { id: electionId },
        include: {
          positions: {
            include: {
              votes: {
                include: {
                  user: true,
                },
              },
            },
          },
        },
      });

      if (!election || election.status !== 'ACTIVE') {
        console.log(`Election ${electionId} is not active`);
        return { success: false, message: 'Election not active' };
      }

      // Get all voters
      const allVoters = await prisma.user.findMany({
        where: {
          role: { in: ['VOTER', 'CANDIDATE'] },
        },
      });

      const positions = election.positions.map((p) => p.name);
      const now = new Date();
      const hoursRemaining = Math.max(
        0,
        Math.floor((election.endDate.getTime() - now.getTime()) / (1000 * 60 * 60))
      );

      let remindersSent = 0;
      const emailPromises = [];

      for (const voter of allVoters) {
        // Find which positions this voter has voted for
        const votedPositions: string[] = [];
        election.positions.forEach((position) => {
          const hasVoted = position.votes.some((vote) => vote.userId === voter.id);
          if (hasVoted) {
            votedPositions.push(position.name);
          }
        });

        // Only send reminder if user hasn't voted for all positions
        if (votedPositions.length < positions.length) {
          const promise = sendElectionEndingEmail(
            voter.email,
            voter.name,
            election.title,
            election.endDate.toLocaleDateString(),
            hoursRemaining,
            positions,
            votedPositions
          ).then(() => {
            remindersSent++;
          }).catch(err => {
            console.error(`Failed to send reminder to ${voter.email}:`, err);
          });

          emailPromises.push(promise);
        }
      }

      await Promise.all(emailPromises);

      console.log(`Sent ${remindersSent} reminders for election: ${election.title}`);
      return {
        success: true,
        message: `Sent ${remindersSent} reminders`,
        remindersSent,
      };
    } catch (error) {
      console.error('Error sending election reminders:', error);
      return { success: false, message: 'Failed to send reminders' };
    }
  }

  // Stop all scheduled jobs
  stop() {
    this.jobs.forEach((job, name) => {
      job.stop();
      console.log(`Stopped job: ${name}`);
    });
    this.jobs.clear();
    console.log('📧 Reminder service stopped');
  }

  // Get status of all jobs
  getStatus() {
    const status: Record<string, boolean> = {};
    this.jobs.forEach((job, name) => {
      status[name] = job.getStatus() === 'scheduled';
    });
    return status;
  }
}

// Export singleton instance
export const reminderService = ReminderService.getInstance();
