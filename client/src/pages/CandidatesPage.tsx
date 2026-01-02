import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import { Users, ArrowLeft, Search, UserX } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api } from '@/lib/api';
import type { Candidate } from '@/types';

export default function CandidatesPage() {
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    fetchCandidates();
  }, []);

  const fetchCandidates = async () => {
    try {
      const response = await api.get('/candidates');
      console.log('Candidates response:', response.data);
      setCandidates(response.data);
    } catch (error) {
      console.error('Failed to load candidates:', error);
      toast.error('Failed to load candidates');
    } finally {
      setIsLoading(false);
    }
  };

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
            <Users className="w-6 h-6 text-primary" />
            <h1 className="text-xl font-bold">Election Candidates</h1>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Search Bar */}
        <div className="mb-6">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <Input
              type="text"
              placeholder="Search candidates by name, position, or department..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <Card key={i}>
                <CardHeader>
                  <Skeleton className="h-6 w-40 mb-2" />
                  <Skeleton className="h-4 w-32" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-6 w-24 mb-4" />
                  <Skeleton className="h-4 w-full mb-2" />
                  <Skeleton className="h-4 w-full mb-2" />
                  <Skeleton className="h-4 w-3/4" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <>
            {(() => {
              const filteredCandidates = candidates.filter(candidate =>
                candidate.user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                candidate.position.toLowerCase().includes(searchQuery.toLowerCase()) ||
                candidate.user.department?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                candidate.manifesto.toLowerCase().includes(searchQuery.toLowerCase())
              );

              if (filteredCandidates.length === 0) {
                return (
                  <Card className="text-center py-12">
                    <CardContent>
                      <UserX className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                      <h3 className="text-lg font-semibold text-gray-900 mb-2">
                        {searchQuery ? 'No candidates found' : 'No candidates yet'}
                      </h3>
                      <p className="text-gray-600 mb-4">
                        {searchQuery
                          ? 'Try adjusting your search terms'
                          : 'No candidates have registered for this election yet.'}
                      </p>
                      {searchQuery && (
                        <Button variant="outline" onClick={() => setSearchQuery('')}>
                          Clear Search
                        </Button>
                      )}
                    </CardContent>
                  </Card>
                );
              }

              return (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {filteredCandidates.map((candidate) => (
                    <Link key={candidate.id} to={`/candidate/${candidate.id}`}>
                      <Card className="hover:shadow-lg transition-shadow cursor-pointer h-full">
                        <CardHeader>
                          <CardTitle className="flex items-center justify-between">
                            <span>{candidate.user.name}</span>
                          </CardTitle>
                          <p className="text-sm text-gray-600">
                            {candidate.user.department} • Year {candidate.user.yearOfResidency}
                          </p>
                        </CardHeader>
                        <CardContent>
                          <div className="mb-3">
                            <span className="inline-block px-3 py-1 bg-primary/10 text-primary text-sm font-medium rounded-full">
                              {candidate.position}
                            </span>
                          </div>
                          <h4 className="font-semibold mb-2">Manifesto</h4>
                          <p className="text-sm text-gray-700 line-clamp-3">{candidate.manifesto}</p>
                          <p className="text-sm text-primary mt-2 font-medium">
                            View full profile →
                          </p>
                        </CardContent>
                      </Card>
                    </Link>
                  ))}
                </div>
              );
            })()}
          </>
        )}
      </main>
    </div>
  );
}
