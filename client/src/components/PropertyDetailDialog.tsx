import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { 
  MapPin, 
  Bed, 
  Bath, 
  Square, 
  User, 
  Mail, 
  Phone,
  Send,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { trpc } from '@/utils/trpc';
import { toast } from 'sonner';
import type { User as UserType, Property, CreatePropertyInquiryInput } from '../../../server/src/schema';

interface PropertyDetailDialogProps {
  property: Property;
  user: UserType;
  open: boolean;
  onClose: () => void;
}

export function PropertyDetailDialog({ property, user, open, onClose }: PropertyDetailDialogProps) {
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [showContactForm, setShowContactForm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    message: `Hi! I'm interested in your property "${property.title}". Could you please provide more information?`
  });

  // Demo images for the property
  const images = [
    `https://images.unsplash.com/photo-1564013799919-ab600027ffc6?w=800&h=600&fit=crop`,
    `https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=800&h=600&fit=crop`,
    `https://images.unsplash.com/photo-1572120360610-d971b9d7767c?w=800&h=600&fit=crop`,
    `https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=800&h=600&fit=crop`,
    `https://images.unsplash.com/photo-1484154218962-a197022b5858?w=800&h=600&fit=crop`
  ];

  const nextImage = () => {
    setCurrentImageIndex((prev) => (prev + 1) % images.length);
  };

  const prevImage = () => {
    setCurrentImageIndex((prev) => (prev - 1 + images.length) % images.length);
  };

  const handleSubmitInquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.message.trim()) {
      toast.error('Please enter a message');
      return;
    }

    setIsSubmitting(true);
    try {
      const inquiryData: CreatePropertyInquiryInput = {
        property_id: property.id,
        user_id: user.id,
        user_name: user.name,
        user_email: user.email,
        user_phone: null, // Could be added to user profile later
        message: formData.message.trim()
      };

      await trpc.createPropertyInquiry.mutate(inquiryData);
      toast.success('Inquiry sent successfully! The property owner will contact you soon.');
      setShowContactForm(false);
      setFormData({
        message: `Hi! I'm interested in your property "${property.title}". Could you please provide more information?`
      });
    } catch (error) {
      console.error('Failed to submit inquiry:', error);
      toast.error('Failed to send inquiry. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={() => onClose()}>
      <DialogContent className="max-w-4xl max-h-[90vh] p-0 overflow-hidden">
        <div className="flex flex-col h-full">
          {/* Header */}
          <DialogHeader className="p-6 pb-4">
            <DialogTitle className="text-2xl font-bold text-gray-900">
              {property.title}
            </DialogTitle>
            <div className="flex items-center text-gray-600 mt-2">
              <MapPin className="w-5 h-5 mr-2" />
              <span>{property.location}, {property.city}, {property.country}</span>
            </div>
          </DialogHeader>

          {/* Content */}
          <div className="flex-1 overflow-y-auto">
            <div className="px-6 space-y-6">
              {/* Image Gallery */}
              <div className="relative">
                <div className="aspect-[16/10] overflow-hidden rounded-lg">
                  <img
                    src={images[currentImageIndex]}
                    alt={`${property.title} - Image ${currentImageIndex + 1}`}
                    className="w-full h-full object-cover"
                  />
                </div>
                
                {/* Image Navigation */}
                {images.length > 1 && (
                  <>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={prevImage}
                      className="absolute left-3 top-1/2 transform -translate-y-1/2 bg-white/90 hover:bg-white"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={nextImage}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 bg-white/90 hover:bg-white"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </Button>

                    {/* Image Indicators */}
                    <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex space-x-2">
                      {images.map((_, index) => (
                        <button
                          key={index}
                          onClick={() => setCurrentImageIndex(index)}
                          className={`w-3 h-3 rounded-full transition-all ${
                            index === currentImageIndex ? 'bg-white' : 'bg-white/50'
                          }`}
                        />
                      ))}
                    </div>
                  </>
                )}

                {/* Price Badge */}
                <div className="absolute top-4 right-4">
                  <Badge className="bg-white/95 text-gray-900 font-bold text-xl px-4 py-2">
                    ${property.price.toLocaleString()}/month
                  </Badge>
                </div>
              </div>

              {/* Property Stats */}
              <div className="flex items-center space-x-6 text-lg">
                <div className="flex items-center">
                  <Bed className="w-6 h-6 mr-2 text-gray-600" />
                  <span className="font-semibold">{property.bedrooms}</span>
                  <span className="text-gray-600 ml-1">bed{property.bedrooms > 1 ? 's' : ''}</span>
                </div>
                <div className="flex items-center">
                  <Bath className="w-6 h-6 mr-2 text-gray-600" />
                  <span className="font-semibold">{property.bathrooms}</span>
                  <span className="text-gray-600 ml-1">bath{property.bathrooms > 1 ? 's' : ''}</span>
                </div>
                {property.area_sqft && (
                  <div className="flex items-center">
                    <Square className="w-6 h-6 mr-2 text-gray-600" />
                    <span className="font-semibold">{property.area_sqft}</span>
                    <span className="text-gray-600 ml-1">ft²</span>
                  </div>
                )}
                <div className="flex items-center">
                  <Badge variant="outline" className="text-sm px-3 py-1">
                    {property.property_type.charAt(0).toUpperCase() + property.property_type.slice(1)}
                  </Badge>
                </div>
              </div>

              {/* Description */}
              <div>
                <h3 className="text-lg font-semibold mb-3">Description</h3>
                <p className="text-gray-700 leading-relaxed">{property.description}</p>
              </div>

              {/* Amenities */}
              <div>
                <h3 className="text-lg font-semibold mb-3">Amenities</h3>
                <div className="flex flex-wrap gap-2">
                  {property.amenities.map((amenity: string, index: number) => (
                    <Badge 
                      key={index}
                      variant="secondary" 
                      className="bg-pink-50 text-pink-700 hover:bg-pink-100"
                    >
                      {amenity}
                    </Badge>
                  ))}
                </div>
              </div>

              <Separator />

              {/* Owner Information */}
              <div>
                <h3 className="text-lg font-semibold mb-3">Property Owner</h3>
                <div className="bg-gray-50 rounded-lg p-4 space-y-3">
                  <div className="flex items-center">
                    <User className="w-5 h-5 mr-3 text-gray-600" />
                    <span className="font-medium">{property.owner_name}</span>
                  </div>
                  <div className="flex items-center">
                    <Mail className="w-5 h-5 mr-3 text-gray-600" />
                    <span className="text-gray-700">{property.owner_email}</span>
                  </div>
                  {property.owner_phone && (
                    <div className="flex items-center">
                      <Phone className="w-5 h-5 mr-3 text-gray-600" />
                      <span className="text-gray-700">{property.owner_phone}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Contact Form */}
              {showContactForm ? (
                <div className="bg-gradient-to-r from-pink-50 to-orange-50 rounded-lg p-6">
                  <h3 className="text-lg font-semibold mb-4">Send Inquiry</h3>
                  <form onSubmit={handleSubmitInquiry} className="space-y-4">
                    <div>
                      <Input
                        value={user.name}
                        disabled
                        className="bg-white"
                        placeholder="Your name"
                      />
                    </div>
                    <div>
                      <Input
                        value={user.email}
                        disabled
                        className="bg-white"
                        placeholder="Your email"
                      />
                    </div>
                    <div>
                      <Textarea
                        value={formData.message}
                        onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                          setFormData(prev => ({ ...prev, message: e.target.value }))
                        }
                        placeholder="Your message..."
                        className="bg-white min-h-[120px]"
                        required
                      />
                    </div>
                    <div className="flex space-x-3">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setShowContactForm(false)}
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
                            Sending...
                          </div>
                        ) : (
                          <>
                            <Send className="w-4 h-4 mr-2" />
                            Send Inquiry
                          </>
                        )}
                      </Button>
                    </div>
                  </form>
                </div>
              ) : (
                <Button
                  onClick={() => setShowContactForm(true)}
                  className="w-full bg-gradient-to-r from-pink-500 to-orange-500 text-white text-lg py-6"
                >
                  <Send className="w-5 h-5 mr-2" />
                  Contact Property Owner
                </Button>
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}