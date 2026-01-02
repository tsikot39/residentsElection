import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ArrowLeft, UserCheck, Upload, X } from 'lucide-react';
import { api } from '@/lib/api';

interface Election {
  id: string;
  title: string;
  description: string;
  status: string;
  positions: string[];
}

export default function BecomeCandidatePage() {
  const [elections, setElections] = useState<Election[]>([]);
  const [formData, setFormData] = useState({
    electionId: '',
    position: '',
    manifesto: '',
    photoUrl: '',
    videoUrl: '',
    socialLinks: {
      twitter: '',
      linkedin: '',
      website: '',
    },
    campaignPdfUrl: '',
  });
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingElections, setIsLoadingElections] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string>('');
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    fetchElections();
  }, []);

  const fetchElections = async () => {
    try {
      const response = await api.get('/elections');
      // Filter to only UPCOMING or ACTIVE elections (not COMPLETED)
      const openElections = response.data.filter(
        (e: Election) => e.status === 'UPCOMING' || e.status === 'ACTIVE'
      );
      setElections(openElections);
    } catch {
      toast.error('Failed to load elections');
    } finally {
      setIsLoadingElections(false);
    }
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      return;
    }

    // Validate file size (5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image must be less than 5MB');
      return;
    }

    setPhotoFile(file);
    
    // Create preview
    const reader = new FileReader();
    reader.onloadend = () => {
      setPhotoPreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const uploadPhoto = async () => {
    if (!photoFile) return null;

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', photoFile);

      const response = await api.post('/upload/candidate-photo', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      toast.success('Photo uploaded successfully');
      return response.data.photoUrl;
    } catch (error) {
      toast.error('Failed to upload photo');
      return null;
    } finally {
      setUploading(false);
    }
  };

  const removePhoto = () => {
    setPhotoFile(null);
    setPhotoPreview('');
    setFormData({ ...formData, photoUrl: '' });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.electionId || !formData.position) {
      toast.error('Please select an election and position');
      return;
    }
    
    setIsLoading(true);

    try {
      // Upload photo if selected
      let photoUrl = formData.photoUrl;
      if (photoFile) {
        const uploadedUrl = await uploadPhoto();
        if (uploadedUrl) {
          photoUrl = uploadedUrl;
        }
      }

      await api.post('/candidates/register', {
        ...formData,
        photoUrl,
      });
      
      toast.success('Successfully registered as a candidate!');
      navigate('/dashboard');
    } catch (err) {
      const error = err as { response?: { data?: { message?: string } } };
      toast.error(error.response?.data?.message || 'Failed to register as candidate');
    } finally {
      setIsLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const selectedElection = elections.find(e => e.id === formData.electionId);

  if (user?.role === 'ADMIN') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardContent className="pt-6 text-center">
            <UserCheck className="w-12 h-12 text-primary mx-auto mb-4" />
            <h2 className="text-xl font-bold mb-2">Admin Account</h2>
            <p className="text-gray-600 mb-4">Admins cannot register as candidates.</p>
            <Link to="/dashboard">
              <Button>Return to Dashboard</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <header className="bg-white shadow-sm">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center gap-4">
          <Link to="/dashboard">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="w-5 h-5" />
            </Button>
          </Link>
          <div className="flex items-center gap-2">
            <UserCheck className="w-6 h-6 text-primary" />
            <h1 className="text-xl font-bold">Become a Candidate</h1>
          </div>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Card>
          <CardHeader>
            <CardTitle>Candidate Registration</CardTitle>
            <CardDescription>
              Fill in the details below to register as a candidate for the election.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoadingElections ? (
              <div className="text-center py-8">
                <p className="text-gray-600">Loading elections...</p>
              </div>
            ) : elections.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-gray-600 mb-4">No open elections available for candidate registration.</p>
                <Link to="/dashboard">
                  <Button variant="outline">Return to Dashboard</Button>
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="space-y-2">
                  <label htmlFor="electionId" className="text-sm font-medium">
                    Select Election <span className="text-red-500">*</span>
                  </label>
                  <Select
                    value={formData.electionId}
                    onValueChange={(value) => {
                      setFormData({ ...formData, electionId: value, position: '' });
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Choose an election" />
                    </SelectTrigger>
                    <SelectContent>
                      {elections.map((election) => (
                        <SelectItem key={election.id} value={election.id}>
                          {election.title}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-gray-500">
                    Select which election you want to run in
                  </p>
                </div>

                {formData.electionId && selectedElection && (
                  <div className="space-y-2">
                    <label htmlFor="position" className="text-sm font-medium">
                      Position Running For <span className="text-red-500">*</span>
                    </label>
                    <Select
                      value={formData.position}
                      onValueChange={(value) => {
                        setFormData({ ...formData, position: value });
                      }}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Choose a position" />
                      </SelectTrigger>
                      <SelectContent>
                        {selectedElection.positions.map((position) => (
                          <SelectItem key={position} value={position}>
                            {position}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-gray-500">
                      Select which position you want to run for
                    </p>
                  </div>
                )}

                <div className="space-y-2">
                  <label htmlFor="manifesto" className="text-sm font-medium">
                    Your Manifesto <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    id="manifesto"
                    name="manifesto"
                    rows={6}
                    className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                    placeholder="Describe your vision, goals, and what you hope to accomplish if elected..."
                    value={formData.manifesto}
                    onChange={handleChange}
                    required
                    minLength={50}
                  />
                  <p className="text-xs text-gray-500">
                    Minimum 50 characters. Share your vision and goals.
                  </p>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">
                    Candidate Photo <span className="text-gray-400">(Optional)</span>
                  </label>
                  
                  {photoPreview ? (
                    <div className="relative inline-block">
                      <img
                        src={photoPreview}
                        alt="Preview"
                        className="w-32 h-32 object-cover rounded-lg border-2 border-gray-200"
                      />
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        className="absolute -top-2 -right-2 h-6 w-6 rounded-full p-0"
                        onClick={removePhoto}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ) : (
                    <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-gray-400 transition-colors">
                      <Upload className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                      <label htmlFor="photo-upload" className="cursor-pointer">
                        <span className="text-sm text-primary hover:underline">
                          Click to upload
                        </span>
                        <span className="text-sm text-gray-500"> or drag and drop</span>
                        <p className="text-xs text-gray-400 mt-1">
                          PNG, JPG, GIF up to 5MB
                        </p>
                      </label>
                      <Input
                        id="photo-upload"
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handlePhotoChange}
                      />
                    </div>
                  )}
                  <p className="text-xs text-gray-500">
                    Upload a professional photo to appear on your candidate profile.
                  </p>
                </div>

                <div className="space-y-2">
                  <label htmlFor="photoUrl" className="text-sm font-medium">
                    Or Photo URL <span className="text-gray-400">(Alternative)</span>
                  </label>
                  <Input
                    id="photoUrl"
                    name="photoUrl"
                    type="url"
                    placeholder="https://example.com/your-photo.jpg"
                    value={formData.photoUrl}
                    onChange={handleChange}
                  />
                  <p className="text-xs text-gray-500">
                    Add a professional photo (optional)
                  </p>
                </div>

                {/* Campaign Enhancement Fields */}
                <div className="border-t pt-6 space-y-4">
                  <h3 className="font-semibold text-lg">Campaign Materials (Optional)</h3>
                  
                  <div className="space-y-2">
                    <label htmlFor="videoUrl" className="text-sm font-medium">
                      Campaign Video URL <span className="text-gray-400">(Optional)</span>
                    </label>
                    <Input
                      id="videoUrl"
                      name="videoUrl"
                      type="url"
                      placeholder="https://youtube.com/watch?v=..."
                      value={formData.videoUrl}
                      onChange={handleChange}
                    />
                    <p className="text-xs text-gray-500">
                      YouTube or Vimeo embed URL for your campaign video
                    </p>
                  </div>

                  <div className="space-y-2">
                    <label htmlFor="campaignPdfUrl" className="text-sm font-medium">
                      Campaign PDF URL <span className="text-gray-400">(Optional)</span>
                    </label>
                    <Input
                      id="campaignPdfUrl"
                      name="campaignPdfUrl"
                      type="url"
                      placeholder="https://example.com/manifesto.pdf"
                      value={formData.campaignPdfUrl}
                      onChange={handleChange}
                    />
                    <p className="text-xs text-gray-500">
                      Link to your detailed manifesto or campaign document
                    </p>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium">
                      Social Links <span className="text-gray-400">(Optional)</span>
                    </label>
                    <div className="space-y-3">
                      <Input
                        placeholder="Twitter URL (https://twitter.com/...)"
                        value={formData.socialLinks.twitter}
                        onChange={(e) => setFormData({
                          ...formData,
                          socialLinks: { ...formData.socialLinks, twitter: e.target.value }
                        })}
                      />
                      <Input
                        placeholder="LinkedIn URL (https://linkedin.com/in/...)"
                        value={formData.socialLinks.linkedin}
                        onChange={(e) => setFormData({
                          ...formData,
                          socialLinks: { ...formData.socialLinks, linkedin: e.target.value }
                        })}
                      />
                      <Input
                        placeholder="Website URL (https://...)"
                        value={formData.socialLinks.website}
                        onChange={(e) => setFormData({
                          ...formData,
                          socialLinks: { ...formData.socialLinks, website: e.target.value }
                        })}
                      />
                    </div>
                    <p className="text-xs text-gray-500">
                      Add social media links for voters to learn more about you
                    </p>
                  </div>
                </div>

                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <h4 className="font-semibold text-sm mb-2">Important Information</h4>
                  <ul className="text-sm text-gray-700 space-y-1">
                    <li>• Your candidacy will be visible to all voters</li>
                    <li>• You can register for multiple positions or elections</li>
                    <li>• You can still vote in elections where you're not a candidate</li>
                    <li>• Your profile information will be publicly displayed</li>
                  </ul>
                </div>

                <div className="flex gap-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => navigate('/dashboard')}
                    className="flex-1"
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={isLoading || !formData.electionId || !formData.position} className="flex-1">
                    {isLoading ? 'Registering...' : 'Register as Candidate'}
                  </Button>
                </div>
              </form>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
