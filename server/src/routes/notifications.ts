import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import {
  sendElectionStartedEmail,
  sendElectionEndingEmail,
  sendCandidateRegistrationEmail,
  sendResultsAnnouncementEmail,
  sendAdminDigestEmail,
} from '../utils/email.js';
import { emailTemplates } from '../utils/emailTemplates.js';
import { reminderService } from '../utils/reminderService.js';

const ElectionNotificationSchema = z.object({
  electionId: z.string(),
});

const CustomNotificationSchema = z.object({
  subject: z.string(),
  message: z.string(),
  filterDepartment: z.string().optional(),
  filterYear: z.string().optional(),
  filterVotingStatus: z.enum(['voted', 'not-voted', 'all']).optional(),
});

export async function notificationRoutes(fastify: FastifyInstance) {
  // Notify all voters about election start
  fastify.post('/notifications/election-started', async (request, reply) => {
    const user = request.user;
    if (!user || user.role !== 'ADMIN') {
      return reply.status(403).send({ error: 'Admin access required' });
    }

    try {
      const { electionId } = ElectionNotificationSchema.parse(request.body);

      const election = await fastify.prisma.election.findUnique({
        where: { id: electionId },
        include: {
          positions: true,
        },
      });

      if (!election) {
        return reply.status(404).send({ error: 'Election not found' });
      }

      // Get all voters
      const voters = await fastify.prisma.user.findMany({
        where: {
          role: { in: ['VOTER', 'CANDIDATE'] },
        },
      });

      const positions = election.positions.map((p) => p.name);
      
      // Send emails to all voters
      const emailPromises = voters.map((voter) =>
        sendElectionStartedEmail(
          voter.email,
          voter.name,
          election.title,
          election.description,
          election.startDate.toLocaleDateString(),
          election.endDate.toLocaleDateString(),
          positions
        )
      );

      await Promise.all(emailPromises);

      return {
        success: true,
        message: `Election started notification sent to ${voters.length} voters`,
      };
    } catch (error) {
      console.error('Error sending election started notifications:', error);
      return reply.status(500).send({ error: 'Failed to send notifications' });
    }
  });

  // Send reminders to users who haven't voted
  fastify.post('/notifications/election-ending', async (request, reply) => {
    const user = request.user;
    if (!user || user.role !== 'ADMIN') {
      return reply.status(403).send({ error: 'Admin access required' });
    }

    try {
      const { electionId } = ElectionNotificationSchema.parse(request.body);

      const election = await fastify.prisma.election.findUnique({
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

      if (!election) {
        return reply.status(404).send({ error: 'Election not found' });
      }

      // Calculate hours remaining
      const now = new Date();
      const hoursRemaining = Math.max(
        0,
        Math.floor((election.endDate.getTime() - now.getTime()) / (1000 * 60 * 60))
      );

      // Get all voters
      const allVoters = await fastify.prisma.user.findMany({
        where: {
          role: { in: ['VOTER', 'CANDIDATE'] },
        },
      });

      const positions = election.positions.map((p) => p.name);

      // Send personalized reminders
      const emailPromises = allVoters.map((voter) => {
        // Find which positions this voter has voted for
        const votedPositions: string[] = [];
        election.positions.forEach((position) => {
          const hasVoted = position.votes.some((vote) => vote.userId === voter.id);
          if (hasVoted) {
            votedPositions.push(position.name);
          }
        });

        return sendElectionEndingEmail(
          voter.email,
          voter.name,
          election.title,
          election.endDate.toLocaleDateString(),
          hoursRemaining,
          positions,
          votedPositions
        );
      });

      await Promise.all(emailPromises);

      return {
        success: true,
        message: `Election ending reminders sent to ${allVoters.length} voters`,
      };
    } catch (error) {
      console.error('Error sending election ending reminders:', error);
      return reply.status(500).send({ error: 'Failed to send reminders' });
    }
  });

  // Notify all participants about election results
  fastify.post('/notifications/results', async (request, reply) => {
    const user = request.user;
    if (!user || user.role !== 'ADMIN') {
      return reply.status(403).send({ error: 'Admin access required' });
    }

    try {
      const { electionId } = ElectionNotificationSchema.parse(request.body);

      const election = await fastify.prisma.election.findUnique({
        where: { id: electionId },
        include: {
          positions: {
            include: {
              votes: {
                include: {
                  candidate: {
                    include: {
                      user: true,
                    },
                  },
                },
              },
            },
          },
        },
      });

      if (!election) {
        return reply.status(404).send({ error: 'Election not found' });
      }

      // Calculate results for each position
      const results = election.positions.map((position) => {
        const voteCounts = new Map<string, { name: string; count: number }>();

        position.votes.forEach((vote) => {
          const candidateName = vote.candidate.user.name;
          const current = voteCounts.get(vote.candidateId) || {
            name: candidateName,
            count: 0,
          };
          current.count++;
          voteCounts.set(vote.candidateId, current);
        });

        // Find winner (most votes)
        let winner = 'No votes cast';
        let maxVotes = 0;
        voteCounts.forEach((data) => {
          if (data.count > maxVotes) {
            maxVotes = data.count;
            winner = data.name;
          }
        });

        return {
          position: position.name,
          winner,
          votes: maxVotes,
        };
      });

      // Get all participants (voters and candidates)
      const participants = await fastify.prisma.user.findMany({
        where: {
          role: { in: ['VOTER', 'CANDIDATE'] },
        },
      });

      // Send results to all participants
      const emailPromises = participants.map((participant) =>
        sendResultsAnnouncementEmail(
          participant.email,
          participant.name,
          election.title,
          results
        )
      );

      await Promise.all(emailPromises);

      return {
        success: true,
        message: `Results announcement sent to ${participants.length} participants`,
      };
    } catch (error) {
      console.error('Error sending results announcement:', error);
      return reply.status(500).send({ error: 'Failed to send results' });
    }
  });

  // Send daily admin digest
  fastify.post('/notifications/admin-digest', async (request, reply) => {
    const user = request.user;
    if (!user || user.role !== 'ADMIN') {
      return reply.status(403).send({ error: 'Admin access required' });
    }

    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);

      // Get active elections
      const activeElections = await fastify.prisma.election.count({
        where: {
          status: 'ACTIVE',
        },
      });

      // Get votes cast today
      const votesToday = await fastify.prisma.vote.count({
        where: {
          createdAt: {
            gte: today,
            lt: tomorrow,
          },
        },
      });

      // Get new candidates today
      const newCandidates = await fastify.prisma.candidate.count({
        where: {
          createdAt: {
            gte: today,
            lt: tomorrow,
          },
        },
      });

      // Calculate overall participation rate
      const totalVoters = await fastify.prisma.user.count({
        where: {
          role: { in: ['VOTER', 'CANDIDATE'] },
        },
      });

      const totalVotes = await fastify.prisma.vote.count();
      const totalPositions = await fastify.prisma.position.count({
        where: {
          election: {
            status: 'ACTIVE',
          },
        },
      });

      const participationRate =
        totalPositions > 0 && totalVoters > 0
          ? (totalVotes / (totalVoters * totalPositions)) * 100
          : 0;

      // Generate alerts
      const alerts: string[] = [];

      // Check for elections ending soon
      const endingSoon = await fastify.prisma.election.findMany({
        where: {
          status: 'ACTIVE',
          endDate: {
            lte: new Date(Date.now() + 24 * 60 * 60 * 1000), // Next 24 hours
          },
        },
      });

      if (endingSoon.length > 0) {
        alerts.push(
          `${endingSoon.length} election(s) ending in the next 24 hours`
        );
      }

      // Check for low participation
      if (participationRate < 30 && totalPositions > 0) {
        alerts.push(
          `Low participation rate: ${participationRate.toFixed(1)}%`
        );
      }

      // Check for positions with no candidates
      const emptyPositions = await fastify.prisma.position.findMany({
        where: {
          election: {
            status: { in: ['DRAFT', 'ACTIVE'] },
          },
          candidates: {
            none: {},
          },
        },
        include: {
          election: true,
        },
      });

      if (emptyPositions.length > 0) {
        alerts.push(
          `${emptyPositions.length} position(s) have no candidates`
        );
      }

      // Get all admins
      const admins = await fastify.prisma.user.findMany({
        where: {
          role: 'ADMIN',
        },
      });

      // Send digest to all admins
      const emailPromises = admins.map((admin) =>
        sendAdminDigestEmail(
          admin.email,
          today.toLocaleDateString(),
          activeElections,
          votesToday,
          newCandidates,
          participationRate,
          alerts.length > 0 ? alerts : ['All systems operating normally']
        )
      );

      await Promise.all(emailPromises);

      return {
        success: true,
        message: `Daily digest sent to ${admins.length} admin(s)`,
        stats: {
          activeElections,
          votesToday,
          newCandidates,
          participationRate: participationRate.toFixed(1) + '%',
          alerts,
        },
      };
    } catch (error) {
      console.error('Error sending admin digest:', error);
      return reply.status(500).send({ error: 'Failed to send digest' });
    }
  });

  // Send custom notification to filtered users
  fastify.post('/notifications/custom', async (request, reply) => {
    const user = request.user;
    if (!user || user.role !== 'ADMIN') {
      return reply.status(403).send({ error: 'Admin access required' });
    }

    try {
      const {
        subject,
        message,
        filterDepartment,
        filterYear,
        filterVotingStatus,
      } = CustomNotificationSchema.parse(request.body);

      // Build user query based on filters
      const userWhere: any = {
        role: { in: ['VOTER', 'CANDIDATE'] },
      };

      if (filterDepartment) {
        userWhere.department = filterDepartment;
      }

      if (filterYear) {
        userWhere.yearOfResidency = filterYear;
      }

      let recipients = await fastify.prisma.user.findMany({
        where: userWhere,
      });

      // Filter by voting status if specified
      if (filterVotingStatus && filterVotingStatus !== 'all') {
        const hasVoted = filterVotingStatus === 'voted';
        const votersWithVotes = await fastify.prisma.user.findMany({
          where: userWhere,
          include: {
            votes: true,
          },
        });

        recipients = votersWithVotes.filter(
          (voter) => (voter.votes.length > 0) === hasVoted
        );
      }

      // Create HTML email
      const html = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #f4f4f4;">
          <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f4f4f4; padding: 20px;">
            <tr>
              <td align="center">
                <table width="600" cellpadding="0" cellspacing="0" style="background-color: white; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
                  <!-- Header -->
                  <tr>
                    <td style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 40px 20px; text-align: center;">
                      <h1 style="color: white; margin: 0; font-size: 28px;">Resident Doctors Election</h1>
                      <p style="color: rgba(255,255,255,0.9); margin: 10px 0 0 0; font-size: 14px;">Important Announcement</p>
                    </td>
                  </tr>
                  
                  <!-- Content -->
                  <tr>
                    <td style="padding: 40px 30px;">
                      <p style="color: #333; font-size: 16px; line-height: 1.6; margin: 0 0 20px 0; white-space: pre-wrap;">${message}</p>
                    </td>
                  </tr>
                  
                  <!-- Footer -->
                  <tr>
                    <td style="background-color: #f8f9fa; padding: 20px 30px; text-align: center; border-top: 1px solid #e9ecef;">
                      <p style="color: #6c757d; font-size: 12px; margin: 0;">
                        This is an automated message from the Resident Doctors Election System
                      </p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
        </body>
        </html>
      `;

      const text = `Resident Doctors Election\n\n${message}\n\nThis is an automated message from the Resident Doctors Election System`;

      // Import sendEmail if not already available
      const { sendEmail } = await import('../utils/email.js');

      // Send to all filtered recipients
      const emailPromises = recipients.map((recipient) =>
        sendEmail(recipient.email, subject, html, text)
      );

      await Promise.all(emailPromises);

      return {
        success: true,
        message: `Custom notification sent to ${recipients.length} recipient(s)`,
      };
    } catch (error) {
      console.error('Error sending custom notification:', error);
      return reply.status(500).send({ error: 'Failed to send notification' });
    }
  });

  // Preview email template
  fastify.get('/notifications/preview/:type', async (request, reply) => {
    const user = request.user;
    if (!user || user.role !== 'ADMIN') {
      return reply.status(403).send({ error: 'Admin access required' });
    }

    const { type } = request.params as { type: string };

    // Sample data for previews
    const sampleData: any = {
      electionStarted: {
        userName: 'Dr. John Doe',
        electionTitle: 'Annual Resident Council Elections 2024',
        electionDescription: 'Vote for your representatives in the resident council',
        startDate: '2024-06-01',
        endDate: '2024-06-15',
        positions: ['Chief Resident', 'Secretary', 'Social Chair'],
      },
      electionEnding: {
        userName: 'Dr. Jane Smith',
        electionTitle: 'Annual Resident Council Elections 2024',
        endDate: '2024-06-15',
        hoursRemaining: 12,
        positions: ['Chief Resident', 'Secretary', 'Social Chair'],
        votedPositions: ['Chief Resident'],
      },
      candidateRegistered: {
        userName: 'Dr. Alice Johnson',
        electionTitle: 'Annual Resident Council Elections 2024',
        position: 'Chief Resident',
        manifesto: 'I am committed to improving resident wellness and advocating for better working conditions...',
      },
      resultsAnnouncement: {
        userName: 'Dr. John Doe',
        electionTitle: 'Annual Resident Council Elections 2024',
        results: [
          { position: 'Chief Resident', winner: 'Dr. Alice Johnson', votes: 45 },
          { position: 'Secretary', winner: 'Dr. Bob Williams', votes: 38 },
          { position: 'Social Chair', winner: 'Dr. Carol Davis', votes: 42 },
        ],
      },
      adminDigest: {
        date: new Date().toLocaleDateString(),
        activeElections: 2,
        totalVotesToday: 28,
        newCandidates: 3,
        participationRate: 67.5,
        alerts: [
          '1 election ending in the next 24 hours',
          'Participation rate above 60%',
        ],
      },
    };

    if (!sampleData[type]) {
      return reply.status(400).send({ error: 'Invalid template type' });
    }

    const template = (emailTemplates as any)[type](sampleData[type]);

    reply.type('text/html');
    return template.html;
  });

  // Manually trigger reminders for a specific election
  fastify.post('/notifications/send-reminders', async (request, reply) => {
    const user = request.user;
    if (!user || user.role !== 'ADMIN') {
      return reply.status(403).send({ error: 'Admin access required' });
    }

    try {
      const { electionId } = ElectionNotificationSchema.parse(request.body);
      const result = await reminderService.sendElectionReminders(electionId);
      
      if (result.success) {
        return {
          success: true,
          message: result.message,
          remindersSent: result.remindersSent,
        };
      } else {
        return reply.status(400).send({ error: result.message });
      }
    } catch (error) {
      console.error('Error triggering reminders:', error);
      return reply.status(500).send({ error: 'Failed to send reminders' });
    }
  });

  // Trigger daily reminder check manually
  fastify.post('/notifications/trigger-daily-reminders', async (request, reply) => {
    const user = request.user;
    if (!user || user.role !== 'ADMIN') {
      return reply.status(403).send({ error: 'Admin access required' });
    }

    try {
      await reminderService.sendDailyReminders();
      return {
        success: true,
        message: 'Daily reminders triggered successfully',
      };
    } catch (error) {
      console.error('Error triggering daily reminders:', error);
      return reply.status(500).send({ error: 'Failed to trigger reminders' });
    }
  });

  // Get reminder service status
  fastify.get('/notifications/reminder-status', async (request, reply) => {
    const user = request.user;
    if (!user || user.role !== 'ADMIN') {
      return reply.status(403).send({ error: 'Admin access required' });
    }

    try {
      const status = reminderService.getStatus();
      return {
        success: true,
        jobs: status,
        message: 'Reminder service is running',
      };
    } catch (error) {
      console.error('Error getting reminder status:', error);
      return reply.status(500).send({ error: 'Failed to get status' });
    }
  });
}
