import { useState, useEffect } from 'react';
import { SwipeInterface } from '@/components/SwipeInterface';
import { FavoritesDashboard } from '@/components/FavoritesDashboard';
import { AdminPanel } from '@/components/AdminPanel';
import { Navbar } from '@/components/Navbar';
import { UserLogin } from '@/components/UserLogin';
import { trpc } from '@/utils/trpc';
import { Toaster } from '@/components/ui/sonner';
import type { User as UserType } from '../../server/src/schema';
import './App.css';

type View = 'swipe' | 'favorites' | 'admin';

function App() {
  const [currentView, setCurrentView] = useState<View>('swipe');
  const [currentUser, setCurrentUser] = useState<UserType | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Check for existing user session on mount
  useEffect(() => {
    const savedUserId = localStorage.getItem('swipe_homes_user_id');
    if (savedUserId) {
      loadUser(savedUserId);
    } else {
      setIsLoading(false);
    }
  }, []);

  const loadUser = async (userId: string) => {
    try {
      const user = await trpc.getUser.query({ user_id: userId });
      setCurrentUser(user);
    } catch (error) {
      console.error('Failed to load user:', error);
      localStorage.removeItem('swipe_homes_user_id');
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogin = (user: UserType) => {
    setCurrentUser(user);
    localStorage.setItem('swipe_homes_user_id', user.id);
  };

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem('swipe_homes_user_id');
    setCurrentView('swipe');
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-pink-50 to-orange-50 flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="w-8 h-8 border-4 border-pink-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-gray-600">Loading SwipeHomes...</p>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <>
        <UserLogin onLogin={handleLogin} />
        <Toaster />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 to-orange-50">
      <Navbar 
        currentView={currentView} 
        onViewChange={setCurrentView}
        user={currentUser}
        onLogout={handleLogout}
      />
      
      <main className="container mx-auto px-4 py-6">
        {currentView === 'swipe' && <SwipeInterface user={currentUser} />}
        {currentView === 'favorites' && <FavoritesDashboard user={currentUser} />}
        {currentView === 'admin' && <AdminPanel />}
      </main>
      
      <Toaster />
    </div>
  );
}

export default App;