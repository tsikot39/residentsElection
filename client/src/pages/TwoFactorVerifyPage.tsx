import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Shield, Key } from 'lucide-react';
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

interface TwoFactorVerifyPageProps {
  tempToken: string;
  onSuccess: (token: string, user: any) => void;
}

export default function TwoFactorVerifyPage({ tempToken, onSuccess }: TwoFactorVerifyPageProps) {
  const navigate = useNavigate();
  const [code, setCode] = useState('');
  const [useBackupCode, setUseBackupCode] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const response = await axios.post(`${API_URL}/auth/verify-2fa`, {
        tempToken,
        code,
        useBackupCode,
      });
      
      const { token, user } = response.data;
      localStorage.setItem('token', token);
      onSuccess(token, user);
      toast.success('Login successful!');
      navigate('/dashboard');
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Invalid verification code');
      setCode('');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1 flex flex-col items-center">
          <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mb-2">
            <Shield className="w-8 h-8 text-blue-600" />
          </div>
          <CardTitle className="text-2xl font-bold text-center">
            Two-Factor Authentication
          </CardTitle>
          <CardDescription className="text-center">
            {useBackupCode 
              ? 'Enter one of your backup codes'
              : 'Enter the code from your authenticator app'
            }
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <label htmlFor="code" className="text-sm font-medium">
                {useBackupCode ? 'Backup Code' : 'Verification Code'}
              </label>
              <Input
                id="code"
                type="text"
                value={code}
                onChange={(e) => {
                  if (useBackupCode) {
                    setCode(e.target.value.toUpperCase().slice(0, 8));
                  } else {
                    setCode(e.target.value.replace(/\D/g, '').slice(0, 6));
                  }
                }}
                required
                maxLength={useBackupCode ? 8 : 6}
                placeholder={useBackupCode ? 'XXXXXXXX' : '000000'}
                className="text-center text-2xl tracking-widest font-mono"
              />
            </div>
            <Button 
              type="submit" 
              className="w-full" 
              disabled={isLoading || (useBackupCode ? code.length !== 8 : code.length !== 6)}
            >
              {isLoading ? 'Verifying...' : 'Verify'}
            </Button>
          </form>
          
          <div className="text-center">
            <button
              type="button"
              onClick={() => {
                setUseBackupCode(!useBackupCode);
                setCode('');
              }}
              className="text-sm text-primary hover:underline flex items-center justify-center mx-auto"
            >
              <Key className="w-4 h-4 mr-1" />
              {useBackupCode ? 'Use authenticator code' : 'Use backup code'}
            </button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
