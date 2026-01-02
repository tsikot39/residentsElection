import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ArrowLeft, Mail, FileText, Video, Globe, ExternalLink } from 'lucide-react';
import { api } from '@/lib/api';
import { toast } from 'sonner';

interface Candidate {
  id: string;
  position: string;
  manifesto: string;
  photoUrl?: string;
  videoUrl?: string;
  socialLinks?: {
    twitter?: string;
    linkedin?: string;
    website?: string;
  };
  campaignPdfUrl?: string;
  user: {
    name: string;
    email: string;
    department: string;
    yearOfResidency: number;
  };
  election: {
    id: string;
    title: string;
    description: string;
    status: string;
  };
  qas: Array<{
    id: string;
    question: string;
    answer: string;
    askedBy?: string;
    createdAt: string;
  }>;
  _count?: {
    votes: number;
  };
}

export default function CandidateProfilePage() {
  const { id } = useParams<{ id: string }>();
  const [candidate, setCandidate] = useState<Candidate | null>(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    if (id) {
      loadCandidate();
    }
  }, [id]);

  const loadCandidate = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/candidates/${id}/profile`);
      setCandidate(response.data);
    } catch (error) {
      console.error('Failed to load candidate:', error);
      toast.error('Failed to load candidate profile');
    } finally {
      setLoading(false);
    }
  };

  const getYouTubeEmbedUrl = (url: string) => {
    const videoId = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&\s]+)/)?.[1];
    return videoId ? `https://www.youtube.com/embed/${videoId}` : null;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-6">
        <div className="container mx-auto max-w-5xl">
          <div className="flex items-center justify-center py-12">
            <p className="text-gray-600">Loading candidate profile...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!candidate) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-6">
        <div className="container mx-auto max-w-5xl">
          <Card>
            <CardContent className="py-12 text-center">
              <p className="text-gray-600 mb-4">Candidate not found</p>
              <Link to="/candidates">
                <Button variant="outline">
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Back to Candidates
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  const embedUrl = candidate.videoUrl ? getYouTubeEmbedUrl(candidate.videoUrl) : null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-6">
      <div className="container mx-auto max-w-5xl space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <Link to="/candidates">
            <Button variant="outline">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Candidates
            </Button>
          </Link>
          <Badge className="px-3 py-1">
            {candidate.election.status}
          </Badge>
        </div>

        {/* Main Profile Card */}
        <Card>
          <CardContent className="p-8">
            <div className="flex flex-col md:flex-row gap-8">
              {/* Photo */}
              <div className="flex-shrink-0">
                {candidate.photoUrl ? (
                  <img
                    src={candidate.photoUrl}
                    alt={candidate.user.name}
                    className="w-48 h-48 rounded-lg object-cover border-4 border-primary/20"
                  />
                ) : (
                  <div className="w-48 h-48 rounded-lg bg-gradient-to-br from-primary/10 to-primary/5 flex items-center justify-center border-4 border-primary/20">
                    <span className="text-6xl font-bold text-primary/30">
                      {candidate.user.name.charAt(0)}
                    </span>
                  </div>
                )}
              </div>

              {/* Info */}
              <div className="flex-1 space-y-4">
                <div>
                  <h1 className="text-4xl font-bold text-gray-900 mb-2">
                    {candidate.user.name}
                  </h1>
                  <p className="text-xl text-gray-600">
                    Running for <span className="font-semibold text-primary">{candidate.position}</span>
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-4 py-4 border-y border-gray-200">
                  <div>
                    <p className="text-sm text-gray-500">Department</p>
                    <p className="font-medium">{candidate.user.department}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Year of Residency</p>
                    <p className="font-medium">PGY-{candidate.user.yearOfResidency}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Election</p>
                    <p className="font-medium">{candidate.election.title}</p>
                  </div>
                  {candidate._count && (
                    <div>
                      <p className="text-sm text-gray-500">Votes</p>
                      <p className="font-medium text-primary">{candidate._count.votes}</p>
                    </div>
                  )}
                </div>

                {/* Social Links */}
                {candidate.socialLinks && (Object.values(candidate.socialLinks).some(link => link)) && (
                  <div className="flex gap-3">
                    {candidate.socialLinks.twitter && (
                      <a
                        href={candidate.socialLinks.twitter}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-500 hover:text-blue-600"
                      >
                        <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                          <path d="M23 3a10.9 10.9 0 01-3.14 1.53 4.48 4.48 0 00-7.86 3v1A10.66 10.66 0 013 4s-4 9 5 13a11.64 11.64 0 01-7 2c9 5 20 0 20-11.5a4.5 4.5 0 00-.08-.83A7.72 7.72 0 0023 3z" />
                        </svg>
                      </a>
                    )}
                    {candidate.socialLinks.linkedin && (
                      <a
                        href={candidate.socialLinks.linkedin}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-700 hover:text-blue-800"
                      >
                        <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                          <path d="M20.5 2h-17A1.5 1.5 0 002 3.5v17A1.5 1.5 0 003.5 22h17a1.5 1.5 0 001.5-1.5v-17A1.5 1.5 0 0020.5 2zM8 19H5v-9h3zM6.5 8.25A1.75 1.75 0 118.3 6.5a1.78 1.78 0 01-1.8 1.75zM19 19h-3v-4.74c0-1.42-.6-1.93-1.38-1.93A1.74 1.74 0 0013 14.19a.66.66 0 000 .14V19h-3v-9h2.9v1.3a3.11 3.11 0 012.7-1.4c1.55 0 3.36.86 3.36 3.66z" />
                        </svg>
                      </a>
                    )}
                    {candidate.socialLinks.website && (
                      <a
                        href={candidate.socialLinks.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-gray-600 hover:text-gray-800"
                      >
                        <Globe className="w-6 h-6" />
                      </a>
                    )}
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Tabs for Content */}
        <Tabs defaultValue="manifesto" className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="manifesto">
              <FileText className="w-4 h-4 mr-2" />
              Manifesto
            </TabsTrigger>
            <TabsTrigger value="video" disabled={!embedUrl}>
              <Video className="w-4 h-4 mr-2" />
              Video
            </TabsTrigger>
            <TabsTrigger value="qa" disabled={!candidate.qas || candidate.qas.length === 0}>
              <Mail className="w-4 h-4 mr-2" />
              Q&A ({candidate.qas?.length || 0})
            </TabsTrigger>
            <TabsTrigger value="documents" disabled={!candidate.campaignPdfUrl}>
              <FileText className="w-4 h-4 mr-2" />
              Documents
            </TabsTrigger>
          </TabsList>

          <TabsContent value="manifesto" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Campaign Manifesto</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="prose max-w-none">
                  <p className="text-gray-700 whitespace-pre-wrap leading-relaxed">
                    {candidate.manifesto}
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="video" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Campaign Video</CardTitle>
              </CardHeader>
              <CardContent>
                {embedUrl ? (
                  <div className="aspect-video">
                    <iframe
                      src={embedUrl}
                      className="w-full h-full rounded-lg"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  </div>
                ) : (
                  <p className="text-gray-500 text-center py-8">
                    No campaign video available
                  </p>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="qa" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Questions & Answers</CardTitle>
              </CardHeader>
              <CardContent>
                {candidate.qas && candidate.qas.length > 0 ? (
                  <div className="space-y-6">
                    {candidate.qas.map((qa) => (
                      <div key={qa.id} className="border-b pb-6 last:border-0">
                        <div className="flex items-start gap-3 mb-3">
                          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                            <Mail className="w-4 h-4 text-primary" />
                          </div>
                          <div>
                            <p className="font-medium text-gray-900">{qa.question}</p>
                            {qa.askedBy && (
                              <p className="text-sm text-gray-500">Asked by {qa.askedBy}</p>
                            )}
                          </div>
                        </div>
                        <div className="pl-11">
                          <p className="text-gray-700 bg-gray-50 rounded-lg p-4">
                            {qa.answer}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500 text-center py-8">
                    No questions answered yet
                  </p>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="documents" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Campaign Documents</CardTitle>
              </CardHeader>
              <CardContent>
                {candidate.campaignPdfUrl ? (
                  <div className="space-y-4">
                    <div className="flex items-center gap-4 p-4 border rounded-lg hover:bg-gray-50">
                      <FileText className="w-8 h-8 text-primary" />
                      <div className="flex-1">
                        <p className="font-medium">Detailed Manifesto</p>
                        <p className="text-sm text-gray-500">
                          Complete campaign platform and vision
                        </p>
                      </div>
                      <a
                        href={candidate.campaignPdfUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <Button>
                          <ExternalLink className="w-4 h-4 mr-2" />
                          View PDF
                        </Button>
                      </a>
                    </div>
                  </div>
                ) : (
                  <p className="text-gray-500 text-center py-8">
                    No campaign documents available
                  </p>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
