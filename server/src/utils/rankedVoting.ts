import type { PrismaClient } from '@prisma/client';

interface RankingInput {
  candidateId: string;
  rank: number;
}

interface RankedVoteResult {
  candidateId: string;
  candidateName: string;
  rounds: {
    round: number;
    votes: number;
    percentage: number;
    eliminated: boolean;
  }[];
  winner: boolean;
  finalVotes?: number;
  finalPercentage?: number;
}

/**
 * Instant Runoff Voting (IRV) / Alternative Vote calculation
 * Eliminates lowest-ranked candidates and redistributes votes until someone has majority
 */
export async function calculateRankedChoiceResults(
  prisma: PrismaClient,
  electionId: string,
  position: string
): Promise<RankedVoteResult[]> {
  // Get all ranked ballots for this position
  const ballots = await prisma.rankedVote.findMany({
    where: {
      electionId,
      position,
    },
    select: {
      id: true,
      rankings: true,
    },
  });

  // Get all candidates for this position
  const candidates = await prisma.candidate.findMany({
    where: {
      electionId,
      position,
    },
    select: {
      id: true,
      user: {
        select: {
          name: true,
        },
      },
    },
  });

  if (candidates.length === 0 || ballots.length === 0) {
    return [];
  }

  // Initialize results structure
  const results: Map<string, RankedVoteResult> = new Map();
  candidates.forEach((candidate) => {
    results.set(candidate.id, {
      candidateId: candidate.id,
      candidateName: candidate.user.name,
      rounds: [],
      winner: false,
    });
  });

  // Parse rankings from JSON
  interface Ballot {
    id: string;
    rankings: Array<{ candidateId: string; rank: number }>;
  }

  const parsedBallots: Ballot[] = ballots.map((b) => ({
    id: b.id,
    rankings: (b.rankings as any[]).sort((a, b) => a.rank - b.rank),
  }));

  // Active candidates (not eliminated)
  const activeCandidates = new Set(candidates.map((c) => c.id));
  let round = 1;
  let winner: string | null = null;

  while (!winner && activeCandidates.size > 1) {
    // Count first-choice votes among active candidates
    const voteCounts = new Map<string, number>();
    activeCandidates.forEach((candidateId) => voteCounts.set(candidateId, 0));

    parsedBallots.forEach((ballot) => {
      // Find highest-ranked active candidate on this ballot
      const topChoice = ballot.rankings.find((r) =>
        activeCandidates.has(r.candidateId)
      );
      if (topChoice) {
        voteCounts.set(
          topChoice.candidateId,
          (voteCounts.get(topChoice.candidateId) || 0) + 1
        );
      }
    });

    // Record this round's results
    const totalVotes = ballots.length;
    activeCandidates.forEach((candidateId) => {
      const votes = voteCounts.get(candidateId) || 0;
      const result = results.get(candidateId)!;
      result.rounds.push({
        round,
        votes,
        percentage: totalVotes > 0 ? (votes / totalVotes) * 100 : 0,
        eliminated: false,
      });
    });

    // Check for majority winner (>50%)
    for (const [candidateId, votes] of voteCounts.entries()) {
      if (votes > totalVotes / 2) {
        winner = candidateId;
        const result = results.get(candidateId)!;
        result.winner = true;
        result.finalVotes = votes;
        result.finalPercentage = (votes / totalVotes) * 100;
        break;
      }
    }

    if (!winner && activeCandidates.size > 1) {
      // Find candidate(s) with fewest votes to eliminate
      const minVotes = Math.min(...Array.from(voteCounts.values()));
      const toEliminate = Array.from(voteCounts.entries())
        .filter(([_, votes]) => votes === minVotes)
        .map(([id, _]) => id);

      // Eliminate the candidate(s)
      toEliminate.forEach((candidateId) => {
        activeCandidates.delete(candidateId);
        const result = results.get(candidateId)!;
        const lastRound = result.rounds[result.rounds.length - 1];
        if (lastRound) {
          lastRound.eliminated = true;
        }
      });

      round++;
    } else if (activeCandidates.size === 1) {
      // Last candidate standing wins
      winner = Array.from(activeCandidates)[0];
      const result = results.get(winner)!;
      result.winner = true;
      const lastRound = result.rounds[result.rounds.length - 1];
      if (lastRound) {
        result.finalVotes = lastRound.votes;
        result.finalPercentage = lastRound.percentage;
      }
    }
  }

  return Array.from(results.values()).sort((a, b) => {
    if (a.winner) return -1;
    if (b.winner) return 1;
    const aLastRound = a.rounds[a.rounds.length - 1];
    const bLastRound = b.rounds[b.rounds.length - 1];
    return (bLastRound?.votes || 0) - (aLastRound?.votes || 0);
  });
}

/**
 * Check if user is eligible to vote in election based on eligibility rules
 */
export function checkVoterEligibility(
  user: { department: string | null; yearOfResidency: number | null },
  eligibilityRules: any
): { eligible: boolean; reason?: string } {
  if (!eligibilityRules) {
    return { eligible: true };
  }

  const rules = eligibilityRules as {
    departments?: string[];
    years?: number[];
    customRules?: string[];
  };

  // Check department restriction
  if (rules.departments && rules.departments.length > 0) {
    if (!user.department || !rules.departments.includes(user.department)) {
      return {
        eligible: false,
        reason: `Only residents from ${rules.departments.join(', ')} can vote`,
      };
    }
  }

  // Check year restriction
  if (rules.years && rules.years.length > 0) {
    if (!user.yearOfResidency || !rules.years.includes(user.yearOfResidency)) {
      return {
        eligible: false,
        reason: `Only PGY-${rules.years.join(', PGY-')} residents can vote`,
      };
    }
  }

  return { eligible: true };
}

/**
 * Validate ranked ballot before submission
 */
export function validateRankedBallot(
  rankings: RankingInput[],
  maxRankings: number,
  candidateIds: string[]
): { valid: boolean; error?: string } {
  // Check if empty
  if (rankings.length === 0) {
    return { valid: false, error: 'Ballot cannot be empty' };
  }

  // Check if exceeds max rankings
  if (rankings.length > maxRankings) {
    return {
      valid: false,
      error: `You can only rank up to ${maxRankings} candidates`,
    };
  }

  // Check for duplicate ranks
  const ranks = rankings.map((r) => r.rank);
  const uniqueRanks = new Set(ranks);
  if (ranks.length !== uniqueRanks.size) {
    return { valid: false, error: 'Cannot assign same rank to multiple candidates' };
  }

  // Check for duplicate candidates
  const candidates = rankings.map((r) => r.candidateId);
  const uniqueCandidates = new Set(candidates);
  if (candidates.length !== uniqueCandidates.size) {
    return { valid: false, error: 'Cannot rank same candidate multiple times' };
  }

  // Check if all candidates are valid
  const invalidCandidates = candidates.filter((id) => !candidateIds.includes(id));
  if (invalidCandidates.length > 0) {
    return { valid: false, error: 'Invalid candidate ID in rankings' };
  }

  // Check if ranks are sequential starting from 1
  const sortedRanks = [...ranks].sort((a, b) => a - b);
  for (let i = 0; i < sortedRanks.length; i++) {
    if (sortedRanks[i] !== i + 1) {
      return {
        valid: false,
        error: 'Rankings must be sequential starting from 1',
      };
    }
  }

  return { valid: true };
}
