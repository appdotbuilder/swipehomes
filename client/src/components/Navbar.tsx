import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Heart, Home, Settings, LogOut } from 'lucide-react';
import type { User as UserType } from '../../../server/src/schema';

type View = 'swipe' | 'favorites' | 'admin';

interface NavbarProps {
  currentView: View;
  onViewChange: (view: View) => void;
  user: UserType;
  onLogout: () => void;
}

export function Navbar({ currentView, onViewChange, user, onLogout }: NavbarProps) {
  return (
    <nav className="bg-white shadow-sm border-b border-pink-100">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <div className="flex items-center space-x-2">
            <div className="w-10 h-10 bg-gradient-to-br from-pink-500 to-orange-500 rounded-full flex items-center justify-center">
              <Home className="w-6 h-6 text-white" />
            </div>
            <span className="text-xl font-bold bg-gradient-to-r from-pink-600 to-orange-600 bg-clip-text text-transparent">
              SwipeHomes
            </span>
          </div>

          {/* Navigation Buttons */}
          <div className="flex items-center space-x-2">
            <Button
              variant={currentView === 'swipe' ? 'default' : 'ghost'}
              onClick={() => onViewChange('swipe')}
              className={`${
                currentView === 'swipe' 
                  ? 'bg-gradient-to-r from-pink-500 to-orange-500 text-white hover:from-pink-600 hover:to-orange-600' 
                  : 'text-gray-600 hover:text-pink-600'
              }`}
            >
              <Home className="w-4 h-4 mr-2" />
              Discover
            </Button>
            
            <Button
              variant={currentView === 'favorites' ? 'default' : 'ghost'}
              onClick={() => onViewChange('favorites')}
              className={`${
                currentView === 'favorites' 
                  ? 'bg-gradient-to-r from-pink-500 to-orange-500 text-white hover:from-pink-600 hover:to-orange-600' 
                  : 'text-gray-600 hover:text-pink-600'
              }`}
            >
              <Heart className="w-4 h-4 mr-2" />
              Favorites
            </Button>
            
            <Button
              variant={currentView === 'admin' ? 'default' : 'ghost'}
              onClick={() => onViewChange('admin')}
              className={`${
                currentView === 'admin' 
                  ? 'bg-gradient-to-r from-pink-500 to-orange-500 text-white hover:from-pink-600 hover:to-orange-600' 
                  : 'text-gray-600 hover:text-pink-600'
              }`}
            >
              <Settings className="w-4 h-4 mr-2" />
              Admin
            </Button>
          </div>

          {/* User Menu */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="relative h-10 w-10 rounded-full">
                <Avatar className="h-10 w-10">
                  <AvatarImage src={user.profile_picture_url || ''} alt={user.name} />
                  <AvatarFallback className="bg-gradient-to-br from-pink-500 to-orange-500 text-white">
                    {user.name.split(' ').map(n => n[0]).join('').toUpperCase()}
                  </AvatarFallback>
                </Avatar>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56" align="end" forceMount>
              <div className="flex flex-col space-y-1 p-2">
                <p className="text-sm font-medium leading-none">{user.name}</p>
                <p className="text-xs leading-none text-muted-foreground">
                  {user.email}
                </p>
              </div>
              <DropdownMenuItem onClick={onLogout} className="text-red-600">
                <LogOut className="w-4 h-4 mr-2" />
                Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </nav>
  );
}