import { useState, useEffect, useCallback } from 'react';
import { PropertyCard } from '@/components/PropertyCard';
import { SearchFilters } from '@/components/SearchFilters';
import { Button } from '@/components/ui/button';
import { RefreshCw, Filter } from 'lucide-react';
import { trpc } from '@/utils/trpc';
import { toast } from 'sonner';
import type { User as UserType, Property, PropertySearchFilters } from '../../../server/src/schema';

interface SwipeInterfaceProps {
  user: UserType;
}

export function SwipeInterface({ user }: SwipeInterfaceProps) {
  const [properties, setProperties] = useState<Property[]>([]);
  const [currentPropertyIndex, setCurrentPropertyIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState<PropertySearchFilters>({
    user_id: user.id,
    exclude_interacted: true
  });

  const loadProperties = useCallback(async () => {
    setIsLoading(true);
    try {
      const result = await trpc.getPropertiesForSwipe.query(filters);
      setProperties(result);
      setCurrentPropertyIndex(0);
      
      if (result.length === 0) {
        toast.info('No more properties match your criteria. Try adjusting your filters or reset interactions.');
      }
    } catch (error) {
      console.error('Failed to load properties:', error);
      toast.error('Failed to load properties. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadProperties();
  }, [loadProperties]);

  const handleSwipe = async (action: 'liked' | 'skipped') => {
    const currentProperty = properties[currentPropertyIndex];
    if (!currentProperty) return;

    try {
      // Record the interaction
      await trpc.recordPropertyInteraction.mutate({
        user_id: user.id,
        property_id: currentProperty.id,
        action
      });

      // If liked, also add to favorites
      if (action === 'liked') {
        await trpc.addToFavorites.mutate({
          user_id: user.id,
          property_id: currentProperty.id,
          action: 'liked'
        });
        toast.success('❤️ Added to favorites!');
      }

      // Move to next property
      if (currentPropertyIndex < properties.length - 1) {
        setCurrentPropertyIndex(currentPropertyIndex + 1);
      } else {
        // No more properties, load fresh batch
        loadProperties();
      }
    } catch (error) {
      console.error('Failed to record swipe:', error);
      toast.error('Failed to record your choice. Please try again.');
    }
  };

  const handleResetInteractions = async () => {
    try {
      await trpc.resetUserInteractions.mutate({ user_id: user.id });
      toast.success('Reset complete! All properties are available again.');
      loadProperties();
    } catch (error) {
      console.error('Failed to reset interactions:', error);
      toast.error('Failed to reset interactions. Please try again.');
    }
  };

  const handleFiltersChange = (newFilters: PropertySearchFilters) => {
    setFilters(newFilters);
    setShowFilters(false);
  };

  const currentProperty = properties[currentPropertyIndex];

  return (
    <div className="max-w-md mx-auto space-y-4">
      {/* Header with filters */}
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-800">Discover Homes</h2>
        <div className="flex space-x-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowFilters(!showFilters)}
            className="border-pink-200 hover:bg-pink-50"
          >
            <Filter className="w-4 h-4 mr-1" />
            Filters
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleResetInteractions}
            className="border-orange-200 hover:bg-orange-50"
          >
            <RefreshCw className="w-4 h-4 mr-1" />
            Reset
          </Button>
        </div>
      </div>

      {/* Search Filters */}
      {showFilters && (
        <SearchFilters
          user={user}
          onFiltersChange={handleFiltersChange}
          onClose={() => setShowFilters(false)}
        />
      )}

      {/* Property Card Stack */}
      <div className="relative h-[600px] flex items-center justify-center">
        {isLoading ? (
          <div className="text-center space-y-4">
            <div className="w-8 h-8 border-4 border-pink-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
            <p className="text-gray-600">Loading amazing properties...</p>
          </div>
        ) : properties.length === 0 ? (
          <div className="text-center space-y-4 p-8">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto">
              <RefreshCw className="w-8 h-8 text-gray-400" />
            </div>
            <h3 className="text-xl font-semibold text-gray-700">No Properties Found</h3>
            <p className="text-gray-500 max-w-sm">
              Try adjusting your filters or reset your interactions to see properties you've already viewed.
            </p>
            <Button
              onClick={handleResetInteractions}
              className="bg-gradient-to-r from-pink-500 to-orange-500 text-white"
            >
              Reset Interactions
            </Button>
          </div>
        ) : (
          <>
            {/* Current Property Card */}
            <PropertyCard
              property={currentProperty}
              onSwipe={handleSwipe}
              key={`${currentProperty.id}-${currentPropertyIndex}`}
            />
            
            {/* Next Property Preview (if available) */}
            {properties[currentPropertyIndex + 1] && (
              <div className="absolute inset-0 -z-10 scale-95 opacity-50">
                <PropertyCard
                  property={properties[currentPropertyIndex + 1]}
                  onSwipe={() => {}}
                  isPreview
                />
              </div>
            )}
          </>
        )}
      </div>

      {/* Progress Indicator */}
      {properties.length > 0 && (
        <div className="text-center text-sm text-gray-500">
          {currentPropertyIndex + 1} of {properties.length} properties
        </div>
      )}

      {/* Instructions */}
      {!isLoading && properties.length > 0 && (
        <div className="text-center text-sm text-gray-500 space-y-1">
          <p>👈 Swipe left to skip • Swipe right to favorite 👉</p>
          <p>Or use the buttons below</p>
        </div>
      )}
    </div>
  );
}