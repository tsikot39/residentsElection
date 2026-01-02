import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

export const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  name: z.string().min(2),
  department: z.string().min(2),
  yearOfResidency: z.number().int().min(1).max(7),
});

export const voteSchema = z.object({
  candidateId: z.string(),
  electionId: z.string().optional(),
});

export const candidateSchema = z.object({
  electionId: z.string(),
  position: z.string().min(2),
  manifesto: z.string().min(10),
  photoUrl: z.string().url().optional().or(z.literal('')),
  videoUrl: z.string().url().optional().or(z.literal('')),
  socialLinks: z.object({
    twitter: z.string().url().optional(),
    linkedin: z.string().url().optional(),
    website: z.string().url().optional(),
  }).optional(),
  campaignPdfUrl: z.string().url().optional().or(z.literal('')),
});
