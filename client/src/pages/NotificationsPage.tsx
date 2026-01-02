import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { Bell, Send, Eye, Mail, TrendingUp, Clock, Activity, ArrowLeft } from 'lucide-react';

interface Election {
  id: string;
  title: string;
  status: string;
}

export default function NotificationsPage() {
  const [elections, setElections] = useState<Election[]>([]);
  const [selectedElection, setSelectedElection] = useState('');
  const [loading, setLoading] = useState(false);
  const [customSubject, setCustomSubject] = useState('');
  const [customMessage, setCustomMessage] = useState('');
  const [filterDepartment, setFilterDepartment] = useState('');
  const [filterYear, setFilterYear] = useState('');
  const [filterVotingStatus, setFilterVotingStatus] = useState('all');
  const [reminderStatus, setReminderStatus] = useState<any>(null);

  useEffect(() => {
    loadElections();
    loadReminderStatus();
  }, []);

  const loadElections = async () => {
    try {
      const response = await api.get('/elections');
      setElections(response.data);
      if (response.data.length > 0) {
        setSelectedElection(response.data[0].id);
      }
    } catch (error) {
      console.error('Failed to load elections:', error);
    }
  };
  const loadReminderStatus = async () => {
    try {
      const response = await api.get('/api/notifications/reminder-status');
      setReminderStatus(response.data);
    } catch (error) {
      console.error('Failed to load reminder status:', error);
    }
  };

  const sendReminders = async () => {
    if (!selectedElection) {
      toast.error('Please select an election');
      return;
    }

    setLoading(true);
    try {
      const response = await api.post('/api/notifications/send-reminders', {
        electionId: selectedElection,
      });

      toast.success(`${response.data.message} - ${response.data.remindersSent} reminders sent`);
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to send reminders');
    } finally {
      setLoading(false);
    }
  };

  const triggerDailyReminders = async () => {
    setLoading(true);
    try {
      const response = await api.post('/api/notifications/trigger-daily-reminders');
      toast.success(response.data.message);
      await loadReminderStatus();
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to trigger reminders');
    } finally {
      setLoading(false);
    }
  };
  const sendNotification = async (type: string) => {
    if (!selectedElection) {
      toast.error('Please select an election');
      return;
    }

    setLoading(true);
    try {
      const response = await api.post(`/api/notifications/${type}`, {
        electionId: selectedElection,
      });

      toast.success(response.data.message);
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.response?.data?.error || 'Failed to send notification',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const sendCustomNotification = async () => {
    if (!customSubject || !customMessage) {
      toast.error('Please fill in subject and message');
      return;
    }

    setLoading(true);
    try {
      const response = await api.post('/api/notifications/custom', {
        subject: customSubject,
        message: customMessage,
        filterDepartment: filterDepartment || undefined,
        filterYear: filterYear || undefined,
        filterVotingStatus,
      });

      toast.success(response.data.message);

      setCustomSubject('');
      setCustomMessage('');
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to send notification');
    } finally {
      setLoading(false);
    }
  };

  const sendAdminDigest = async () => {
    setLoading(true);
    try {
      const response = await api.post('/api/notifications/admin-digest');

      toast.success(response.data.message);
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to send digest');
    } finally {
      setLoading(false);
    }
  };

  const previewTemplate = (type: string) => {
    window.open(`${api.defaults.baseURL}/api/notifications/preview/${type}`, '_blank');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center gap-4">
            <Link to="/admin">
              <Button variant="ghost" size="icon">
                <ArrowLeft className="w-5 h-5" />
              </Button>
            </Link>
            <div className="flex items-center gap-2">
              <Bell className="w-6 h-6 text-primary" />
              <h1 className="text-xl font-bold">Email Notifications</h1>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">

      {/* Election Selection */}
      <Card>
        <CardHeader>
          <CardTitle>Select Election</CardTitle>
          <CardDescription>Choose an election for notifications</CardDescription>
        </CardHeader>
        <CardContent>
          <Select value={selectedElection} onValueChange={setSelectedElection}>
            <SelectTrigger>
              <SelectValue placeholder="Select election" />
            </SelectTrigger>
            <SelectContent>
              {elections.map((election) => (
                <SelectItem key={election.id} value={election.id}>
                  {election.title} ({election.status})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {/* Automated Notifications */}
      <Card>
        <CardHeader>
          <CardTitle>Automated Notifications</CardTitle>
          <CardDescription>Send standard election notifications</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Mail className="h-5 w-5 text-blue-500" />
                  Election Started
                </CardTitle>
                <CardDescription className="text-sm">
                  Notify all voters that voting has begun
                </CardDescription>
              </CardHeader>
              <CardContent className="flex gap-2">
                <Button
                  onClick={() => sendNotification('election-started')}
                  disabled={loading}
                  className="flex-1"
                >
                  <Send className="mr-2 h-4 w-4" />
                  Send
                </Button>
                <Button
                  onClick={() => previewTemplate('electionStarted')}
                  variant="outline"
                >
                  <Eye className="h-4 w-4" />
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Bell className="h-5 w-5 text-orange-500" />
                  Election Ending
                </CardTitle>
                <CardDescription className="text-sm">
                  Remind voters who haven't cast all votes
                </CardDescription>
              </CardHeader>
              <CardContent className="flex gap-2">
                <Button
                  onClick={() => sendNotification('election-ending')}
                  disabled={loading}
                  variant="secondary"
                  className="flex-1"
                >
                  <Send className="mr-2 h-4 w-4" />
                  Send
                </Button>
                <Button
                  onClick={() => previewTemplate('electionEnding')}
                  variant="outline"
                >
                  <Eye className="h-4 w-4" />
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-purple-500" />
                  Results Announcement
                </CardTitle>
                <CardDescription className="text-sm">
                  Announce election results to all participants
                </CardDescription>
              </CardHeader>
              <CardContent className="flex gap-2">
                <Button
                  onClick={() => sendNotification('results')}
                  disabled={loading}
                  variant="default"
                  className="flex-1"
                >
                  <Send className="mr-2 h-4 w-4" />
                  Send
                </Button>
                <Button
                  onClick={() => previewTemplate('resultsAnnouncement')}
                  variant="outline"
                >
                  <Eye className="h-4 w-4" />
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Mail className="h-5 w-5 text-slate-500" />
                  Admin Digest
                </CardTitle>
                <CardDescription className="text-sm">
                  Send daily summary to all admins
                </CardDescription>
              </CardHeader>
              <CardContent className="flex gap-2">
                <Button
                  onClick={sendAdminDigest}
                  disabled={loading}
                  variant="outline"
                  className="flex-1"
                >
                  <Send className="mr-2 h-4 w-4" />
                  Send Now
                </Button>
                <Button
                  onClick={() => previewTemplate('adminDigest')}
                  variant="outline"
                >
                  <Eye className="h-4 w-4" />
                </Button>
              </CardContent>
            </Card>
          </div>
        </CardContent>
      </Card>

      {/* Voting Reminders */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            Automated Voting Reminders
          </CardTitle>
          <CardDescription>
            Reminder system sends daily emails at 9 AM to voters who haven't completed voting
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
            <div className="flex items-center gap-3">
              <Activity className="h-5 w-5 text-green-500" />
              <div>
                <p className="font-medium">Service Status</p>
                <p className="text-sm text-muted-foreground">
                  {reminderStatus?.message || 'Loading...'}
                </p>
              </div>
            </div>
            <Button onClick={loadReminderStatus} variant="outline" size="sm">
              Refresh
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <h4 className="font-medium">Manual Reminder for Selected Election</h4>
              <p className="text-sm text-muted-foreground">
                Send reminders to voters who haven't completed voting for this election
              </p>
              <Button
                onClick={sendReminders}
                disabled={loading || !selectedElection}
                className="w-full"
              >
                <Send className="mr-2 h-4 w-4" />
                Send Reminders Now
              </Button>
            </div>

            <div className="space-y-2">
              <h4 className="font-medium">Trigger Daily Check</h4>
              <p className="text-sm text-muted-foreground">
                Manually run the daily reminder check for all active elections
              </p>
              <Button
                onClick={triggerDailyReminders}
                disabled={loading}
                variant="secondary"
                className="w-full"
              >
                <Clock className="mr-2 h-4 w-4" />
                Run Daily Check
              </Button>
            </div>
          </div>

          <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <h4 className="font-medium text-blue-900 mb-2">How it works:</h4>
            <ul className="text-sm text-blue-800 space-y-1 list-disc list-inside">
              <li>Automated reminders run daily at 9:00 AM</li>
              <li>Only sends to voters who haven't completed all positions</li>
              <li>Only for elections ending within 48 hours OR active for more than 24 hours</li>
              <li>Each voter receives personalized reminder with their voting status</li>
            </ul>
          </div>
        </CardContent>
      </Card>

      {/* Custom Notification */}
      <Card>
        <CardHeader>
          <CardTitle>Custom Notification</CardTitle>
          <CardDescription>Send a custom message to filtered recipients</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="subject">Subject</Label>
            <Input
              id="subject"
              value={customSubject}
              onChange={(e) => setCustomSubject(e.target.value)}
              placeholder="Enter email subject"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="message">Message</Label>
            <Textarea
              id="message"
              value={customMessage}
              onChange={(e) => setCustomMessage(e.target.value)}
              placeholder="Enter your message"
              rows={6}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="department">Filter by Department (optional)</Label>
              <Input
                id="department"
                value={filterDepartment}
                onChange={(e) => setFilterDepartment(e.target.value)}
                placeholder="e.g., Internal Medicine"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="year">Filter by Year (optional)</Label>
              <Input
                id="year"
                value={filterYear}
                onChange={(e) => setFilterYear(e.target.value)}
                placeholder="e.g., PGY-2"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="votingStatus">Filter by Voting Status</Label>
              <Select value={filterVotingStatus} onValueChange={setFilterVotingStatus}>
                <SelectTrigger id="votingStatus">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Users</SelectItem>
                  <SelectItem value="voted">Only Voted</SelectItem>
                  <SelectItem value="not-voted">Only Not Voted</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <Button
            onClick={sendCustomNotification}
            disabled={loading}
            className="w-full"
          >
            <Send className="mr-2 h-4 w-4" />
            Send Custom Notification
          </Button>
        </CardContent>
      </Card>
      </main>
    </div>
  );
}
