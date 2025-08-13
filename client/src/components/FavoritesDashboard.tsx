import { useState, useEffect, useCallback } from 'react';
import { PropertyDetailDialog } from '@/components/PropertyDetailDialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Heart, MapPin, Bed, Bath, Square, HeartOff, Grid3X3, List } from 'lucide-react';
import { trpc } from '@/utils/trpc';
import { toast } from 'sonner';
import type { User as UserType, Property } from '../../../server/src/schema';

interface FavoritesDashboardProps {
  user: UserType;
}

export function FavoritesDashboard({ user }: FavoritesDashboardProps) {
  const [favorites, setFavorites] = useState<Property[]>([]);
  const [selectedProperty, setSelectedProperty] = useState<Property | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  const loadFavorites = useCallback(async () => {
    setIsLoading(true);
    try {
      const result = await trpc.getUserFavorites.query({ user_id: user.id });
      setFavorites(result);
    } catch (error) {
      console.error('Failed to load favorites:', error);
      toast.error('Failed to load your favorites. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, [user.id]);

  useEffect(() => {
    loadFavorites();
  }, [loadFavorites]);

  const handleRemoveFromFavorites = async (propertyId: string) => {
    try {
      await trpc.removeFromFavorites.mutate({
        user_id: user.id,
        property_id: propertyId,
        action: 'liked' // This parameter is required by the schema but not used for removal
      });
      
      setFavorites((prev: Property[]) => prev.filter(p => p.id !== propertyId));
      toast.success('Removed from favorites');
    } catch (error) {
      console.error('Failed to remove from favorites:', error);
      toast.error('Failed to remove from favorites. Please try again.');
    }
  };

  if (isLoading) {
    return (
      <div className="text-center py-12">
        <div className="w-8 h-8 border-4 border-pink-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
        <p className="text-gray-600">Loading your favorites...</p>
      </div>
    );
  }

  if (favorites.length === 0) {
    return (
      <div className="text-center py-12 space-y-4">
        <div className="w-16 h-16 bg-gradient-to-br from-pink-100 to-orange-100 rounded-full flex items-center justify-center mx-auto">
          <Heart className="w-8 h-8 text-pink-500" />
        </div>
        <h2 className="text-2xl font-bold text-gray-800">No Favorites Yet</h2>
        <p className="text-gray-600 max-w-md mx-auto">
          Start swiping to discover amazing properties! When you find one you love, swipe right to add it to your favorites.
        </p>
        <Button 
          onClick={() => window.location.reload()}
          className="bg-gradient-to-r from-pink-500 to-orange-500 text-white"
        >
          Start Discovering
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Your Favorites</h2>
          <p className="text-gray-600">{favorites.length} propert{favorites.length === 1 ? 'y' : 'ies'} saved</p>
        </div>
        
        {/* View Toggle */}
        <div className="flex bg-gray-100 rounded-lg p-1">
          <Button
            variant={viewMode === 'grid' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setViewMode('grid')}
            className={viewMode === 'grid' ? 'bg-white shadow-sm' : ''}
          >
            <Grid3X3 className="w-4 h-4" />
          </Button>
          <Button
            variant={viewMode === 'list' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setViewMode('list')}
            className={viewMode === 'list' ? 'bg-white shadow-sm' : ''}
          >
            <List className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Properties Grid/List */}
      <div className={
        viewMode === 'grid' 
          ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'
          : 'space-y-4'
      }>
        {favorites.map((property: Property) => (
          <PropertyFavoriteCard
            key={property.id}
            property={property}
            viewMode={viewMode}
            onSelect={setSelectedProperty}
            onRemove={handleRemoveFromFavorites}
          />
        ))}
      </div>

      {/* Property Detail Dialog */}
      {selectedProperty && (
        <PropertyDetailDialog
          property={selectedProperty}
          user={user}
          open={!!selectedProperty}
          onClose={() => setSelectedProperty(null)}
        />
      )}
    </div>
  );
}

interface PropertyFavoriteCardProps {
  property: Property;
  viewMode: 'grid' | 'list';
  onSelect: (property: Property) => void;
  onRemove: (propertyId: string) => void;
}

function PropertyFavoriteCard({ property, viewMode, onSelect, onRemove }: PropertyFavoriteCardProps) {
  const imageUrl = `https://images.unsplash.com/photo-1564013799919-ab600027ffc6?w=400&h=300&fit=crop`;

  if (viewMode === 'list') {
    return (
      <Card className="hover:shadow-lg transition-shadow cursor-pointer">
        <CardContent className="p-0">
          <div className="flex">
            <div className="w-48 h-32 relative overflow-hidden">
              <img
                src={imageUrl}
                alt={property.title}
                className="w-full h-full object-cover"
              />
              <div className="absolute top-2 right-2">
                <Badge className="bg-white/90 text-gray-900 font-bold">
                  ${property.price.toLocaleString()}/mo
                </Badge>
              </div>
            </div>
            
            <div className="flex-1 p-4 space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <h3 
                    className="font-bold text-lg text-gray-900 line-clamp-1 cursor-pointer hover:text-pink-600"
                    onClick={() => onSelect(property)}
                  >
                    {property.title}
                  </h3>
                  <div className="flex items-center text-gray-600 mt-1">
                    <MapPin className="w-4 h-4 mr-1" />
                    <span className="text-sm">{property.city}, {property.country}</span>
                  </div>
                </div>
                
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onRemove(property.id)}
                  className="text-red-500 hover:text-red-700 hover:bg-red-50"
                >
                  <HeartOff className="w-5 h-5" />
                </Button>
              </div>

              <div className="flex items-center space-x-4 text-sm text-gray-600">
                <div className="flex items-center">
                  <Bed className="w-4 h-4 mr-1" />
                  <span>{property.bedrooms} bed</span>
                </div>
                <div className="flex items-center">
                  <Bath className="w-4 h-4 mr-1" />
                  <span>{property.bathrooms} bath</span>
                </div>
                {property.area_sqft && (
                  <div className="flex items-center">
                    <Square className="w-4 h-4 mr-1" />
                    <span>{property.area_sqft} ft²</span>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-1">
                {property.amenities.slice(0, 3).map((amenity: string, index: number) => (
                  <Badge 
                    key={index}
                    variant="secondary" 
                    className="text-xs bg-pink-50 text-pink-700"
                  >
                    {amenity}
                  </Badge>
                ))}
                {property.amenities.length > 3 && (
                  <Badge variant="secondary" className="text-xs bg-gray-50 text-gray-600">
                    +{property.amenities.length - 3} more
                  </Badge>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="hover:shadow-lg transition-shadow cursor-pointer group">
      <CardContent className="p-0">
        <div className="relative">
          <div className="aspect-[4/3] overflow-hidden">
            <img
              src={imageUrl}
              alt={property.title}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            />
          </div>
          
          <div className="absolute top-3 right-3">
            <Badge className="bg-white/90 text-gray-900 font-bold">
              ${property.price.toLocaleString()}/mo
            </Badge>
          </div>

          <Button
            variant="ghost"
            size="sm"
            onClick={(e: React.MouseEvent) => {
              e.stopPropagation();
              onRemove(property.id);
            }}
            className="absolute top-3 left-3 text-red-500 hover:text-red-700 hover:bg-white/90"
          >
            <HeartOff className="w-5 h-5" />
          </Button>
        </div>

        <div className="p-4 space-y-3" onClick={() => onSelect(property)}>
          <div>
            <h3 className="font-bold text-lg text-gray-900 line-clamp-1 hover:text-pink-600">
              {property.title}
            </h3>
            <div className="flex items-center text-gray-600 mt-1">
              <MapPin className="w-4 h-4 mr-1" />
              <span className="text-sm">{property.city}, {property.country}</span>
            </div>
          </div>

          <div className="flex items-center space-x-4 text-sm text-gray-600">
            <div className="flex items-center">
              <Bed className="w-4 h-4 mr-1" />
              <span>{property.bedrooms} bed</span>
            </div>
            <div className="flex items-center">
              <Bath className="w-4 h-4 mr-1" />
              <span>{property.bathrooms} bath</span>
            </div>
            {property.area_sqft && (
              <div className="flex items-center">
                <Square className="w-4 h-4 mr-1" />
                <span>{property.area_sqft} ft²</span>
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-1">
            {property.amenities.slice(0, 2).map((amenity: string, index: number) => (
              <Badge 
                key={index}
                variant="secondary" 
                className="text-xs bg-pink-50 text-pink-700"
              >
                {amenity}
              </Badge>
            ))}
            {property.amenities.length > 2 && (
              <Badge variant="secondary" className="text-xs bg-gray-50 text-gray-600">
                +{property.amenities.length - 2} more
              </Badge>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}