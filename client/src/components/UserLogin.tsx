import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Home, Mail } from 'lucide-react';
import { trpc } from '@/utils/trpc';
import { toast } from 'sonner';
import type { User as UserType, CreateUserInput } from '../../../server/src/schema';

interface UserLoginProps {
  onLogin: (user: UserType) => void;
}

export function UserLogin({ onLogin }: UserLoginProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: ''
  });

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.email.trim()) {
      toast.error('Please fill in all fields');
      return;
    }

    setIsLoading(true);
    try {
      const userInput: CreateUserInput = {
        name: formData.name.trim(),
        email: formData.email.trim().toLowerCase(),
        auth_provider: 'email',
        auth_provider_id: `email_${formData.email.trim().toLowerCase()}`,
        profile_picture_url: null
      };

      const user = await trpc.createUser.mutate(userInput);
      onLogin(user);
      toast.success('Welcome to SwipeHomes!');
    } catch (error) {
      console.error('Login failed:', error);
      toast.error('Login failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDemoLogin = async () => {
    setIsLoading(true);
    try {
      const demoUser: CreateUserInput = {
        name: 'Demo User',
        email: 'demo@swipehomes.com',
        auth_provider: 'email',
        auth_provider_id: 'email_demo@swipehomes.com',
        profile_picture_url: null
      };

      const user = await trpc.createUser.mutate(demoUser);
      onLogin(user);
      toast.success('Welcome to SwipeHomes Demo!');
    } catch (error) {
      console.error('Demo login failed:', error);
      toast.error('Demo login failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 to-orange-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-8">
        {/* Logo and Header */}
        <div className="text-center">
          <div className="mx-auto w-16 h-16 bg-gradient-to-br from-pink-500 to-orange-500 rounded-full flex items-center justify-center mb-4">
            <Home className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-pink-600 to-orange-600 bg-clip-text text-transparent">
            SwipeHomes
          </h1>
          <p className="text-gray-600 mt-2">
            Discover your dream property with a swipe
          </p>
        </div>

        {/* Login Card */}
        <Card className="shadow-xl border-0">
          <CardHeader className="text-center pb-2">
            <CardTitle className="text-xl">Welcome Back</CardTitle>
            <CardDescription>
              Sign in to start discovering amazing properties
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Email Login Form */}
            <form onSubmit={handleEmailLogin} className="space-y-4">
              <div>
                <Input
                  type="text"
                  placeholder="Full Name"
                  value={formData.name}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setFormData(prev => ({ ...prev, name: e.target.value }))
                  }
                  className="border-gray-200 focus:border-pink-500 focus:ring-pink-500"
                  required
                />
              </div>
              <div>
                <Input
                  type="email"
                  placeholder="Email Address"
                  value={formData.email}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setFormData(prev => ({ ...prev, email: e.target.value }))
                  }
                  className="border-gray-200 focus:border-pink-500 focus:ring-pink-500"
                  required
                />
              </div>
              <Button
                type="submit"
                className="w-full bg-gradient-to-r from-pink-500 to-orange-500 hover:from-pink-600 hover:to-orange-600 text-white"
                disabled={isLoading}
              >
                {isLoading ? (
                  <div className="flex items-center">
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                    Signing In...
                  </div>
                ) : (
                  <>
                    <Mail className="w-4 h-4 mr-2" />
                    Sign In with Email
                  </>
                )}
              </Button>
            </form>

            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-gray-200" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-white px-2 text-gray-500">Or</span>
              </div>
            </div>

            {/* Demo Login */}
            <Button
              onClick={handleDemoLogin}
              variant="outline"
              className="w-full border-pink-200 hover:bg-pink-50 hover:border-pink-300"
              disabled={isLoading}
            >
              Try Demo Account
            </Button>

            <p className="text-xs text-gray-500 text-center">
              By signing in, you agree to our Terms of Service and Privacy Policy.
            </p>
          </CardContent>
        </Card>

        {/* Features Preview */}
        <div className="text-center text-sm text-gray-600">
          <p className="mb-2">✨ Swipe through amazing properties</p>
          <p className="mb-2">❤️ Save your favorites</p>
          <p>📩 Connect with property owners instantly</p>
        </div>
      </div>
    </div>
  );
}