import crypto from 'crypto';
import { sendEmail } from '../config/email.js';
import { emailTemplates } from './emailTemplates.js';
import env from '../config/env.js';

// Generate a secure random token
export function generateToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

// Generate a 6-digit verification code
export function generateVerificationCode(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

// Send verification email
export async function sendVerificationEmail(email: string, token: string, name: string) {
  const verificationUrl = `${env.FRONTEND_URL}/verify-email?token=${token}`;
  const template = emailTemplates.emailVerification(verificationUrl, name);

  return sendEmail({
    to: email,
    subject: 'Verify Your Email - Residents Election',
    html: template.html,
    text: template.text,
  });
}

// Send password reset email
export async function sendPasswordResetEmail(email: string, token: string, name: string) {
  const resetUrl = `${env.FRONTEND_URL}/reset-password?token=${token}`;
  const template = emailTemplates.passwordReset(resetUrl, name);

  return sendEmail({
    to: email,
    subject: 'Reset Your Password - Residents Election',
    html: template.html,
    text: template.text,
  });
}

// Send vote confirmation email
export async function sendVoteConfirmationEmail(
  email: string,
  name: string,
  candidateName: string,
  position: string,
  verificationCode: string
) {
  const template = emailTemplates.voteConfirmation({
    voterName: name,
    candidateName,
    position,
    verificationCode,
  });

  return sendEmail({
    to: email,
    subject: 'Vote Confirmation - Residents Election',
    html: template.html,
    text: template.text,
  });
}

// Send election started notification
export async function sendElectionStartedEmail(
  email: string,
  userName: string,
  electionTitle: string,
  electionDescription: string,
  startDate: string,
  endDate: string,
  positions: string[]
) {
  const template = emailTemplates.electionStarted({
    userName,
    electionTitle,
    electionDescription,
    startDate,
    endDate,
    positions,
  });
  
  return sendEmail({
    to: email,
    subject: template.subject,
    html: template.html,
    text: template.text,
  });
}

// Send election ending reminder
export async function sendElectionEndingEmail(
  email: string,
  userName: string,
  electionTitle: string,
  endDate: string,
  hoursRemaining: number,
  positions: string[],
  votedPositions: string[]
) {
  const template = emailTemplates.electionEnding({
    userName,
    electionTitle,
    endDate,
    hoursRemaining,
    positions,
    votedPositions,
  });
  
  return sendEmail({
    to: email,
    subject: template.subject,
    html: template.html,
    text: template.text,
  });
}

// Send candidate registration confirmation
export async function sendCandidateRegistrationEmail(
  email: string,
  userName: string,
  electionTitle: string,
  position: string,
  manifesto: string
) {
  const template = emailTemplates.candidateRegistered({
    userName,
    electionTitle,
    position,
    manifesto,
  });
  
  return sendEmail({
    to: email,
    subject: template.subject,
    html: template.html,
    text: template.text,
  });
}

// Send results announcement
export async function sendResultsAnnouncementEmail(
  email: string,
  userName: string,
  electionTitle: string,
  results: Array<{ position: string; winner: string; votes: number }>
) {
  const template = emailTemplates.resultsAnnouncement({
    userName,
    electionTitle,
    results,
  });
  
  return sendEmail({
    to: email,
    subject: template.subject,
    html: template.html,
    text: template.text,
  });
}

// Send admin daily digest
export async function sendAdminDigestEmail(
  email: string,
  date: string,
  activeElections: number,
  totalVotesToday: number,
  newCandidates: number,
  participationRate: number,
  alerts: string[]
) {
  const template = emailTemplates.adminDigest({
    date,
    activeElections,
    totalVotesToday,
    newCandidates,
    participationRate,
    alerts,
  });
  
  return sendEmail({
    to: email,
    subject: template.subject,
    html: template.html,
    text: template.text,
  });
}
