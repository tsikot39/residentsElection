import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { 
  ArrowLeft, 
  Shield, 
  Download, 
  Search, 
  Filter,
  User,
  FileText,
  Trash2,
  RefreshCw,
  Plus,
  Edit,
} from 'lucide-react';
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

interface AuditLog {
  id: string;
  userId: string;
  action: string;
  entity: string;
  entityId: string | null;
  changes: string | null;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: string;
  user: {
    name: string;
    email: string;
    role: string;
  };
}

interface AuditStats {
  actionStats: Array<{ action: string; count: number }>;
  recentActivity: AuditLog[];
}

const ACTION_ICONS: Record<string, any> = {
  CREATE_ELECTION: Plus,
  UPDATE_ELECTION_STATUS: Edit,
  DELETE_ELECTION: Trash2,
  DELETE_USER: Trash2,
  RESET_VOTE: RefreshCw,
};

const ACTION_COLORS: Record<string, string> = {
  CREATE_ELECTION: 'bg-green-100 text-green-700',
  UPDATE_ELECTION_STATUS: 'bg-blue-100 text-blue-700',
  DELETE_ELECTION: 'bg-red-100 text-red-700',
  DELETE_USER: 'bg-red-100 text-red-700',
  RESET_VOTE: 'bg-orange-100 text-orange-700',
};

export default function AuditLogPage() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [stats, setStats] = useState<AuditStats | null>(null);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterAction, setFilterAction] = useState('');
  const [filterEntity, setFilterEntity] = useState('');
  const [offset, setOffset] = useState(0);
  const limit = 20;

  useEffect(() => {
    fetchLogs();
    fetchStats();
  }, [offset, filterAction, filterEntity]);

  const fetchLogs = async () => {
    try {
      const token = localStorage.getItem('token');
      const params = new URLSearchParams({
        limit: limit.toString(),
        offset: offset.toString(),
      });

      if (filterAction) params.append('action', filterAction);
      if (filterEntity) params.append('entity', filterEntity);

      const response = await axios.get(`${API_URL}/audit?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      setLogs(response.data.logs);
      setTotal(response.data.total);
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to load audit logs');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API_URL}/audit/stats`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setStats(response.data);
    } catch (error) {
      console.error('Failed to load stats:', error);
    }
  };

  const handleExport = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API_URL}/audit/export`, {
        headers: { Authorization: `Bearer ${token}` },
        responseType: 'blob',
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `audit-logs-${new Date().toISOString()}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();

      toast.success('Audit logs exported successfully');
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to export audit logs');
    }
  };

  const handleClearFilters = () => {
    setFilterAction('');
    setFilterEntity('');
    setSearchTerm('');
    setOffset(0);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatChanges = (changesString: string | null) => {
    if (!changesString) return null;
    try {
      return JSON.parse(changesString);
    } catch {
      return null;
    }
  };

  const filteredLogs = logs.filter(log => 
    log.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
    log.entity.toLowerCase().includes(searchTerm.toLowerCase()) ||
    log.user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    log.user.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link to="/admin">
              <Button variant="ghost" size="icon">
                <ArrowLeft className="w-5 h-5" />
              </Button>
            </Link>
            <div className="flex items-center gap-2">
              <Shield className="w-6 h-6 text-primary" />
              <h1 className="text-xl font-bold">Audit Logs</h1>
            </div>
          </div>
          <Button onClick={handleExport} variant="outline">
            <Download className="w-4 h-4 mr-2" />
            Export CSV
          </Button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Stats Overview */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium">Total Actions</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{total}</div>
              </CardContent>
            </Card>
            {stats.actionStats.slice(0, 3).map((stat) => (
              <Card key={stat.action}>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium">
                    {stat.action.replace(/_/g, ' ')}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stat.count}</div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Filters */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Filter className="w-5 h-5" />
              Filters
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Search</label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <Input
                    placeholder="Search logs..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-9"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Action Type</label>
                <select
                  value={filterAction}
                  onChange={(e) => {
                    setFilterAction(e.target.value);
                    setOffset(0);
                  }}
                  className="w-full border rounded-md px-3 py-2"
                >
                  <option value="">All Actions</option>
                  <option value="CREATE_ELECTION">Create Election</option>
                  <option value="UPDATE_ELECTION_STATUS">Update Election</option>
                  <option value="DELETE_ELECTION">Delete Election</option>
                  <option value="DELETE_USER">Delete User</option>
                  <option value="RESET_VOTE">Reset Vote</option>
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Entity Type</label>
                <select
                  value={filterEntity}
                  onChange={(e) => {
                    setFilterEntity(e.target.value);
                    setOffset(0);
                  }}
                  className="w-full border rounded-md px-3 py-2"
                >
                  <option value="">All Entities</option>
                  <option value="User">User</option>
                  <option value="Election">Election</option>
                  <option value="Vote">Vote</option>
                </select>
              </div>
            </div>
            {(searchTerm || filterAction || filterEntity) && (
              <Button onClick={handleClearFilters} variant="outline" size="sm">
                Clear Filters
              </Button>
            )}
          </CardContent>
        </Card>

        {/* Audit Logs Table */}
        <Card>
          <CardHeader>
            <CardTitle>Activity Log</CardTitle>
            <CardDescription>
              Showing {filteredLogs.length} of {total} total actions
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="text-center py-8 text-gray-600">Loading...</div>
            ) : filteredLogs.length === 0 ? (
              <div className="text-center py-8 text-gray-600">No audit logs found</div>
            ) : (
              <div className="space-y-4">
                {filteredLogs.map((log) => {
                  const Icon = ACTION_ICONS[log.action] || FileText;
                  const changes = formatChanges(log.changes);

                  return (
                    <div
                      key={log.id}
                      className="border rounded-lg p-4 hover:bg-gray-50 transition-colors"
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-full flex items-center justify-center ${ACTION_COLORS[log.action] || 'bg-gray-100'}`}>
                            <Icon className="w-5 h-5" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2 mb-1">
                              <Badge className={ACTION_COLORS[log.action]}>
                                {log.action.replace(/_/g, ' ')}
                              </Badge>
                              <span className="text-sm text-gray-500">on {log.entity}</span>
                            </div>
                            <p className="text-sm font-medium">
                              {log.user.name} ({log.user.email})
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-sm text-gray-600">{formatDate(log.createdAt)}</p>
                          {log.ipAddress && (
                            <p className="text-xs text-gray-400">IP: {log.ipAddress}</p>
                          )}
                        </div>
                      </div>
                      {changes && (
                        <div className="bg-gray-50 rounded p-3 text-sm">
                          <pre className="whitespace-pre-wrap text-xs">
                            {JSON.stringify(changes, null, 2)}
                          </pre>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Pagination */}
            {total > limit && (
              <div className="flex items-center justify-between mt-6 pt-6 border-t">
                <p className="text-sm text-gray-600">
                  Showing {offset + 1} to {Math.min(offset + limit, total)} of {total} logs
                </p>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setOffset(Math.max(0, offset - limit))}
                    disabled={offset === 0}
                  >
                    Previous
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setOffset(offset + limit)}
                    disabled={offset + limit >= total}
                  >
                    Next
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
