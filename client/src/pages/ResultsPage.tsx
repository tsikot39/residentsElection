import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import { BarChart3, ArrowLeft, Trophy, Radio, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api } from '@/lib/api';
import { useWebSocket } from '@/hooks/useWebSocket';
import type { Candidate } from '@/types';

const WS_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:3000/ws';

interface ElectionResult {
  electionId: string;
  electionTitle: string;
  positions: {
    [position: string]: Candidate[];
  };
}

export default function ResultsPage() {
  const [results, setResults] = useState<ElectionResult[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedPosition, setSelectedPosition] = useState<string>('');

  const handleVoteUpdate = useCallback((update: { candidateId: number; voteCount: number }) => {
    setResults(prevResults => 
      prevResults.map(election => {
        const updatedPositions: { [key: string]: Candidate[] } = {};
        
        for (const [position, candidates] of Object.entries(election.positions)) {
          updatedPositions[position] = candidates.map(candidate => 
            parseInt(candidate.id) === update.candidateId
              ? { ...candidate, voteCount: update.voteCount }
              : candidate
          );
        }
        
        return { ...election, positions: updatedPositions };
      })
    );
  }, []);

  const { isConnected } = useWebSocket(WS_URL, handleVoteUpdate);

  useEffect(() => {
    fetchResults();
  }, []);

  const currentElection = results[0]; // Get first active election

  useEffect(() => {
    // Auto-select first position when results load
    if (currentElection && Object.keys(currentElection.positions).length > 0 && !selectedPosition) {
      const positions = Object.keys(currentElection.positions);
      if (positions.length > 0) {
        setSelectedPosition(positions[0]);
      }
    }
  }, [currentElection, selectedPosition]);

  const fetchResults = async () => {
    try {
      const response = await api.get('/votes/results');
      setResults(response.data);
    } catch {
      console.error('Failed to load results');
      toast.error('Failed to load results');
    } finally {
      setIsLoading(false);
    }
  };

  const getTotalVotesForPosition = (position: string) => {
    if (!currentElection) return 0;
    const candidates = currentElection.positions[position] || [];
    return candidates.reduce((sum, c) => sum + (c.voteCount || 0), 0);
  };

  const positions = currentElection ? Object.keys(currentElection.positions) : [];
  const currentCandidates = currentElection ? (currentElection.positions[selectedPosition] || []) : [];
  const totalVotes = getTotalVotesForPosition(selectedPosition);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <header className="bg-white shadow-sm">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center gap-4">
          <Link to="/dashboard">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="w-5 h-5" />
            </Button>
          </Link>
          <div className="flex items-center gap-2 flex-1">
            <BarChart3 className="w-6 h-6 text-primary" />
            <h1 className="text-xl font-bold">Election Results</h1>
            {isConnected && (
              <Badge variant="outline" className="ml-auto flex items-center gap-1">
                <Radio className="w-3 h-3 animate-pulse text-green-500" />
                Live
              </Badge>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {isLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-64 w-full" />
          </div>
        ) : !currentElection ? (
          <Card>
            <CardContent className="text-center py-12">
              <Users className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                No Active Election
              </h3>
              <p className="text-gray-600">
                There are no active elections at the moment.
              </p>
            </CardContent>
          </Card>
        ) : (
          <>
            {/* Election Header */}
            <Card className="mb-6">
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>{currentElection.electionTitle}</span>
                  {isConnected && (
                    <Badge variant="secondary" className="flex items-center gap-1">
                      <Radio className="w-3 h-3 animate-pulse text-green-500" />
                      Real-time updates
                    </Badge>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-6">
                  <div>
                    <p className="text-sm text-gray-600">Total Positions</p>
                    <p className="text-2xl font-bold">{positions.length}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Total Candidates</p>
                    <p className="text-2xl font-bold">
                      {Object.values(currentElection.positions).reduce((sum, candidates) => sum + candidates.length, 0)}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Position Tabs */}
            {positions.length > 0 && (
              <Tabs value={selectedPosition} onValueChange={setSelectedPosition} className="space-y-6">
                <TabsList className="grid w-full" style={{ gridTemplateColumns: `repeat(${positions.length}, 1fr)` }}>
                  {positions.map((position) => (
                    <TabsTrigger key={position} value={position}>
                      {position}
                    </TabsTrigger>
                  ))}
                </TabsList>

                {positions.map((position) => (
                  <TabsContent key={position} value={position} className="space-y-4">
                    {/* Stats Card */}
                    <Card>
                      <CardContent className="pt-6">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-sm text-gray-600">Total votes for {position}</p>
                            <p className="text-3xl font-bold text-primary">{getTotalVotesForPosition(position)}</p>
                          </div>
                          <div>
                            <p className="text-sm text-gray-600">Candidates</p>
                            <p className="text-3xl font-bold">{currentElection.positions[position]?.length || 0}</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    {/* Candidates List */}
                    {currentCandidates.length === 0 ? (
                      <Card>
                        <CardContent className="text-center py-8">
                          <p className="text-gray-600">No votes have been cast for {position} yet.</p>
                        </CardContent>
                      </Card>
                    ) : (
                      <div className="space-y-4">
                        {currentCandidates.map((candidate, index) => {
                          const percentage = totalVotes > 0 
                            ? ((candidate.voteCount || 0) / totalVotes * 100).toFixed(1)
                            : '0.0';
                          
                          return (
                            <Card key={candidate.id} className={index === 0 ? 'ring-2 ring-yellow-400' : ''}>
                              <CardContent className="p-6">
                                <div className="flex items-center justify-between mb-3">
                                  <div className="flex items-center gap-3">
                                    {index === 0 && (
                                      <Trophy className="w-6 h-6 text-yellow-500" />
                                    )}
                                    <div>
                                      <h3 className="font-semibold text-lg">{candidate.user.name}</h3>
                                      <p className="text-sm text-gray-600">
                                        {candidate.user.department} • Year {candidate.user.yearOfResidency}
                                      </p>
                                    </div>
                                  </div>
                                  <div className="text-right">
                                    <p className="text-2xl font-bold text-primary">{candidate.voteCount || 0}</p>
                                    <p className="text-sm text-gray-600">votes</p>
                                  </div>
                                </div>
                                <div className="relative">
                                  <div className="w-full bg-gray-200 rounded-full h-3">
                                    <div
                                      className="bg-primary h-3 rounded-full transition-all"
                                      style={{ width: `${percentage}%` }}
                                    ></div>
                                  </div>
                                  <p className="text-sm text-gray-600 mt-1">{percentage}%</p>
                                </div>
                              </CardContent>
                            </Card>
                          );
                        })}
                      </div>
                    )}
                  </TabsContent>
                ))}
              </Tabs>
            )}
          </>
        )}
      </main>
    </div>
  );
}
