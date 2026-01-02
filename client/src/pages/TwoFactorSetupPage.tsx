import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Shield, QrCode, Key, Copy, CheckCircle2, AlertTriangle } from 'lucide-react';
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export default function TwoFactorSetupPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState<'check' | 'setup' | 'verify' | 'complete'>('check');
  const [isEnabled, setIsEnabled] = useState(false);
  const [qrCode, setQrCode] = useState('');
  const [secret, setSecret] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [copiedCodes, setCopiedCodes] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [disablePassword, setDisablePassword] = useState('');

  useEffect(() => {
    checkStatus();
  }, []);

  const checkStatus = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API_URL}/2fa/status`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setIsEnabled(response.data.enabled);
      setStep('check');
    } catch (error) {
      console.error('Failed to check 2FA status:', error);
    }
  };

  const handleSetup = async () => {
    setIsLoading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await axios.post(
        `${API_URL}/2fa/setup`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setQrCode(response.data.qrCode);
      setSecret(response.data.secret);
      setStep('verify');
      toast.success(response.data.message);
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to setup 2FA');
    } finally {
      setIsLoading(false);
    }
  };

  const handleEnable = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await axios.post(
        `${API_URL}/2fa/enable`,
        { token: verificationCode },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setBackupCodes(response.data.backupCodes);
      setStep('complete');
      toast.success('2FA enabled successfully!');
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Invalid verification code');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDisable = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const token = localStorage.getItem('token');
      await axios.post(
        `${API_URL}/2fa/disable`,
        { password: disablePassword },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success('2FA disabled successfully');
      setIsEnabled(false);
      setStep('check');
      setDisablePassword('');
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to disable 2FA');
    } finally {
      setIsLoading(false);
    }
  };

  const copyBackupCodes = () => {
    const codes = backupCodes.join('\n');
    navigator.clipboard.writeText(codes);
    setCopiedCodes(true);
    toast.success('Backup codes copied to clipboard');
    setTimeout(() => setCopiedCodes(false), 3000);
  };

  if (step === 'check') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="space-y-1 flex flex-col items-center">
            <div className={`w-16 h-16 rounded-full flex items-center justify-center mb-2 ${
              isEnabled ? 'bg-green-100' : 'bg-gray-100'
            }`}>
              <Shield className={`w-8 h-8 ${isEnabled ? 'text-green-600' : 'text-gray-600'}`} />
            </div>
            <CardTitle className="text-2xl font-bold text-center">
              Two-Factor Authentication
            </CardTitle>
            <CardDescription className="text-center">
              {isEnabled 
                ? 'Your account is protected with 2FA'
                : 'Add an extra layer of security to your account'
              }
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {isEnabled ? (
              <>
                <div className="bg-green-50 border border-green-200 rounded-lg p-4 flex items-start space-x-3">
                  <CheckCircle2 className="w-5 h-5 text-green-600 mt-0.5" />
                  <div>
                    <p className="font-medium text-green-900">2FA is Active</p>
                    <p className="text-sm text-green-700 mt-1">
                      Your account is protected with two-factor authentication
                    </p>
                  </div>
                </div>
                <form onSubmit={handleDisable} className="space-y-4">
                  <div className="space-y-2">
                    <label htmlFor="password" className="text-sm font-medium">
                      Enter your password to disable 2FA
                    </label>
                    <Input
                      id="password"
                      type="password"
                      value={disablePassword}
                      onChange={(e) => setDisablePassword(e.target.value)}
                      required
                      placeholder="Your password"
                    />
                  </div>
                  <Button type="submit" variant="destructive" className="w-full" disabled={isLoading}>
                    {isLoading ? 'Disabling...' : 'Disable 2FA'}
                  </Button>
                </form>
              </>
            ) : (
              <>
                <div className="space-y-3">
                  <div className="flex items-start space-x-3">
                    <Shield className="w-5 h-5 text-blue-600 mt-0.5" />
                    <div>
                      <p className="font-medium">Enhanced Security</p>
                      <p className="text-sm text-gray-600">
                        Protect your account from unauthorized access
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start space-x-3">
                    <Key className="w-5 h-5 text-blue-600 mt-0.5" />
                    <div>
                      <p className="font-medium">Time-Based Codes</p>
                      <p className="text-sm text-gray-600">
                        Use your authenticator app to generate codes
                      </p>
                    </div>
                  </div>
                </div>
                <Button onClick={handleSetup} className="w-full" disabled={isLoading}>
                  {isLoading ? 'Setting up...' : 'Setup 2FA'}
                </Button>
              </>
            )}
            <Button variant="outline" onClick={() => navigate('/profile')} className="w-full">
              Back to Profile
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (step === 'verify') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="space-y-1 flex flex-col items-center">
            <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mb-2">
              <QrCode className="w-8 h-8 text-blue-600" />
            </div>
            <CardTitle className="text-2xl font-bold text-center">Scan QR Code</CardTitle>
            <CardDescription className="text-center">
              Use your authenticator app to scan this code
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex justify-center">
              <img src={qrCode} alt="QR Code" className="w-64 h-64 border-2 border-gray-200 rounded-lg" />
            </div>
            <div className="bg-gray-50 p-3 rounded-lg">
              <p className="text-xs text-gray-600 text-center mb-2">
                Or enter this code manually:
              </p>
              <p className="text-sm font-mono text-center break-all">{secret}</p>
            </div>
            <form onSubmit={handleEnable} className="space-y-4">
              <div className="space-y-2">
                <label htmlFor="code" className="text-sm font-medium">
                  Enter the 6-digit code from your app
                </label>
                <Input
                  id="code"
                  type="text"
                  value={verificationCode}
                  onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  required
                  maxLength={6}
                  placeholder="000000"
                  className="text-center text-2xl tracking-widest font-mono"
                />
              </div>
              <Button type="submit" className="w-full" disabled={isLoading || verificationCode.length !== 6}>
                {isLoading ? 'Verifying...' : 'Verify and Enable'}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (step === 'complete') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="space-y-1 flex flex-col items-center">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-2">
              <CheckCircle2 className="w-8 h-8 text-green-600" />
            </div>
            <CardTitle className="text-2xl font-bold text-center">2FA Enabled!</CardTitle>
            <CardDescription className="text-center">
              Save your backup codes in a secure place
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 flex items-start space-x-3">
              <AlertTriangle className="w-5 h-5 text-yellow-600 mt-0.5" />
              <div>
                <p className="font-medium text-yellow-900">Important!</p>
                <p className="text-sm text-yellow-700 mt-1">
                  Save these codes now. You won't see them again.
                </p>
              </div>
            </div>
            <div className="bg-gray-50 p-4 rounded-lg">
              <p className="text-sm font-medium mb-3">Backup Codes:</p>
              <div className="grid grid-cols-2 gap-2">
                {backupCodes.map((code, index) => (
                  <div key={index} className="bg-white p-2 rounded border text-center font-mono text-sm">
                    {code}
                  </div>
                ))}
              </div>
            </div>
            <Button onClick={copyBackupCodes} variant="outline" className="w-full">
              <Copy className="w-4 h-4 mr-2" />
              {copiedCodes ? 'Copied!' : 'Copy Backup Codes'}
            </Button>
            <Button onClick={() => navigate('/profile')} className="w-full">
              Done
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return null;
}
