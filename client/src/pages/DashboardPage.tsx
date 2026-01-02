import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Vote, Users, BarChart3, LogOut, UserCircle, UserCheck, Settings, Shield } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function DashboardPage() {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-primary rounded-full flex items-center justify-center">
              <Vote className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-xl font-bold text-gray-900">Resident Doctors Election</h1>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <UserCircle className="w-5 h-5 text-gray-600" />
              <span className="text-sm font-medium">{user?.name}</span>
            </div>
            <Link to="/profile">
              <Button variant="outline" size="sm">
                <Settings className="w-4 h-4 mr-2" />
                Profile
              </Button>
            </Link>
            <Button variant="outline" size="sm" onClick={logout}>
              <LogOut className="w-4 h-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-gray-900 mb-2">
            Welcome, {user?.name}!
          </h2>
          <p className="text-gray-600">
            {user?.department} • Year {user?.yearOfResidency} Resident
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {user?.role === 'ADMIN' && (
            <Card className="hover:shadow-lg transition-shadow cursor-pointer border-purple-200">
              <Link to="/admin">
                <CardHeader>
                  <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center mb-2">
                    <Shield className="w-6 h-6 text-purple-600" />
                  </div>
                  <CardTitle className="text-purple-900">Admin Dashboard</CardTitle>
                  <CardDescription>
                    Manage users and election
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-gray-600">
                    View statistics and oversee the election
                  </p>
                </CardContent>
              </Link>
            </Card>
          )}

          {user?.role === 'VOTER' && (
            <Card className="hover:shadow-lg transition-shadow cursor-pointer">
              <Link to="/become-candidate">
                <CardHeader>
                  <div className="w-12 h-12 bg-amber-100 rounded-lg flex items-center justify-center mb-2">
                    <UserCheck className="w-6 h-6 text-amber-600" />
                  </div>
                  <CardTitle>Become a Candidate</CardTitle>
                  <CardDescription>
                    Register to run for election
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-gray-600">
                    Share your vision and run for office
                  </p>
                </CardContent>
              </Link>
            </Card>
          )}

          <Card className="hover:shadow-lg transition-shadow cursor-pointer">
            <Link to="/vote">
              <CardHeader>
                <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mb-2">
                  <Vote className="w-6 h-6 text-blue-600" />
                </div>
                <CardTitle>Cast Your Vote</CardTitle>
                <CardDescription>
                  Participate in ongoing elections
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-gray-600">
                  {user?.hasVoted ? 'You have already voted' : 'Click here to vote'}
                </p>
              </CardContent>
            </Link>
          </Card>

          <Card className="hover:shadow-lg transition-shadow cursor-pointer">
            <Link to="/candidates">
              <CardHeader>
                <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mb-2">
                  <Users className="w-6 h-6 text-green-600" />
                </div>
                <CardTitle>View Candidates</CardTitle>
                <CardDescription>
                  See all registered candidates
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-gray-600">
                  Learn about candidate manifestos
                </p>
              </CardContent>
            </Link>
          </Card>

          <Card className="hover:shadow-lg transition-shadow cursor-pointer">
            <Link to="/results">
              <CardHeader>
                <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center mb-2">
                  <BarChart3 className="w-6 h-6 text-purple-600" />
                </div>
                <CardTitle>Election Results</CardTitle>
                <CardDescription>
                  View live election results
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-gray-600">
                  Real-time vote counts and statistics
                </p>
              </CardContent>
            </Link>
          </Card>
        </div>

        {/* Info Section */}
        <Card>
          <CardHeader>
            <CardTitle>Important Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-2 h-2 bg-blue-500 rounded-full mt-2"></div>
              <div>
                <h4 className="font-medium mb-1">Voting Period</h4>
                <p className="text-sm text-gray-600">
                  Elections are currently active. Make sure to cast your vote before the deadline.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-2 h-2 bg-blue-500 rounded-full mt-2"></div>
              <div>
                <h4 className="font-medium mb-1">One Vote Per Person</h4>
                <p className="text-sm text-gray-600">
                  Each resident doctor is allowed to vote once per position.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-2 h-2 bg-blue-500 rounded-full mt-2"></div>
              <div>
                <h4 className="font-medium mb-1">Secure & Anonymous</h4>
                <p className="text-sm text-gray-600">
                  Your vote is anonymous and securely recorded.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
