import { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Heart, X, MapPin, Bed, Bath, Square } from 'lucide-react';
import type { Property } from '../../../server/src/schema';

interface PropertyCardProps {
  property: Property;
  onSwipe: (action: 'liked' | 'skipped') => void;
  isPreview?: boolean;
}

export function PropertyCard({ property, onSwipe, isPreview = false }: PropertyCardProps) {
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState(0);
  const cardRef = useRef<HTMLDivElement>(null);
  const startX = useRef(0);
  const currentX = useRef(0);

  // For demo purposes, we'll use placeholder images
  const images = [
    `https://images.unsplash.com/photo-1564013799919-ab600027ffc6?w=500&h=400&fit=crop`,
    `https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=500&h=400&fit=crop`,
    `https://images.unsplash.com/photo-1572120360610-d971b9d7767c?w=500&h=400&fit=crop`
  ];

  const handleMouseDown = (e: React.MouseEvent) => {
    if (isPreview) return;
    setIsDragging(true);
    startX.current = e.clientX;
    currentX.current = e.clientX;
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging || isPreview) return;
    currentX.current = e.clientX;
    const offset = currentX.current - startX.current;
    setDragOffset(offset);
  };

  const handleMouseUp = () => {
    if (!isDragging || isPreview) return;
    const threshold = 100;
    
    if (Math.abs(dragOffset) > threshold) {
      const action = dragOffset > 0 ? 'liked' : 'skipped';
      onSwipe(action);
    }
    
    setIsDragging(false);
    setDragOffset(0);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (isPreview) return;
    setIsDragging(true);
    startX.current = e.touches[0].clientX;
    currentX.current = e.touches[0].clientX;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging || isPreview) return;
    currentX.current = e.touches[0].clientX;
    const offset = currentX.current - startX.current;
    setDragOffset(offset);
  };

  const handleTouchEnd = () => {
    if (!isDragging || isPreview) return;
    const threshold = 100;
    
    if (Math.abs(dragOffset) > threshold) {
      const action = dragOffset > 0 ? 'liked' : 'skipped';
      onSwipe(action);
    }
    
    setIsDragging(false);
    setDragOffset(0);
  };

  const handleImageClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const width = rect.width;
    
    if (clickX > width / 2) {
      // Clicked right side - next image
      setCurrentImageIndex((prev) => (prev + 1) % images.length);
    } else {
      // Clicked left side - previous image
      setCurrentImageIndex((prev) => (prev - 1 + images.length) % images.length);
    }
  };

  const cardStyle = {
    transform: `translateX(${dragOffset}px) rotate(${dragOffset * 0.1}deg)`,
    opacity: Math.max(0.7, 1 - Math.abs(dragOffset) / 300),
    transition: isDragging ? 'none' : 'transform 0.3s ease-out, opacity 0.3s ease-out'
  };

  const overlayOpacity = Math.min(0.8, Math.abs(dragOffset) / 150);

  return (
    <Card 
      ref={cardRef}
      className="absolute inset-0 w-full h-full overflow-hidden cursor-grab active:cursor-grabbing select-none shadow-2xl"
      style={cardStyle}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      <CardContent className="p-0 h-full relative">
        {/* Image Gallery */}
        <div 
          className="relative h-2/3 overflow-hidden cursor-pointer"
          onClick={handleImageClick}
        >
          <img
            src={images[currentImageIndex]}
            alt={property.title}
            className="w-full h-full object-cover"
            draggable={false}
          />
          
          {/* Image Indicators */}
          <div className="absolute top-4 left-1/2 transform -translate-x-1/2 flex space-x-1">
            {images.map((_, index) => (
              <div
                key={index}
                className={`w-2 h-2 rounded-full ${
                  index === currentImageIndex ? 'bg-white' : 'bg-white/50'
                }`}
              />
            ))}
          </div>

          {/* Price Tag */}
          <div className="absolute top-4 right-4">
            <Badge className="bg-white/90 text-gray-900 font-bold text-lg px-3 py-1">
              ${property.price.toLocaleString()}/mo
            </Badge>
          </div>

          {/* Swipe Overlays */}
          {dragOffset > 50 && (
            <div 
              className="absolute inset-0 bg-green-500 flex items-center justify-center"
              style={{ opacity: overlayOpacity }}
            >
              <div className="text-white text-4xl font-bold flex items-center">
                <Heart className="w-12 h-12 mr-4 fill-current" />
                LIKE
              </div>
            </div>
          )}
          
          {dragOffset < -50 && (
            <div 
              className="absolute inset-0 bg-red-500 flex items-center justify-center"
              style={{ opacity: overlayOpacity }}
            >
              <div className="text-white text-4xl font-bold flex items-center">
                <X className="w-12 h-12 mr-4" />
                PASS
              </div>
            </div>
          )}
        </div>

        {/* Property Details */}
        <div className="h-1/3 p-6 space-y-4">
          <div>
            <h3 className="text-xl font-bold text-gray-900 line-clamp-1">
              {property.title}
            </h3>
            <div className="flex items-center text-gray-600 mt-1">
              <MapPin className="w-4 h-4 mr-1" />
              <span className="text-sm">{property.city}, {property.country}</span>
            </div>
          </div>

          {/* Property Stats */}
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

          {/* Amenities */}
          <div className="flex flex-wrap gap-1">
            {property.amenities.slice(0, 3).map((amenity: string, index: number) => (
              <Badge 
                key={index}
                variant="secondary" 
                className="text-xs bg-pink-50 text-pink-700 hover:bg-pink-100"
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

          {/* Action Buttons (only show when not preview) */}
          {!isPreview && (
            <div className="flex space-x-4 pt-2">
              <Button
                variant="outline"
                size="lg"
                onClick={(e: React.MouseEvent) => {
                  e.stopPropagation();
                  onSwipe('skipped');
                }}
                className="flex-1 border-2 border-red-200 hover:bg-red-50 hover:border-red-300"
              >
                <X className="w-5 h-5 mr-2 text-red-500" />
                Pass
              </Button>
              <Button
                size="lg"
                onClick={(e: React.MouseEvent) => {
                  e.stopPropagation();
                  onSwipe('liked');
                }}
                className="flex-1 bg-gradient-to-r from-pink-500 to-red-500 hover:from-pink-600 hover:to-red-600 text-white"
              >
                <Heart className="w-5 h-5 mr-2" />
                Like
              </Button>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}