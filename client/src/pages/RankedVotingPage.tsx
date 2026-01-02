import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { api } from '@/lib/api';
import { toast } from 'sonner';
import { ArrowLeft, ArrowUp, ArrowDown, Trophy, Users } from 'lucide-react';
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { arrayMove, SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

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

interface RankedCandidate extends Candidate {
  rank?: number;
}

interface Election {
  id: string;
  title: string;
  description: string;
  votingType: string;
  maxRankings: number;
  positions: string[];
}

function SortableCandidate({ candidate, rank }: { candidate: RankedCandidate; rank: number }) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: candidate.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className="flex items-center gap-4 p-4 border rounded-lg bg-card hover:bg-accent/50 cursor-move"
    >
      <div className="flex items-center justify-center w-10 h-10 rounded-full bg-primary text-primary-foreground font-bold">
        {rank}
      </div>
      {candidate.photoUrl ? (
        <img
          src={candidate.photoUrl}
          alt={candidate.user.name}
          className="w-12 h-12 rounded-full object-cover"
        />
      ) : (
        <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
          <Users className="h-6 w-6 text-primary" />
        </div>
      )}
      <div className="flex-1">
        <h3 className="font-semibold">{candidate.user.name}</h3>
        <p className="text-sm text-muted-foreground">
          {candidate.user.department} • PGY-{candidate.user.yearOfResidency}
        </p>
      </div>
      <Badge variant="outline">Drag to reorder</Badge>
    </div>
  );
}

export default function RankedVotingPage() {
  const { electionId } = useParams<{ electionId: string }>();
  const navigate = useNavigate();
  const [election, setElection] = useState<Election | null>(null);
  const [currentPosition, setCurrentPosition] = useState(0);
  const [candidates, setCandidates] = useState<Record<string, Candidate[]>>({});
  const [rankings, setRankings] = useState<Record<string, RankedCandidate[]>>({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  useEffect(() => {
    loadElectionData();
  }, [electionId]);

  const loadElectionData = async () => {
    try {
      setLoading(true);

      const electionRes = await api.get(`/elections/${electionId}`);
      const electionData = electionRes.data;

      if (electionData.votingType !== 'RANKED_CHOICE') {
        toast.error('This election does not use ranked-choice voting');
        navigate(`/vote/${electionId}`);
        return;
      }

      setElection(electionData);

      const candidatesRes = await api.get(`/candidates?electionId=${electionId}`);
      const allCandidates = candidatesRes.data;

      const candidatesByPosition: Record<string, Candidate[]> = {};
      electionData.positions.forEach((position: string) => {
        candidatesByPosition[position] = allCandidates.filter(
          (c: Candidate) => c.position === position
        );
      });

      setCandidates(candidatesByPosition);

      // Initialize empty rankings
      const initialRankings: Record<string, RankedCandidate[]> = {};
      electionData.positions.forEach((position: string) => {
        initialRankings[position] = [];
      });
      setRankings(initialRankings);
    } catch (error: any) {
      console.error('Failed to load election:', error);
      toast.error('Failed to load election data');
    } finally {
      setLoading(false);
    }
  };

  const handleDragEnd = (event: any) => {
    const { active, over } = event;

    if (!over || active.id === over.id) return;

    const position = election!.positions[currentPosition];
    const currentRankings = rankings[position] || [];

    const oldIndex = currentRankings.findIndex((c) => c.id === active.id);
    const newIndex = currentRankings.findIndex((c) => c.id === over.id);

    const newRankings = arrayMove(currentRankings, oldIndex, newIndex);

    setRankings({
      ...rankings,
      [position]: newRankings,
    });
  };

  const addToRankings = (candidate: Candidate) => {
    const position = election!.positions[currentPosition];
    const currentRankings = rankings[position] || [];

    if (currentRankings.length >= election!.maxRankings) {
      toast.error(`You can only rank up to ${election!.maxRankings} candidates`);
      return;
    }

    if (currentRankings.find((c) => c.id === candidate.id)) {
      toast.error('Candidate already ranked');
      return;
    }

    setRankings({
      ...rankings,
      [position]: [...currentRankings, candidate],
    });
  };

  const removeFromRankings = (candidateId: string) => {
    const position = election!.positions[currentPosition];
    const currentRankings = rankings[position] || [];

    setRankings({
      ...rankings,
      [position]: currentRankings.filter((c) => c.id !== candidateId),
    });
  };

  const submitRankings = async () => {
    const position = election!.positions[currentPosition];
    const currentRankings = rankings[position] || [];

    if (currentRankings.length === 0) {
      toast.error('Please rank at least one candidate');
      return;
    }

    setSubmitting(true);

    try {
      const rankingsData = currentRankings.map((c, index) => ({
        candidateId: c.id,
        rank: index + 1,
      }));

      await api.post('/votes/ranked', {
        electionId: election!.id,
        position,
        rankings: rankingsData,
      });

      toast.success(`Vote submitted for ${position}!`);

      // Move to next position or finish
      if (currentPosition < election!.positions.length - 1) {
        setCurrentPosition(currentPosition + 1);
      } else {
        toast.success('All votes submitted successfully!');
        navigate('/vote');
      }
    } catch (error: any) {
      console.error('Failed to submit rankings:', error);
      toast.error(error.response?.data?.message || 'Failed to submit vote');
    } finally {
      setSubmitting(false);
    }
  };

  const skipPosition = () => {
    if (currentPosition < election!.positions.length - 1) {
      setCurrentPosition(currentPosition + 1);
    } else {
      navigate('/vote');
    }
  };

  if (loading || !election) {
    return (
      <div className="container mx-auto p-6">
        <div className="text-center">Loading...</div>
      </div>
    );
  }

  const position = election.positions[currentPosition];
  const positionCandidates = candidates[position] || [];
  const currentRankings = rankings[position] || [];
  const unrankedCandidates = positionCandidates.filter(
    (c) => !currentRankings.find((r) => r.id === c.id)
  );

  return (
    <div className="container mx-auto p-6 max-w-4xl">
      <Button variant="ghost" onClick={() => navigate('/vote')} className="mb-4">
        <ArrowLeft className="mr-2 h-4 w-4" />
        Back to Elections
      </Button>

      <div className="mb-6">
        <h1 className="text-3xl font-bold mb-2">{election.title}</h1>
        <Badge variant="default" className="mb-4">
          <Trophy className="mr-1 h-3 w-3" />
          Ranked-Choice Voting
        </Badge>
        <p className="text-muted-foreground">
          Position {currentPosition + 1} of {election.positions.length}
        </p>
      </div>

      <Card className="mb-6">
        <CardHeader>
          <CardTitle>{position}</CardTitle>
          <CardDescription>
            Rank up to {election.maxRankings} candidates in order of preference
          </CardDescription>
        </CardHeader>
        <CardContent>
          {currentRankings.length > 0 ? (
            <div className="space-y-4">
              <h3 className="font-semibold">Your Rankings:</h3>
              <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragEnd={handleDragEnd}
              >
                <SortableContext
                  items={currentRankings.map((c) => c.id)}
                  strategy={verticalListSortingStrategy}
                >
                  {currentRankings.map((candidate, index) => (
                    <div key={candidate.id} className="relative">
                      <SortableCandidate candidate={candidate} rank={index + 1} />
                      <Button
                        variant="ghost"
                        size="sm"
                        className="absolute top-2 right-2"
                        onClick={() => removeFromRankings(candidate.id)}
                      >
                        Remove
                      </Button>
                    </div>
                  ))}
                </SortableContext>
              </DndContext>
            </div>
          ) : (
            <p className="text-center text-muted-foreground py-8">
              No candidates ranked yet. Click on candidates below to add them.
            </p>
          )}
        </CardContent>
      </Card>

      {unrankedCandidates.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Available Candidates</CardTitle>
            <CardDescription>Click to add to your rankings</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {unrankedCandidates.map((candidate) => (
              <div
                key={candidate.id}
                className="flex items-center gap-4 p-4 border rounded-lg hover:bg-accent/50 cursor-pointer transition-colors"
                onClick={() => addToRankings(candidate)}
              >
                {candidate.photoUrl ? (
                  <img
                    src={candidate.photoUrl}
                    alt={candidate.user.name}
                    className="w-12 h-12 rounded-full object-cover"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                    <Users className="h-6 w-6 text-primary" />
                  </div>
                )}
                <div className="flex-1">
                  <h3 className="font-semibold">{candidate.user.name}</h3>
                  <p className="text-sm text-muted-foreground">
                    {candidate.user.department} • PGY-{candidate.user.yearOfResidency}
                  </p>
                  <p className="text-sm mt-1 line-clamp-2">{candidate.manifesto}</p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <div className="mt-8 flex justify-between">
        <Button variant="outline" onClick={skipPosition}>
          Skip this position
        </Button>
        <Button
          onClick={submitRankings}
          disabled={submitting || currentRankings.length === 0}
        >
          {submitting ? 'Submitting...' : 'Submit Rankings'}
        </Button>
      </div>
    </div>
  );
}
