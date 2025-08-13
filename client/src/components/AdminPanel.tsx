import { useState, useEffect, useCallback } from 'react';
import { PropertyForm } from '@/components/PropertyForm';
import { InquiriesList } from '@/components/InquiriesList';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { 
  Plus, 
  Edit, 
  Trash2, 
  MapPin, 
  Bed, 
  Bath, 
  Square,
  MessageSquare 
} from 'lucide-react';
import { trpc } from '@/utils/trpc';
import { toast } from 'sonner';
import type { Property, CreatePropertyInput, UpdatePropertyInput } from '../../../server/src/schema';

export function AdminPanel() {
  const [properties, setProperties] = useState<Property[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [editingProperty, setEditingProperty] = useState<Property | null>(null);
  const [showForm, setShowForm] = useState(false);

  const loadProperties = useCallback(async () => {
    setIsLoading(true);
    try {
      const result = await trpc.getAllProperties.query();
      setProperties(result);
    } catch (error) {
      console.error('Failed to load properties:', error);
      toast.error('Failed to load properties. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProperties();
  }, [loadProperties]);

  const handleCreateProperty = async (data: CreatePropertyInput) => {
    try {
      const newProperty = await trpc.createProperty.mutate(data);
      setProperties((prev: Property[]) => [newProperty, ...prev]);
      setShowForm(false);
      toast.success('Property created successfully!');
    } catch (error) {
      console.error('Failed to create property:', error);
      toast.error('Failed to create property. Please try again.');
      throw error;
    }
  };

  const handleUpdateProperty = async (data: UpdatePropertyInput) => {
    try {
      const updatedProperty = await trpc.updateProperty.mutate(data);
      if (updatedProperty) {
        setProperties((prev: Property[]) => 
          prev.map((p: Property) => p.id === updatedProperty.id ? updatedProperty : p)
        );
        setEditingProperty(null);
        toast.success('Property updated successfully!');
      } else {
        toast.error('Failed to update property - property not found.');
      }
    } catch (error) {
      console.error('Failed to update property:', error);
      toast.error('Failed to update property. Please try again.');
      throw error;
    }
  };

  const handleDeleteProperty = async (propertyId: string) => {
    try {
      await trpc.deleteProperty.mutate({ property_id: propertyId });
      setProperties((prev: Property[]) => prev.filter(p => p.id !== propertyId));
      toast.success('Property deleted successfully!');
    } catch (error) {
      console.error('Failed to delete property:', error);
      toast.error('Failed to delete property. Please try again.');
    }
  };

  const handleEditProperty = (property: Property) => {
    setEditingProperty(property);
    setShowForm(true);
  };

  const handleCloseForm = () => {
    setShowForm(false);
    setEditingProperty(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Admin Panel</h2>
          <p className="text-gray-600">Manage properties and view inquiries</p>
        </div>
        <Button
          onClick={() => setShowForm(true)}
          className="bg-gradient-to-r from-pink-500 to-orange-500 text-white"
        >
          <Plus className="w-4 h-4 mr-2" />
          Add Property
        </Button>
      </div>

      <Tabs defaultValue="properties" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="properties">Properties</TabsTrigger>
          <TabsTrigger value="inquiries">Inquiries</TabsTrigger>
        </TabsList>
        
        <TabsContent value="properties" className="space-y-4">
          {/* Property Form Dialog */}
          {showForm && (
            <Card>
              <CardHeader>
                <CardTitle>
                  {editingProperty ? 'Edit Property' : 'Add New Property'}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <PropertyForm
                  property={editingProperty}
                  onSubmit={editingProperty ? 
                    (data) => handleUpdateProperty(data as UpdatePropertyInput) : 
                    (data) => handleCreateProperty(data as CreatePropertyInput)
                  }
                  onCancel={handleCloseForm}
                />
              </CardContent>
            </Card>
          )}

          {/* Properties List */}
          {isLoading ? (
            <div className="text-center py-12">
              <div className="w-8 h-8 border-4 border-pink-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
              <p className="text-gray-600">Loading properties...</p>
            </div>
          ) : properties.length === 0 ? (
            <div className="text-center py-12 space-y-4">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto">
                <Plus className="w-8 h-8 text-gray-400" />
              </div>
              <h3 className="text-xl font-semibold text-gray-700">No Properties Yet</h3>
              <p className="text-gray-500">Create your first property listing to get started.</p>
              <Button
                onClick={() => setShowForm(true)}
                className="bg-gradient-to-r from-pink-500 to-orange-500 text-white"
              >
                Add Your First Property
              </Button>
            </div>
          ) : (
            <div className="grid gap-6">
              {properties.map((property: Property) => (
                <PropertyCard
                  key={property.id}
                  property={property}
                  onEdit={handleEditProperty}
                  onDelete={handleDeleteProperty}
                />
              ))}
            </div>
          )}
        </TabsContent>
        
        <TabsContent value="inquiries">
          <InquiriesList />
        </TabsContent>
      </Tabs>
    </div>
  );
}

interface PropertyCardProps {
  property: Property;
  onEdit: (property: Property) => void;
  onDelete: (propertyId: string) => void;
}

function PropertyCard({ property, onEdit, onDelete }: PropertyCardProps) {
  const imageUrl = `https://images.unsplash.com/photo-1564013799919-ab600027ffc6?w=400&h=300&fit=crop`;

  return (
    <Card className="overflow-hidden">
      <CardContent className="p-0">
        <div className="flex">
          <div className="w-64 h-48 relative">
            <img
              src={imageUrl}
              alt={property.title}
              className="w-full h-full object-cover"
            />
            <div className="absolute top-3 right-3">
              <Badge 
                variant={property.is_active ? "default" : "secondary"}
                className={property.is_active 
                  ? "bg-green-500 hover:bg-green-600" 
                  : "bg-gray-500 hover:bg-gray-600"
                }
              >
                {property.is_active ? 'Active' : 'Inactive'}
              </Badge>
            </div>
          </div>
          
          <div className="flex-1 p-6 space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-xl font-bold text-gray-900 line-clamp-1">
                  {property.title}
                </h3>
                <div className="flex items-center text-gray-600 mt-1">
                  <MapPin className="w-4 h-4 mr-1" />
                  <span className="text-sm">{property.location}, {property.city}</span>
                </div>
                <div className="text-2xl font-bold text-pink-600 mt-2">
                  ${property.price.toLocaleString()}/month
                </div>
              </div>
              
              <div className="flex space-x-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onEdit(property)}
                  className="border-blue-200 hover:bg-blue-50"
                >
                  <Edit className="w-4 h-4" />
                </Button>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      variant="outline"
                      size="sm"
                      className="border-red-200 hover:bg-red-50 text-red-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Delete Property</AlertDialogTitle>
                      <AlertDialogDescription>
                        Are you sure you want to delete this property? This action cannot be undone.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={() => onDelete(property.id)}
                        className="bg-red-500 hover:bg-red-600"
                      >
                        Delete
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </div>

            <div className="flex items-center space-x-6 text-sm text-gray-600">
              <div className="flex items-center">
                <Bed className="w-4 h-4 mr-1" />
                <span>{property.bedrooms} bed{property.bedrooms > 1 ? 's' : ''}</span>
              </div>
              <div className="flex items-center">
                <Bath className="w-4 h-4 mr-1" />
                <span>{property.bathrooms} bath{property.bathrooms > 1 ? 's' : ''}</span>
              </div>
              {property.area_sqft && (
                <div className="flex items-center">
                  <Square className="w-4 h-4 mr-1" />
                  <span>{property.area_sqft} ft²</span>
                </div>
              )}
              <Badge variant="outline" className="text-xs">
                {property.property_type}
              </Badge>
            </div>

            <p className="text-gray-700 text-sm line-clamp-2">
              {property.description}
            </p>

            <div className="flex flex-wrap gap-1">
              {property.amenities.slice(0, 4).map((amenity: string, index: number) => (
                <Badge 
                  key={index}
                  variant="secondary" 
                  className="text-xs bg-pink-50 text-pink-700"
                >
                  {amenity}
                </Badge>
              ))}
              {property.amenities.length > 4 && (
                <Badge variant="secondary" className="text-xs bg-gray-50 text-gray-600">
                  +{property.amenities.length - 4} more
                </Badge>
              )}
            </div>

            <div className="flex items-center justify-between text-xs text-gray-500">
              <span>Owner: {property.owner_name}</span>
              <span>Created: {property.created_at.toLocaleDateString()}</span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}