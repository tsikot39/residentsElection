export interface User {
  id: string;
  email: string;
  name: string;
  role: 'VOTER' | 'CANDIDATE' | 'ADMIN';
  department?: string;
  yearOfResidency?: number;
  hasVoted?: boolean;
}

export interface Candidate {
  id: string;
  userId: string;
  position: string;
  manifesto: string;
  photoUrl?: string;
  user: User;
  voteCount?: number;
}

export interface Election {
  id: string;
  title: string;
  description: string;
  startDate: string;
  endDate: string;
  status: 'upcoming' | 'active' | 'completed';
  positions: string[];
}

export interface Vote {
  id: string;
  electionId: string;
  voterId: string;
  candidateId: string;
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterData {
  email: string;
  password: string;
  name: string;
  department: string;
  yearOfResidency: number;
}
