// Email Templates for Election Notifications

interface EmailTemplate {
  subject: string;
  html: string;
  text: string;
}

export const emailTemplates = {
  electionStarted: (data: {
    userName: string;
    electionTitle: string;
    electionDescription: string;
    startDate: string;
    endDate: string;
    positions: string[];
  }): EmailTemplate => ({
    subject: `🗳️ Election Started: ${data.electionTitle}`,
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #3b82f6 0%, #1e40af 100%); color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
            .content { background: #fff; padding: 30px; border: 1px solid #e5e7eb; }
            .button { display: inline-block; background: #3b82f6; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; margin: 20px 0; }
            .footer { background: #f9fafb; padding: 20px; text-align: center; font-size: 12px; color: #6b7280; border-radius: 0 0 8px 8px; }
            .positions { background: #f3f4f6; padding: 15px; border-radius: 6px; margin: 15px 0; }
            .position-item { padding: 5px 0; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>🗳️ Election Has Started!</h1>
            </div>
            <div class="content">
              <h2>Hello ${data.userName},</h2>
              <p>An important election has just started and your vote matters!</p>
              
              <h3>${data.electionTitle}</h3>
              <p>${data.electionDescription}</p>
              
              <div class="positions">
                <strong>Positions to vote for:</strong>
                ${data.positions.map(p => `<div class="position-item">✓ ${p}</div>`).join('')}
              </div>
              
              <p><strong>Election Period:</strong><br>
              From: ${new Date(data.startDate).toLocaleDateString()}<br>
              Until: ${new Date(data.endDate).toLocaleDateString()}</p>
              
              <p style="text-align: center;">
                <a href="${process.env.CLIENT_URL || 'http://localhost:5173'}/vote" class="button">
                  Cast Your Vote Now
                </a>
              </p>
              
              <p>Don't miss this opportunity to have your voice heard!</p>
            </div>
            <div class="footer">
              <p>This is an automated message from the Resident Doctors Election System.</p>
              <p>If you have questions, please contact your election administrator.</p>
            </div>
          </div>
        </body>
      </html>
    `,
    text: `
Election Started: ${data.electionTitle}

Hello ${data.userName},

An important election has just started!

${data.electionTitle}
${data.electionDescription}

Positions to vote for:
${data.positions.map(p => `- ${p}`).join('\n')}

Election Period:
From: ${new Date(data.startDate).toLocaleDateString()}
Until: ${new Date(data.endDate).toLocaleDateString()}

Cast your vote at: ${process.env.CLIENT_URL || 'http://localhost:5173'}/vote

Don't miss this opportunity to have your voice heard!
    `,
  }),

  electionEnding: (data: {
    userName: string;
    electionTitle: string;
    endDate: string;
    hoursRemaining: number;
    positions: string[];
    votedPositions: string[];
  }): EmailTemplate => ({
    subject: `⏰ Reminder: ${data.electionTitle} ends in ${data.hoursRemaining} hours!`,
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%); color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
            .content { background: #fff; padding: 30px; border: 1px solid #e5e7eb; }
            .button { display: inline-block; background: #f59e0b; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; margin: 20px 0; }
            .footer { background: #f9fafb; padding: 20px; text-align: center; font-size: 12px; color: #6b7280; border-radius: 0 0 8px 8px; }
            .urgent { background: #fef3c7; padding: 15px; border-left: 4px solid #f59e0b; margin: 15px 0; }
            .status { padding: 10px; margin: 10px 0; border-radius: 6px; }
            .voted { background: #d1fae5; color: #065f46; }
            .not-voted { background: #fee2e2; color: #991b1b; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>⏰ Last Chance to Vote!</h1>
            </div>
            <div class="content">
              <h2>Hello ${data.userName},</h2>
              
              <div class="urgent">
                <strong>⚠️ Time is running out!</strong><br>
                The election "${data.electionTitle}" ends in <strong>${data.hoursRemaining} hours</strong>.
              </div>
              
              <p><strong>Voting Status:</strong></p>
              ${data.votedPositions.length > 0 ? `
                <div class="status voted">
                  ✓ You've voted for: ${data.votedPositions.join(', ')}
                </div>
              ` : ''}
              
              ${data.positions.filter(p => !data.votedPositions.includes(p)).length > 0 ? `
                <div class="status not-voted">
                  ✗ Still need to vote for: ${data.positions.filter(p => !data.votedPositions.includes(p)).join(', ')}
                </div>
              ` : ''}
              
              ${data.votedPositions.length === data.positions.length ? `
                <p>Thank you for participating! You've voted for all positions. 🎉</p>
              ` : `
                <p style="text-align: center;">
                  <a href="${process.env.CLIENT_URL || 'http://localhost:5173'}/vote" class="button">
                    Complete Your Vote Now
                  </a>
                </p>
                <p>Don't let this opportunity pass! Your vote matters.</p>
              `}
            </div>
            <div class="footer">
              <p>Election ends on ${new Date(data.endDate).toLocaleString()}</p>
            </div>
          </div>
        </body>
      </html>
    `,
    text: `
Last Chance to Vote!

Hello ${data.userName},

Time is running out! The election "${data.electionTitle}" ends in ${data.hoursRemaining} hours.

Voting Status:
${data.votedPositions.length > 0 ? `✓ Voted for: ${data.votedPositions.join(', ')}` : ''}
${data.positions.filter(p => !data.votedPositions.includes(p)).length > 0 ? 
  `✗ Still need to vote for: ${data.positions.filter(p => !data.votedPositions.includes(p)).join(', ')}` : ''}

${data.votedPositions.length < data.positions.length ? 
  `Cast your vote at: ${process.env.CLIENT_URL || 'http://localhost:5173'}/vote` : 
  'Thank you for participating!'}

Election ends: ${new Date(data.endDate).toLocaleString()}
    `,
  }),

  candidateRegistered: (data: {
    userName: string;
    electionTitle: string;
    position: string;
    manifesto: string;
  }): EmailTemplate => ({
    subject: `✅ Candidate Registration Confirmed - ${data.position}`,
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #10b981 0%, #059669 100%); color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
            .content { background: #fff; padding: 30px; border: 1px solid #e5e7eb; }
            .button { display: inline-block; background: #10b981; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; margin: 20px 0; }
            .footer { background: #f9fafb; padding: 20px; text-align: center; font-size: 12px; color: #6b7280; border-radius: 0 0 8px 8px; }
            .info-box { background: #f0fdf4; padding: 15px; border-radius: 6px; margin: 15px 0; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>✅ Registration Successful!</h1>
            </div>
            <div class="content">
              <h2>Congratulations ${data.userName}!</h2>
              
              <p>You have successfully registered as a candidate for the <strong>${data.position}</strong> position.</p>
              
              <div class="info-box">
                <strong>Election:</strong> ${data.electionTitle}<br>
                <strong>Position:</strong> ${data.position}<br>
                <strong>Your Manifesto:</strong><br>
                <p style="font-style: italic; margin-top: 10px;">${data.manifesto.substring(0, 200)}${data.manifesto.length > 200 ? '...' : ''}</p>
              </div>
              
              <p><strong>What happens next?</strong></p>
              <ul>
                <li>Your profile is now visible to all voters</li>
                <li>You can update your manifesto and profile anytime</li>
                <li>Campaign and connect with voters</li>
                <li>Track your performance in the results dashboard</li>
              </ul>
              
              <p style="text-align: center;">
                <a href="${process.env.CLIENT_URL || 'http://localhost:5173'}/profile" class="button">
                  Manage Your Profile
                </a>
              </p>
              
              <p>Good luck with your campaign!</p>
            </div>
            <div class="footer">
              <p>Best of luck in the election!</p>
            </div>
          </div>
        </body>
      </html>
    `,
    text: `
Candidate Registration Confirmed!

Congratulations ${data.userName}!

You have successfully registered as a candidate for the ${data.position} position.

Election: ${data.electionTitle}
Position: ${data.position}

Your Manifesto:
${data.manifesto.substring(0, 200)}${data.manifesto.length > 200 ? '...' : ''}

What happens next?
- Your profile is now visible to all voters
- You can update your manifesto and profile anytime
- Campaign and connect with voters
- Track your performance in the results dashboard

Manage your profile at: ${process.env.CLIENT_URL || 'http://localhost:5173'}/profile

Good luck with your campaign!
    `,
  }),

  resultsAnnouncement: (data: {
    userName: string;
    electionTitle: string;
    results: Array<{ position: string; winner: string; votes: number }>;
  }): EmailTemplate => ({
    subject: `📊 Results Announced: ${data.electionTitle}`,
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #8b5cf6 0%, #6d28d9 100%); color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
            .content { background: #fff; padding: 30px; border: 1px solid #e5e7eb; }
            .button { display: inline-block; background: #8b5cf6; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; margin: 20px 0; }
            .footer { background: #f9fafb; padding: 20px; text-align: center; font-size: 12px; color: #6b7280; border-radius: 0 0 8px 8px; }
            .result { background: #faf5ff; padding: 15px; margin: 10px 0; border-radius: 6px; border-left: 4px solid #8b5cf6; }
            .winner { font-size: 18px; font-weight: bold; color: #6d28d9; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>📊 Election Results</h1>
            </div>
            <div class="content">
              <h2>Hello ${data.userName},</h2>
              
              <p>The results for <strong>${data.electionTitle}</strong> are now official!</p>
              
              ${data.results.map(r => `
                <div class="result">
                  <strong>Position:</strong> ${r.position}<br>
                  <div class="winner">🏆 Winner: ${r.winner}</div>
                  <small>Votes received: ${r.votes}</small>
                </div>
              `).join('')}
              
              <p>Thank you for participating in this democratic process. Your vote helped make this election successful!</p>
              
              <p style="text-align: center;">
                <a href="${process.env.CLIENT_URL || 'http://localhost:5173'}/results" class="button">
                  View Full Results
                </a>
              </p>
            </div>
            <div class="footer">
              <p>Thank you for your participation!</p>
            </div>
          </div>
        </body>
      </html>
    `,
    text: `
Election Results Announced!

Hello ${data.userName},

The results for ${data.electionTitle} are now official!

${data.results.map(r => `
Position: ${r.position}
🏆 Winner: ${r.winner}
Votes: ${r.votes}
`).join('\n')}

Thank you for participating in this democratic process!

View full results at: ${process.env.CLIENT_URL || 'http://localhost:5173'}/results
    `,
  }),

  adminDigest: (data: {
    date: string;
    activeElections: number;
    totalVotesToday: number;
    newCandidates: number;
    participationRate: number;
    alerts: string[];
  }): EmailTemplate => ({
    subject: `📈 Daily Election Digest - ${data.date}`,
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #1e40af 0%, #1e3a8a 100%); color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
            .content { background: #fff; padding: 30px; border: 1px solid #e5e7eb; }
            .footer { background: #f9fafb; padding: 20px; text-align: center; font-size: 12px; color: #6b7280; border-radius: 0 0 8px 8px; }
            .stat { background: #eff6ff; padding: 15px; margin: 10px 0; border-radius: 6px; display: flex; justify-content: space-between; }
            .stat-value { font-size: 24px; font-weight: bold; color: #1e40af; }
            .alert { background: #fef3c7; padding: 10px; margin: 5px 0; border-radius: 4px; border-left: 3px solid #f59e0b; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>📈 Daily Digest</h1>
              <p>${data.date}</p>
            </div>
            <div class="content">
              <h2>Election System Summary</h2>
              
              <div class="stat">
                <span>Active Elections</span>
                <span class="stat-value">${data.activeElections}</span>
              </div>
              
              <div class="stat">
                <span>Votes Cast Today</span>
                <span class="stat-value">${data.totalVotesToday}</span>
              </div>
              
              <div class="stat">
                <span>New Candidates</span>
                <span class="stat-value">${data.newCandidates}</span>
              </div>
              
              <div class="stat">
                <span>Participation Rate</span>
                <span class="stat-value">${data.participationRate}%</span>
              </div>
              
              ${data.alerts.length > 0 ? `
                <h3>⚠️ Alerts & Notifications</h3>
                ${data.alerts.map(alert => `<div class="alert">${alert}</div>`).join('')}
              ` : '<p>✅ No alerts today. All systems running smoothly!</p>'}
            </div>
            <div class="footer">
              <p>Admin Dashboard • Election Management System</p>
            </div>
          </div>
        </body>
      </html>
    `,
    text: `
Daily Election Digest - ${data.date}

Election System Summary:
- Active Elections: ${data.activeElections}
- Votes Cast Today: ${data.totalVotesToday}
- New Candidates: ${data.newCandidates}
- Participation Rate: ${data.participationRate}%

${data.alerts.length > 0 ? `
Alerts:
${data.alerts.map(a => `- ${a}`).join('\n')}
` : '✅ No alerts today'}
    `,
  }),
};
