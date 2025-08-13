import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { X, Plus } from 'lucide-react';
import type { Property, CreatePropertyInput, UpdatePropertyInput } from '../../../server/src/schema';

interface PropertyFormProps {
  property?: Property | null;
  onSubmit: (data: CreatePropertyInput | UpdatePropertyInput) => Promise<void>;
  onCancel: () => void;
}

const propertyTypes = ['apartment', 'house', 'condo', 'townhouse', 'villa', 'studio'] as const;

const commonAmenities = [
  'Balcony', 'Sea View', 'Pet Friendly', 'Fully Furnished', 'Near Metro',
  'Swimming Pool', 'Gym', 'Parking', 'Air Conditioning', 'Wifi',
  'Kitchen', 'Garden', 'Elevator', 'Security', 'Laundry',
  'Dishwasher', 'Washer/Dryer', 'Fireplace', 'Hardwood Floors', 'Cable TV'
];

export function PropertyForm({ property, onSubmit, onCancel }: PropertyFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [customAmenity, setCustomAmenity] = useState('');
  const [formData, setFormData] = useState({
    title: property?.title || '',
    description: property?.description || '',
    price: property?.price || 0,
    location: property?.location || '',
    city: property?.city || '',
    country: property?.country || '',
    latitude: property?.latitude || null,
    longitude: property?.longitude || null,
    property_type: property?.property_type || 'apartment',
    bedrooms: property?.bedrooms || 1,
    bathrooms: property?.bathrooms || 1,
    area_sqft: property?.area_sqft || null,
    amenities: property?.amenities || [],
    owner_name: property?.owner_name || '',
    owner_email: property?.owner_email || '',
    owner_phone: property?.owner_phone || null,
    is_active: property?.is_active ?? true
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    try {
      if (property) {
        // Update existing property
        const updateData: UpdatePropertyInput = {
          id: property.id,
          title: formData.title || undefined,
          description: formData.description || undefined,
          price: formData.price || undefined,
          location: formData.location || undefined,
          city: formData.city || undefined,
          country: formData.country || undefined,
          latitude: formData.latitude || undefined,
          longitude: formData.longitude || undefined,
          property_type: formData.property_type || undefined,
          bedrooms: formData.bedrooms || undefined,
          bathrooms: formData.bathrooms || undefined,
          area_sqft: formData.area_sqft || undefined,
          amenities: formData.amenities || undefined,
          owner_name: formData.owner_name || undefined,
          owner_email: formData.owner_email || undefined,
          owner_phone: formData.owner_phone || undefined,
          is_active: formData.is_active
        };
        await onSubmit(updateData);
      } else {
        // Create new property
        const createData: CreatePropertyInput = {
          title: formData.title,
          description: formData.description,
          price: formData.price,
          location: formData.location,
          city: formData.city,
          country: formData.country,
          latitude: formData.latitude,
          longitude: formData.longitude,
          property_type: formData.property_type as any,
          bedrooms: formData.bedrooms,
          bathrooms: formData.bathrooms,
          area_sqft: formData.area_sqft,
          amenities: formData.amenities,
          owner_name: formData.owner_name,
          owner_email: formData.owner_email,
          owner_phone: formData.owner_phone
        };
        await onSubmit(createData);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const addAmenity = (amenity: string) => {
    if (!formData.amenities.includes(amenity)) {
      setFormData(prev => ({
        ...prev,
        amenities: [...prev.amenities, amenity]
      }));
    }
  };

  const removeAmenity = (amenity: string) => {
    setFormData(prev => ({
      ...prev,
      amenities: prev.amenities.filter(a => a !== amenity)
    }));
  };

  const addCustomAmenity = () => {
    if (customAmenity.trim() && !formData.amenities.includes(customAmenity.trim())) {
      addAmenity(customAmenity.trim());
      setCustomAmenity('');
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Basic Information */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="title">Property Title *</Label>
          <Input
            id="title"
            value={formData.title}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
              setFormData(prev => ({ ...prev, title: e.target.value }))
            }
            placeholder="Beautiful 2BR apartment with ocean view"
            required
          />
        </div>
        
        <div className="space-y-2">
          <Label htmlFor="price">Monthly Rent ($) *</Label>
          <Input
            id="price"
            type="number"
            value={formData.price || ''}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
              setFormData(prev => ({ ...prev, price: parseFloat(e.target.value) || 0 }))
            }
            placeholder="2500"
            min="0"
            step="50"
            required
          />
        </div>
      </div>

      {/* Description */}
      <div className="space-y-2">
        <Label htmlFor="description">Description *</Label>
        <Textarea
          id="description"
          value={formData.description}
          onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
            setFormData(prev => ({ ...prev, description: e.target.value }))
          }
          placeholder="Describe the property, its features, and what makes it special..."
          className="min-h-[100px]"
          required
        />
      </div>

      {/* Location */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="space-y-2">
          <Label htmlFor="location">Street Address *</Label>
          <Input
            id="location"
            value={formData.location}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
              setFormData(prev => ({ ...prev, location: e.target.value }))
            }
            placeholder="123 Main Street"
            required
          />
        </div>
        
        <div className="space-y-2">
          <Label htmlFor="city">City *</Label>
          <Input
            id="city"
            value={formData.city}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
              setFormData(prev => ({ ...prev, city: e.target.value }))
            }
            placeholder="New York"
            required
          />
        </div>
        
        <div className="space-y-2">
          <Label htmlFor="country">Country *</Label>
          <Input
            id="country"
            value={formData.country}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
              setFormData(prev => ({ ...prev, country: e.target.value }))
            }
            placeholder="USA"
            required
          />
        </div>
      </div>

      {/* Property Details */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="space-y-2">
          <Label htmlFor="property_type">Property Type *</Label>
          <Select
            value={formData.property_type}
            onValueChange={(value: string) =>
              setFormData(prev => ({ ...prev, property_type: value as any }))
            }
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {propertyTypes.map((type) => (
                <SelectItem key={type} value={type}>
                  {type.charAt(0).toUpperCase() + type.slice(1)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        
        <div className="space-y-2">
          <Label htmlFor="bedrooms">Bedrooms *</Label>
          <Input
            id="bedrooms"
            type="number"
            value={formData.bedrooms}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
              setFormData(prev => ({ ...prev, bedrooms: parseInt(e.target.value) || 1 }))
            }
            min="0"
            max="10"
            required
          />
        </div>
        
        <div className="space-y-2">
          <Label htmlFor="bathrooms">Bathrooms *</Label>
          <Input
            id="bathrooms"
            type="number"
            value={formData.bathrooms}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
              setFormData(prev => ({ ...prev, bathrooms: parseInt(e.target.value) || 1 }))
            }
            min="0"
            max="10"
            step="0.5"
            required
          />
        </div>
        
        <div className="space-y-2">
          <Label htmlFor="area_sqft">Area (sq ft)</Label>
          <Input
            id="area_sqft"
            type="number"
            value={formData.area_sqft || ''}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
              setFormData(prev => ({ ...prev, area_sqft: parseInt(e.target.value) || null }))
            }
            placeholder="1200"
            min="0"
          />
        </div>
      </div>

      {/* Coordinates (Optional) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="latitude">Latitude (Optional)</Label>
          <Input
            id="latitude"
            type="number"
            value={formData.latitude || ''}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
              setFormData(prev => ({ ...prev, latitude: parseFloat(e.target.value) || null }))
            }
            placeholder="40.7128"
            step="any"
          />
        </div>
        
        <div className="space-y-2">
          <Label htmlFor="longitude">Longitude (Optional)</Label>
          <Input
            id="longitude"
            type="number"
            value={formData.longitude || ''}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
              setFormData(prev => ({ ...prev, longitude: parseFloat(e.target.value) || null }))
            }
            placeholder="-74.0060"
            step="any"
          />
        </div>
      </div>

      {/* Amenities */}
      <div className="space-y-4">
        <Label>Amenities</Label>
        
        {/* Common Amenities */}
        <div className="space-y-3">
          <div className="text-sm text-gray-600">Common Amenities:</div>
          <div className="flex flex-wrap gap-2">
            {commonAmenities.map((amenity) => (
              <Button
                key={amenity}
                type="button"
                variant={formData.amenities.includes(amenity) ? "default" : "outline"}
                size="sm"
                onClick={() => {
                  if (formData.amenities.includes(amenity)) {
                    removeAmenity(amenity);
                  } else {
                    addAmenity(amenity);
                  }
                }}
                className={formData.amenities.includes(amenity) 
                  ? "bg-gradient-to-r from-pink-500 to-orange-500 text-white" 
                  : "border-pink-200 hover:bg-pink-50 text-xs"
                }
              >
                {amenity}
              </Button>
            ))}
          </div>
        </div>

        {/* Custom Amenity Input */}
        <div className="space-y-2">
          <div className="text-sm text-gray-600">Add Custom Amenity:</div>
          <div className="flex space-x-2">
            <Input
              placeholder="Enter custom amenity..."
              value={customAmenity}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setCustomAmenity(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addCustomAmenity())}
            />
            <Button 
              type="button" 
              onClick={addCustomAmenity}
              variant="outline"
              size="sm"
            >
              <Plus className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Selected Amenities */}
        {formData.amenities.length > 0 && (
          <div className="space-y-2">
            <div className="text-sm text-gray-600">Selected Amenities:</div>
            <div className="flex flex-wrap gap-2">
              {formData.amenities.map((amenity: string) => (
                <Badge 
                  key={amenity}
                  variant="secondary" 
                  className="bg-pink-50 text-pink-700 hover:bg-pink-100 cursor-pointer"
                  onClick={() => removeAmenity(amenity)}
                >
                  {amenity}
                  <X className="w-3 h-3 ml-1" />
                </Badge>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Owner Information */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="space-y-2">
          <Label htmlFor="owner_name">Owner Name *</Label>
          <Input
            id="owner_name"
            value={formData.owner_name}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
              setFormData(prev => ({ ...prev, owner_name: e.target.value }))
            }
            placeholder="John Doe"
            required
          />
        </div>
        
        <div className="space-y-2">
          <Label htmlFor="owner_email">Owner Email *</Label>
          <Input
            id="owner_email"
            type="email"
            value={formData.owner_email}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
              setFormData(prev => ({ ...prev, owner_email: e.target.value }))
            }
            placeholder="owner@example.com"
            required
          />
        </div>
        
        <div className="space-y-2">
          <Label htmlFor="owner_phone">Owner Phone</Label>
          <Input
            id="owner_phone"
            value={formData.owner_phone || ''}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
              setFormData(prev => ({ ...prev, owner_phone: e.target.value || null }))
            }
            placeholder="+1 (555) 123-4567"
          />
        </div>
      </div>

      {/* Active Status (for editing) */}
      {property && (
        <div className="flex items-center space-x-2">
          <Switch
            id="is_active"
            checked={formData.is_active}
            onCheckedChange={(checked: boolean) =>
              setFormData(prev => ({ ...prev, is_active: checked }))
            }
          />
          <Label htmlFor="is_active">Property is active</Label>
        </div>
      )}

      {/* Form Actions */}
      <div className="flex space-x-4 pt-6">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          className="flex-1"
        >
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={isSubmitting}
          className="flex-1 bg-gradient-to-r from-pink-500 to-orange-500 text-white"
        >
          {isSubmitting ? (
            <div className="flex items-center">
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
              {property ? 'Updating...' : 'Creating...'}
            </div>
          ) : (
            property ? 'Update Property' : 'Create Property'
          )}
        </Button>
      </div>
    </form>
  );
}