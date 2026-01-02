import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { 
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer 
} from 'recharts';
import { 
  ArrowLeft, BarChart3, Users, TrendingUp, Download, 
  Calendar, Target, Award, Activity 
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { api } from '@/lib/api';

interface Election {
  id: string;
  title: string;
  status: string;
}

interface Overview {
  election: Election;
  totalUsers: number;
  totalVoters: number;
  totalVotes: number;
  totalCandidates: number;
  totalPositions: number;
  participationRate: number;
  averageVotesPerPosition: string;
}

interface DepartmentStat {
  department: string;
  totalUsers: number;
  voted: number;
  notVoted: number;
  participationRate: number;
}

interface YearStat {
  year: number;
  totalUsers: number;
  voted: number;
  notVoted: number;
  participationRate: number;
}

interface TimelineData {
  time: string;
  votes: number;
  cumulative: number;
}

interface PositionStat {
  position: string;
  candidates: number;
  totalVotes: number;
  uniqueVoters: number;
  averageVotesPerCandidate: string;
}

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

export default function AnalyticsPage() {
  const [elections, setElections] = useState<Election[]>([]);
  const [selectedElectionId, setSelectedElectionId] = useState<string>('');
  const [overview, setOverview] = useState<Overview | null>(null);
  const [departmentStats, setDepartmentStats] = useState<DepartmentStat[]>([]);
  const [yearStats, setYearStats] = useState<YearStat[]>([]);
  const [timeline, setTimeline] = useState<TimelineData[]>([]);
  const [positionStats, setPositionStats] = useState<PositionStat[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchElections();
  }, []);

  useEffect(() => {
    if (selectedElectionId) {
      fetchAnalytics();
    }
  }, [selectedElectionId]);

  const fetchElections = async () => {
    try {
      const response = await api.get('/elections');
      setElections(response.data);
      
      // Auto-select active election
      const active = response.data.find((e: Election) => e.status === 'ACTIVE');
      if (active) {
        setSelectedElectionId(active.id);
      } else if (response.data.length > 0) {
        setSelectedElectionId(response.data[0].id);
      }
    } catch {
      toast.error('Failed to load elections');
    }
  };

  const fetchAnalytics = async () => {
    setIsLoading(true);
    try {
      const [overviewRes, deptRes, yearRes, timelineRes, posRes] = await Promise.all([
        api.get(`/analytics/overview?electionId=${selectedElectionId}`),
        api.get(`/analytics/participation/department?electionId=${selectedElectionId}`),
        api.get(`/analytics/participation/year?electionId=${selectedElectionId}`),
        api.get(`/analytics/timeline?electionId=${selectedElectionId}&interval=day`),
        api.get(`/analytics/positions?electionId=${selectedElectionId}`),
      ]);

      setOverview(overviewRes.data);
      setDepartmentStats(deptRes.data);
      setYearStats(yearRes.data);
      setTimeline(timelineRes.data);
      setPositionStats(posRes.data);
    } catch {
      toast.error('Failed to load analytics');
    } finally {
      setIsLoading(false);
    }
  };

  const handleExport = async (format: 'json' | 'csv') => {
    try {
      const response = await api.get(
        `/analytics/export?electionId=${selectedElectionId}&format=${format}`,
        { responseType: format === 'csv' ? 'text' : 'json' }
      );

      const blob = new Blob(
        [format === 'csv' ? response.data : JSON.stringify(response.data, null, 2)],
        { type: format === 'csv' ? 'text/csv' : 'application/json' }
      );
      
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `election-report-${selectedElectionId}.${format}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);

      toast.success(`Report exported as ${format.toUpperCase()}`);
    } catch {
      toast.error('Failed to export report');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link to="/admin">
                <Button variant="ghost" size="icon">
                  <ArrowLeft className="w-5 h-5" />
                </Button>
              </Link>
              <div className="flex items-center gap-2">
                <BarChart3 className="w-6 h-6 text-primary" />
                <h1 className="text-xl font-bold">Election Analytics</h1>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Select value={selectedElectionId} onValueChange={setSelectedElectionId}>
                <SelectTrigger className="w-64">
                  <SelectValue placeholder="Select election" />
                </SelectTrigger>
                <SelectContent>
                  {elections.map((election) => (
                    <SelectItem key={election.id} value={election.id}>
                      {election.title}
                      <Badge className="ml-2" variant={election.status === 'ACTIVE' ? 'default' : 'secondary'}>
                        {election.status}
                      </Badge>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Button onClick={() => handleExport('csv')} variant="outline" size="sm">
                <Download className="w-4 h-4 mr-2" />
                CSV
              </Button>
              <Button onClick={() => handleExport('json')} variant="outline" size="sm">
                <Download className="w-4 h-4 mr-2" />
                JSON
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {isLoading ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <Skeleton key={i} className="h-32" />
              ))}
            </div>
            <Skeleton className="h-96" />
          </div>
        ) : overview ? (
          <>
            {/* Overview Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-gray-600">
                    Participation Rate
                  </CardTitle>
                  <TrendingUp className="w-4 h-4 text-green-600" />
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-green-600">
                    {overview.participationRate.toFixed(1)}%
                  </div>
                  <p className="text-xs text-gray-600 mt-1">
                    {overview.totalVoters} of {overview.totalUsers} eligible voters
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-gray-600">
                    Total Votes Cast
                  </CardTitle>
                  <Activity className="w-4 h-4 text-blue-600" />
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-blue-600">
                    {overview.totalVotes}
                  </div>
                  <p className="text-xs text-gray-600 mt-1">
                    Across {overview.totalPositions} positions
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-gray-600">
                    Candidates
                  </CardTitle>
                  <Users className="w-4 h-4 text-purple-600" />
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-purple-600">
                    {overview.totalCandidates}
                  </div>
                  <p className="text-xs text-gray-600 mt-1">
                    Running for office
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-gray-600">
                    Avg Votes/Position
                  </CardTitle>
                  <Target className="w-4 h-4 text-orange-600" />
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-orange-600">
                    {parseFloat(overview.averageVotesPerPosition).toFixed(1)}
                  </div>
                  <p className="text-xs text-gray-600 mt-1">
                    Per position
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Analytics Tabs */}
            <Tabs defaultValue="participation" className="space-y-6">
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="participation">Participation</TabsTrigger>
                <TabsTrigger value="timeline">Timeline</TabsTrigger>
                <TabsTrigger value="positions">Positions</TabsTrigger>
                <TabsTrigger value="demographics">Demographics</TabsTrigger>
              </TabsList>

              {/* Participation Tab */}
              <TabsContent value="participation" className="space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Department Participation */}
                  <Card>
                    <CardHeader>
                      <CardTitle>Participation by Department</CardTitle>
                      <CardDescription>Voting turnout across departments</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <ResponsiveContainer width="100%" height={300}>
                        <BarChart data={departmentStats}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="department" angle={-45} textAnchor="end" height={100} fontSize={12} interval={0} />
                          <YAxis />
                          <Tooltip />
                          <Legend />
                          <Bar dataKey="voted" fill="#10b981" name="Voted" />
                          <Bar dataKey="notVoted" fill="#ef4444" name="Not Voted" />
                        </BarChart>
                      </ResponsiveContainer>
                    </CardContent>
                  </Card>

                  {/* Department Participation Rate */}
                  <Card>
                    <CardHeader>
                      <CardTitle>Participation Rate by Department</CardTitle>
                      <CardDescription>Percentage of eligible voters who voted</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <ResponsiveContainer width="100%" height={300}>
                        <BarChart data={departmentStats}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="department" angle={-45} textAnchor="end" height={100} fontSize={12} interval={0} />
                          <YAxis domain={[0, 100]} />
                          <Tooltip />
                          <Bar dataKey="participationRate" fill="#3b82f6" name="Participation %" />
                        </BarChart>
                      </ResponsiveContainer>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>

              {/* Timeline Tab */}
              <TabsContent value="timeline" className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Voting Timeline</CardTitle>
                    <CardDescription>Votes cast over time (cumulative)</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={400}>
                      <LineChart data={timeline}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="time" angle={-45} textAnchor="end" height={100} />
                        <YAxis />
                        <Tooltip />
                        <Legend />
                        <Line 
                          type="monotone" 
                          dataKey="cumulative" 
                          stroke="#3b82f6" 
                          strokeWidth={2}
                          name="Cumulative Votes"
                        />
                        <Line 
                          type="monotone" 
                          dataKey="votes" 
                          stroke="#10b981" 
                          strokeWidth={2}
                          name="Votes per Period"
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Positions Tab */}
              <TabsContent value="positions" className="space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Position Stats */}
                  <Card>
                    <CardHeader>
                      <CardTitle>Votes by Position</CardTitle>
                      <CardDescription>Vote distribution across positions</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <ResponsiveContainer width="100%" height={300}>
                        <PieChart>
                          <Pie
                            data={positionStats}
                            dataKey="totalVotes"
                            nameKey="position"
                            cx="50%"
                            cy="50%"
                            outerRadius={100}
                            label
                          >
                            {positionStats.map((_, index) => (
                              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                            ))}
                          </Pie>
                          <Tooltip />
                          <Legend />
                        </PieChart>
                      </ResponsiveContainer>
                    </CardContent>
                  </Card>

                  {/* Position Details */}
                  <Card>
                    <CardHeader>
                      <CardTitle>Position Details</CardTitle>
                      <CardDescription>Detailed statistics per position</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        {positionStats.map((pos, index) => (
                          <div key={pos.position} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                            <div className="flex items-center gap-3">
                              <div 
                                className="w-4 h-4 rounded-full" 
                                style={{ backgroundColor: COLORS[index % COLORS.length] }}
                              />
                              <div>
                                <p className="font-semibold">{pos.position}</p>
                                <p className="text-sm text-gray-600">
                                  {pos.candidates} candidates
                                </p>
                              </div>
                            </div>
                            <div className="text-right">
                              <p className="text-2xl font-bold text-primary">{pos.totalVotes}</p>
                              <p className="text-xs text-gray-600">{pos.uniqueVoters} voters</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>

              {/* Demographics Tab */}
              <TabsContent value="demographics" className="space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Year Participation */}
                  <Card>
                    <CardHeader>
                      <CardTitle>Participation by Year of Residency</CardTitle>
                      <CardDescription>Voting turnout by residency year</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <ResponsiveContainer width="100%" height={300}>
                        <BarChart data={yearStats}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="year" label={{ value: 'Year of Residency', position: 'insideBottom', offset: -5 }} />
                          <YAxis />
                          <Tooltip />
                          <Legend />
                          <Bar dataKey="voted" fill="#10b981" name="Voted" />
                          <Bar dataKey="notVoted" fill="#ef4444" name="Not Voted" />
                        </BarChart>
                      </ResponsiveContainer>
                    </CardContent>
                  </Card>

                  {/* Year Participation Rate */}
                  <Card>
                    <CardHeader>
                      <CardTitle>Participation Rate by Year</CardTitle>
                      <CardDescription>Percentage turnout by residency year</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <ResponsiveContainer width="100%" height={300}>
                        <LineChart data={yearStats}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="year" />
                          <YAxis domain={[0, 100]} />
                          <Tooltip />
                          <Line 
                            type="monotone" 
                            dataKey="participationRate" 
                            stroke="#8b5cf6" 
                            strokeWidth={3}
                            name="Participation %"
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>
            </Tabs>
          </>
        ) : (
          <Card>
            <CardContent className="text-center py-12">
              <Calendar className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                No Analytics Available
              </h3>
              <p className="text-gray-600">
                Select an election to view analytics
              </p>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
}
