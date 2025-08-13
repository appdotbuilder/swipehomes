import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Slider } from '@/components/ui/slider';
import { X, MapPin } from 'lucide-react';
import { trpc } from '@/utils/trpc';
import type { User as UserType, PropertySearchFilters, UserPreferences } from '../../../server/src/schema';

interface SearchFiltersProps {
  user: UserType;
  onFiltersChange: (filters: PropertySearchFilters) => void;
  onClose: () => void;
}

const propertyTypes = ['apartment', 'house', 'condo', 'townhouse', 'villa', 'studio'] as const;
const commonAmenities = [
  'Balcony', 'Sea View', 'Pet Friendly', 'Fully Furnished', 'Near Metro',
  'Swimming Pool', 'Gym', 'Parking', 'Air Conditioning', 'Wifi',
  'Kitchen', 'Garden', 'Elevator', 'Security', 'Laundry'
];

export function SearchFilters({ user, onFiltersChange, onClose }: SearchFiltersProps) {
  const [priceRange, setPriceRange] = useState([500, 5000]);
  const [selectedTypes, setSelectedTypes] = useState<string[]>([]);
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>([]);
  const [bedroomRange, setBedroomRange] = useState([1, 5]);
  const [locationInput, setLocationInput] = useState('');
  const [selectedLocations, setSelectedLocations] = useState<string[]>([]);
  const [userPreferences, setUserPreferences] = useState<UserPreferences | null>(null);

  // Load user preferences on mount
  useEffect(() => {
    const loadPreferences = async () => {
      try {
        const preferences = await trpc.getUserPreferences.query({ user_id: user.id });
        if (preferences) {
          setUserPreferences(preferences);
          // Apply preferences to filters
          if (preferences.min_price !== null && preferences.max_price !== null) {
            setPriceRange([preferences.min_price, preferences.max_price]);
          }
          if (preferences.property_types && preferences.property_types.length > 0) {
            setSelectedTypes(preferences.property_types);
          }
          if (preferences.preferred_amenities && preferences.preferred_amenities.length > 0) {
            setSelectedAmenities(preferences.preferred_amenities);
          }
          if (preferences.min_bedrooms !== null && preferences.max_bedrooms !== null) {
            setBedroomRange([preferences.min_bedrooms, preferences.max_bedrooms]);
          }
          if (preferences.preferred_locations && preferences.preferred_locations.length > 0) {
            setSelectedLocations(preferences.preferred_locations);
          }
        }
      } catch (error) {
        console.error('Failed to load user preferences:', error);
      }
    };
    
    loadPreferences();
  }, [user.id]);

  const togglePropertyType = (type: string) => {
    setSelectedTypes(prev => 
      prev.includes(type) 
        ? prev.filter(t => t !== type)
        : [...prev, type]
    );
  };

  const toggleAmenity = (amenity: string) => {
    setSelectedAmenities(prev => 
      prev.includes(amenity) 
        ? prev.filter(a => a !== amenity)
        : [...prev, amenity]
    );
  };

  const addLocation = () => {
    if (locationInput.trim() && !selectedLocations.includes(locationInput.trim())) {
      setSelectedLocations(prev => [...prev, locationInput.trim()]);
      setLocationInput('');
    }
  };

  const removeLocation = (location: string) => {
    setSelectedLocations(prev => prev.filter(l => l !== location));
  };

  const handleApplyFilters = async () => {
    const filters: PropertySearchFilters = {
      user_id: user.id,
      min_price: priceRange[0] > 500 ? priceRange[0] : null,
      max_price: priceRange[1] < 5000 ? priceRange[1] : null,
      property_types: selectedTypes.length > 0 ? selectedTypes as any[] : undefined,
      amenities: selectedAmenities.length > 0 ? selectedAmenities : undefined,
      min_bedrooms: bedroomRange[0] > 1 ? bedroomRange[0] : null,
      max_bedrooms: bedroomRange[1] < 5 ? bedroomRange[1] : null,
      locations: selectedLocations.length > 0 ? selectedLocations : undefined,
      exclude_interacted: true
    };

    // Save as user preferences
    try {
      await trpc.updateUserPreferences.mutate({
        user_id: user.id,
        min_price: filters.min_price,
        max_price: filters.max_price,
        property_types: filters.property_types || null,
        preferred_amenities: filters.amenities || null,
        min_bedrooms: filters.min_bedrooms,
        max_bedrooms: filters.max_bedrooms,
        preferred_locations: filters.locations || null
      });
    } catch (error) {
      console.error('Failed to save preferences:', error);
    }

    onFiltersChange(filters);
  };

  const handleClearAll = () => {
    setPriceRange([500, 5000]);
    setSelectedTypes([]);
    setSelectedAmenities([]);
    setBedroomRange([1, 5]);
    setSelectedLocations([]);
  };

  return (
    <Card className="mb-6">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
        <CardTitle className="text-lg">Search Filters</CardTitle>
        <Button variant="ghost" size="sm" onClick={onClose}>
          <X className="w-4 h-4" />
        </Button>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Price Range */}
        <div className="space-y-3">
          <Label className="text-sm font-medium">Price Range</Label>
          <Slider
            value={priceRange}
            onValueChange={setPriceRange}
            max={5000}
            min={500}
            step={50}
            className="w-full"
          />
          <div className="flex justify-between text-sm text-gray-600">
            <span>${priceRange[0]}/mo</span>
            <span>${priceRange[1]}/mo</span>
          </div>
        </div>

        {/* Property Types */}
        <div className="space-y-3">
          <Label className="text-sm font-medium">Property Type</Label>
          <div className="flex flex-wrap gap-2">
            {propertyTypes.map((type) => (
              <Button
                key={type}
                variant={selectedTypes.includes(type) ? "default" : "outline"}
                size="sm"
                onClick={() => togglePropertyType(type)}
                className={selectedTypes.includes(type) 
                  ? "bg-gradient-to-r from-pink-500 to-orange-500 text-white" 
                  : "border-pink-200 hover:bg-pink-50"
                }
              >
                {type.charAt(0).toUpperCase() + type.slice(1)}
              </Button>
            ))}
          </div>
        </div>

        {/* Bedrooms */}
        <div className="space-y-3">
          <Label className="text-sm font-medium">Bedrooms</Label>
          <Slider
            value={bedroomRange}
            onValueChange={setBedroomRange}
            max={5}
            min={1}
            step={1}
            className="w-full"
          />
          <div className="flex justify-between text-sm text-gray-600">
            <span>{bedroomRange[0]} bed{bedroomRange[0] > 1 ? 's' : ''}</span>
            <span>{bedroomRange[1]} bed{bedroomRange[1] > 1 ? 's' : ''}</span>
          </div>
        </div>

        {/* Locations */}
        <div className="space-y-3">
          <Label className="text-sm font-medium">Preferred Locations</Label>
          <div className="flex space-x-2">
            <Input
              placeholder="e.g., Downtown, Suburbs"
              value={locationInput}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setLocationInput(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && addLocation()}
              className="flex-1"
            />
            <Button 
              onClick={addLocation}
              size="sm"
              variant="outline"
              className="border-pink-200 hover:bg-pink-50"
            >
              <MapPin className="w-4 h-4" />
            </Button>
          </div>
          {selectedLocations.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {selectedLocations.map((location) => (
                <Badge 
                  key={location} 
                  variant="secondary"
                  className="bg-pink-50 text-pink-700 hover:bg-pink-100 cursor-pointer"
                  onClick={() => removeLocation(location)}
                >
                  {location}
                  <X className="w-3 h-3 ml-1" />
                </Badge>
              ))}
            </div>
          )}
        </div>

        {/* Amenities */}
        <div className="space-y-3">
          <Label className="text-sm font-medium">Desired Amenities</Label>
          <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto">
            {commonAmenities.map((amenity) => (
              <Button
                key={amenity}
                variant={selectedAmenities.includes(amenity) ? "default" : "outline"}
                size="sm"
                onClick={() => toggleAmenity(amenity)}
                className={selectedAmenities.includes(amenity) 
                  ? "bg-gradient-to-r from-pink-500 to-orange-500 text-white" 
                  : "border-pink-200 hover:bg-pink-50 text-xs"
                }
              >
                {amenity}
              </Button>
            ))}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex space-x-3 pt-4">
          <Button 
            variant="outline" 
            onClick={handleClearAll}
            className="flex-1 border-gray-200 hover:bg-gray-50"
          >
            Clear All
          </Button>
          <Button 
            onClick={handleApplyFilters}
            className="flex-1 bg-gradient-to-r from-pink-500 to-orange-500 text-white"
          >
            Apply Filters
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}