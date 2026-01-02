import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Dialog, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogContent } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Vote, ArrowLeft, AlertTriangle, CheckCircle2, Copy, UserX } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '@/lib/api';
import type { Candidate } from '@/types';

interface Election {
  id: string;
  title: string;
  description: string;
  status: string;
  positions: string[];
}

interface VotingStatus {
  electionId: string;
  electionTitle: string;
  positions: string[];
  votedPositions: string[];
  remainingPositions: string[];
}

export default function VotePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [elections, setElections] = useState<Election[]>([]);
  const [selectedElection, setSelectedElection] = useState<string>('');
  const [selectedPosition, setSelectedPosition] = useState<string>('');
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [selectedCandidate, setSelectedCandidate] = useState<string | null>(null);
  const [votingStatus, setVotingStatus] = useState<VotingStatus[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [showSuccessDialog, setShowSuccessDialog] = useState(false);
  const [verificationCode, setVerificationCode] = useState('');
  const [selectedCandidateData, setSelectedCandidateData] = useState<Candidate | null>(null);

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (selectedElection && selectedPosition) {
      fetchCandidates();
    }
  }, [selectedElection, selectedPosition]);

  const fetchData = async () => {
    try {
      const [electionsRes, statusRes] = await Promise.all([
        api.get('/elections'),
        api.get('/votes/status'),
      ]);
      
      const activeElections = electionsRes.data.filter((e: Election) => e.status === 'ACTIVE');
      setElections(activeElections);
      setVotingStatus(statusRes.data);
      
      // Auto-select first active election
      if (activeElections.length > 0) {
        setSelectedElection(activeElections[0].id);
        if (activeElections[0].positions.length > 0) {
          setSelectedPosition(activeElections[0].positions[0]);
        }
      }
    } catch {
      toast.error('Failed to load elections');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchCandidates = async () => {
    try {
      const response = await api.get(`/candidates?electionId=${selectedElection}&position=${selectedPosition}`);
      setCandidates(response.data);
      setSelectedCandidate(null);
    } catch {
      toast.error('Failed to load candidates');
    }
  };

  const getCurrentElectionStatus = () => {
    return votingStatus.find(s => s.electionId === selectedElection);
  };

  const hasVotedForPosition = () => {
    const status = getCurrentElectionStatus();
    return status?.votedPositions.includes(selectedPosition);
  };

  const handleVoteClick = () => {
    if (!selectedCandidate) {
      toast.error('Please select a candidate');
      return;
    }
    
    const candidate = candidates.find(c => c.id === selectedCandidate);
    setSelectedCandidateData(candidate || null);
    setShowConfirmDialog(true);
  };

  const handleConfirmVote = async () => {
    setShowConfirmDialog(false);
    await handleSubmitVote();
  };

  const handleSubmitVote = async () => {
    if (!selectedCandidate) {
      toast.error('Please select a candidate');
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await api.post('/votes', {
        candidateId: selectedCandidate,
      });
      
      // Get verification code from response
      if (response.data.verificationCode) {
        setVerificationCode(response.data.verificationCode);
        setShowSuccessDialog(true);
      }
      
      // Refresh voting status
      const statusRes = await api.get('/votes/status');
      setVotingStatus(statusRes.data);
      
      toast.success(`Vote submitted for ${selectedPosition}!`);
    } catch (err) {
      const error = err as { response?: { data?: { message?: string } } };
      toast.error(error.response?.data?.message || 'Failed to submit vote');
    } finally {
      setIsSubmitting(false);
    }
  };

  const copyVerificationCode = () => {
    navigator.clipboard.writeText(verificationCode);
    toast.success('Verification code copied!');
  };

  const handleCloseSuccessDialog = () => {
    setShowSuccessDialog(false);
    
    // Check if there are more positions to vote for
    const status = getCurrentElectionStatus();
    if (status && status.remainingPositions.length > 1) {
      // Move to next position
      const nextPosition = status.remainingPositions.find(p => p !== selectedPosition);
      if (nextPosition) {
        setSelectedPosition(nextPosition);
      }
    }
  };

  const currentElection = elections.find(e => e.id === selectedElection);
  const electionStatus = getCurrentElectionStatus();

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <header className="bg-white shadow-sm">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center gap-4">
          <Link to="/dashboard">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="w-5 h-5" />
            </Button>
          </Link>
          <div className="flex items-center gap-2">
            <Vote className="w-6 h-6 text-primary" />
            <h1 className="text-xl font-bold">Cast Your Vote</h1>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {isLoading ? (
          <div className="text-center py-12">
            <p className="text-gray-600">Loading elections...</p>
          </div>
        ) : elections.length === 0 ? (
          <Card>
            <CardContent className="text-center py-12">
              <AlertTriangle className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                No Active Elections
              </h3>
              <p className="text-gray-600 mb-4">
                There are no active elections at the moment. Check back later!
              </p>
              <Link to="/dashboard">
                <Button variant="outline">Return to Dashboard</Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <>
            {/* Election and Position Selection */}
            <Card className="mb-6">
              <CardHeader>
                <CardTitle>Select Election and Position</CardTitle>
                <CardDescription>
                  Choose the election and position you want to vote for
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Election Tabs */}
                <Tabs value={selectedElection} onValueChange={setSelectedElection}>
                  <TabsList className="grid w-full" style={{ gridTemplateColumns: `repeat(${elections.length}, 1fr)` }}>
                    {elections.map((election) => (
                      <TabsTrigger key={election.id} value={election.id}>
                        {election.title}
                      </TabsTrigger>
                    ))}
                  </TabsList>
                </Tabs>

                {/* Position Selection */}
                {currentElection && (
                  <div>
                    <label className="text-sm font-medium mb-2 block">Position:</label>
                    <div className="flex flex-wrap gap-2">
                      {currentElection.positions.map((position) => {
                        const voted = electionStatus?.votedPositions.includes(position);
                        return (
                          <Button
                            key={position}
                            variant={selectedPosition === position ? 'default' : 'outline'}
                            onClick={() => setSelectedPosition(position)}
                            className="relative"
                          >
                            {position}
                            {voted && (
                              <Badge className="ml-2 bg-green-500 hover:bg-green-600" variant="secondary">
                                <CheckCircle2 className="w-3 h-3" />
                              </Badge>
                            )}
                          </Button>
                        );
                      })}
                    </div>
                    {electionStatus && (
                      <p className="text-sm text-gray-600 mt-2">
                        Voted: {electionStatus.votedPositions.length} / {electionStatus.positions.length} positions
                      </p>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Voting Status Alert */}
            {hasVotedForPosition() && (
              <Alert className="mb-6 bg-green-50 border-green-200">
                <CheckCircle2 className="w-4 h-4 text-green-600" />
                <AlertDescription className="text-green-800">
                  You have already voted for {selectedPosition}. You cannot vote again for this position.
                </AlertDescription>
              </Alert>
            )}

            {/* Candidates List */}
            <Card className="mb-6">
              <CardHeader>
                <CardTitle>Candidates for {selectedPosition}</CardTitle>
                <CardDescription>
                  Choose one candidate for this position. Your vote is anonymous and secure.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {candidates.length === 0 ? (
                  <div className="text-center py-8">
                    <UserX className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">
                      No Candidates Available
                    </h3>
                    <p className="text-gray-600">
                      There are no candidates for {selectedPosition} yet.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {candidates.map((candidate) => (
                      <Card
                        key={candidate.id}
                        className={`cursor-pointer transition-all ${
                          selectedCandidate === candidate.id
                            ? 'ring-2 ring-primary bg-blue-50'
                            : 'hover:shadow-md'
                        } ${hasVotedForPosition() ? 'opacity-50 cursor-not-allowed' : ''}`}
                        onClick={() => !hasVotedForPosition() && setSelectedCandidate(candidate.id)}
                      >
                        <CardContent className="p-6">
                          <div className="flex items-start gap-4">
                            <div className="flex-shrink-0">
                              <div
                                className={`w-6 h-6 rounded-full border-2 ${
                                  selectedCandidate === candidate.id
                                    ? 'border-primary bg-primary'
                                    : 'border-gray-300'
                                } flex items-center justify-center`}
                              >
                                {selectedCandidate === candidate.id && (
                                  <div className="w-3 h-3 bg-white rounded-full"></div>
                                )}
                              </div>
                            </div>
                            <div className="flex-grow">
                              <h3 className="font-semibold text-lg mb-1">{candidate.user.name}</h3>
                              <p className="text-sm text-gray-600 mb-2">
                                {candidate.user.department} • Year {candidate.user.yearOfResidency}
                              </p>
                              {candidate.manifesto && (
                                <p className="mt-3 text-sm text-gray-700">
                                  {candidate.manifesto}
                                </p>
                              )}
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Submit Button */}
            {!hasVotedForPosition() && candidates.length > 0 && (
              <div className="flex justify-end">
                <Button
                  onClick={handleVoteClick}
                  disabled={!selectedCandidate || isSubmitting}
                  size="lg"
                >
                  {isSubmitting ? 'Submitting...' : `Vote for ${selectedPosition}`}
                </Button>
              </div>
            )}
          </>
        )}

        {/* Confirmation Dialog */}
        <Dialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
          <DialogContent>
            <DialogHeader>
              <div className="flex items-center gap-3 mb-2">
                <div className="w-12 h-12 bg-amber-100 rounded-full flex items-center justify-center">
                  <AlertTriangle className="w-6 h-6 text-amber-600" />
                </div>
                <div>
                  <DialogTitle>Confirm Your Vote</DialogTitle>
                </div>
              </div>
              <DialogDescription>
                Are you sure you want to vote for{' '}
                <span className="font-semibold text-foreground">
                  {selectedCandidateData?.user.name}
                </span>{' '}
                as <span className="font-semibold text-foreground">{selectedPosition}</span>?
                This action cannot be undone.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setShowConfirmDialog(false)}
              >
                Cancel
              </Button>
              <Button onClick={handleConfirmVote}>
                Confirm Vote
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Success Dialog with Verification Code */}
        <Dialog open={showSuccessDialog} onOpenChange={setShowSuccessDialog}>
          <DialogContent>
            <DialogHeader>
              <div className="flex flex-col items-center text-center mb-4">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4">
                  <CheckCircle2 className="w-8 h-8 text-green-600" />
                </div>
                <DialogTitle className="text-2xl">Vote Recorded!</DialogTitle>
                <DialogDescription className="mt-2">
                  Your vote for {selectedPosition} has been successfully submitted
                </DialogDescription>
              </div>
            </DialogHeader>
            <div className="space-y-4">
              <div className="bg-blue-50 border-2 border-blue-200 rounded-lg p-6">
                <p className="text-sm font-medium text-gray-700 text-center mb-3">
                  Your Vote Verification Code:
                </p>
                <div className="bg-white rounded-lg p-4 mb-4">
                  <p className="text-4xl font-bold text-center text-blue-600 tracking-wider font-mono">
                    {verificationCode}
                  </p>
                </div>
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={copyVerificationCode}
                >
                  <Copy className="w-4 h-4 mr-2" />
                  Copy Code
                </Button>
              </div>
              <Alert>
                <AlertDescription className="text-sm">
                  💾 <strong>Save this code!</strong> You can use it to verify your vote was counted. 
                  It has also been sent to your email.
                </AlertDescription>
              </Alert>
            </div>
            <DialogFooter>
              <Button onClick={handleCloseSuccessDialog} className="w-full">
                {electionStatus && electionStatus.remainingPositions.length > 1 ? 'Vote for Next Position' : 'Return to Dashboard'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </main>
    </div>
  );
}
