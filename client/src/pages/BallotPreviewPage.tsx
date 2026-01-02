import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { api } from '@/lib/api';
import { toast } from 'sonner';
import { ArrowLeft, CheckCircle2, AlertCircle, Users } from 'lucide-react';

interface Candidate {
  id: string;
  user: {
    name: string;
    department: string;
    yearOfResidency: number;
  };
  manifesto: string;
  photoUrl?: string;
}

interface BallotPreview {
  electionId: string;
  electionTitle: string;
  votingType: 'STANDARD' | 'RANKED_CHOICE' | 'APPROVAL';
  positions: string[];
  candidates: Record<string, Candidate[]>;
  selections: Record<string, any>;
  eligibility: {
    eligible: boolean;
    reason?: string;
  };
}

export default function BallotPreviewPage() {
  const { electionId } = useParams<{ electionId: string }>();
  const navigate = useNavigate();
  const [preview, setPreview] = useState<BallotPreview | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadBallotPreview();
  }, [electionId]);

  const loadBallotPreview = async () => {
    try {
      setLoading(true);

      // Get election details
      const electionRes = await api.get(`/elections/${electionId}`);
      const election = electionRes.data;

      // Check eligibility
      const eligibilityRes = await api.get(`/elections/${electionId}/check-eligibility`);
      const eligibility = eligibilityRes.data;

      // Get candidates for each position
      const candidatesRes = await api.get(`/candidates?electionId=${electionId}`);
      const allCandidates = candidatesRes.data;

      // Group candidates by position
      const candidatesByPosition: Record<string, Candidate[]> = {};
      election.positions.forEach((position: string) => {
        candidatesByPosition[position] = allCandidates.filter(
          (c: Candidate) => c.position === position
        );
      });

      // Get user's current votes (if any)
      const votesRes = await api.get('/votes/status');
      const votingStatus = votesRes.data.find(
        (s: any) => s.electionId === electionId
      );

      setPreview({
        electionId: election.id,
        electionTitle: election.title,
        votingType: election.votingType,
        positions: election.positions,
        candidates: candidatesByPosition,
        selections: {},
        eligibility,
      });
    } catch (error: any) {
      console.error('Failed to load ballot preview:', error);
      toast.error('Failed to load ballot preview');
    } finally {
      setLoading(false);
    }
  };

  const proceedToVoting = () => {
    navigate(`/vote/${electionId}`);
  };

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="text-center">Loading ballot preview...</div>
      </div>
    );
  }

  if (!preview) {
    return (
      <div className="container mx-auto p-6">
        <div className="text-center text-red-500">Failed to load ballot preview</div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 max-w-4xl">
      <Button variant="ghost" onClick={() => navigate('/vote')} className="mb-4">
        <ArrowLeft className="mr-2 h-4 w-4" />
        Back to Elections
      </Button>

      <div className="mb-6">
        <h1 className="text-3xl font-bold mb-2">{preview.electionTitle}</h1>
        <p className="text-muted-foreground">Ballot Preview</p>
      </div>

      {/* Eligibility Status */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            {preview.eligibility.eligible ? (
              <>
                <CheckCircle2 className="h-5 w-5 text-green-500" />
                You are eligible to vote
              </>
            ) : (
              <>
                <AlertCircle className="h-5 w-5 text-red-500" />
                Not eligible to vote
              </>
            )}
          </CardTitle>
        </CardHeader>
        {!preview.eligibility.eligible && (
          <CardContent>
            <p className="text-red-600">{preview.eligibility.reason}</p>
          </CardContent>
        )}
      </Card>

      {/* Voting Type Info */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Voting Method</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-3">
            <Badge variant={preview.votingType === 'RANKED_CHOICE' ? 'default' : 'secondary'}>
              {preview.votingType === 'STANDARD' && 'Standard Voting'}
              {preview.votingType === 'RANKED_CHOICE' && 'Ranked-Choice Voting'}
              {preview.votingType === 'APPROVAL' && 'Approval Voting'}
            </Badge>
            <p className="text-sm text-muted-foreground">
              {preview.votingType === 'STANDARD' && 'Vote for one candidate per position'}
              {preview.votingType === 'RANKED_CHOICE' && 'Rank candidates by preference (1st, 2nd, 3rd)'}
              {preview.votingType === 'APPROVAL' && 'Vote for as many candidates as you approve'}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Positions and Candidates */}
      <div className="space-y-6">
        <h2 className="text-2xl font-semibold">Positions on the Ballot</h2>

        {preview.positions.map((position) => (
          <Card key={position}>
            <CardHeader>
              <CardTitle>{position}</CardTitle>
              <CardDescription>
                {preview.candidates[position]?.length || 0} candidates running
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {preview.candidates[position]?.map((candidate) => (
                  <div
                    key={candidate.id}
                    className="flex items-start gap-4 p-4 border rounded-lg hover:bg-accent/50 transition-colors"
                  >
                    {candidate.photoUrl ? (
                      <img
                        src={candidate.photoUrl}
                        alt={candidate.user.name}
                        className="w-16 h-16 rounded-full object-cover"
                      />
                    ) : (
                      <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
                        <Users className="h-8 w-8 text-primary" />
                      </div>
                    )}
                    <div className="flex-1">
                      <h3 className="font-semibold text-lg">{candidate.user.name}</h3>
                      <p className="text-sm text-muted-foreground mb-2">
                        {candidate.user.department} • PGY-{candidate.user.yearOfResidency}
                      </p>
                      <p className="text-sm line-clamp-2">{candidate.manifesto}</p>
                    </div>
                  </div>
                ))}

                {(!preview.candidates[position] || preview.candidates[position].length === 0) && (
                  <p className="text-muted-foreground text-center py-8">
                    No candidates registered for this position yet
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Action Buttons */}
      <div className="mt-8 flex justify-between items-center">
        <p className="text-sm text-muted-foreground">
          {preview.positions.length} position{preview.positions.length !== 1 ? 's' : ''} • {' '}
          {Object.values(preview.candidates).reduce((sum, candidates) => sum + candidates.length, 0)} total candidates
        </p>

        <Button
          onClick={proceedToVoting}
          disabled={!preview.eligibility.eligible}
          size="lg"
        >
          Proceed to Vote
        </Button>
      </div>
    </div>
  );
}
