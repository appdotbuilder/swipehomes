import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { MessageSquare, Mail, Phone, User, Home, Calendar, MapPin } from 'lucide-react';
import { trpc } from '@/utils/trpc';
import { toast } from 'sonner';
import type { PropertyInquiry } from '../../../server/src/schema';

export function InquiriesList() {
  const [inquiries, setInquiries] = useState<PropertyInquiry[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadInquiries = useCallback(async () => {
    setIsLoading(true);
    try {
      const result = await trpc.getAllInquiries.query();
      setInquiries(result);
    } catch (error) {
      console.error('Failed to load inquiries:', error);
      toast.error('Failed to load inquiries. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInquiries();
  }, [loadInquiries]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'responded':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'closed':
        return 'bg-gray-100 text-gray-800 border-gray-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(new Date(date));
  };

  if (isLoading) {
    return (
      <div className="text-center py-12">
        <div className="w-8 h-8 border-4 border-pink-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
        <p className="text-gray-600">Loading inquiries...</p>
      </div>
    );
  }

  if (inquiries.length === 0) {
    return (
      <div className="text-center py-12 space-y-4">
        <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto">
          <MessageSquare className="w-8 h-8 text-gray-400" />
        </div>
        <h3 className="text-xl font-semibold text-gray-700">No Inquiries Yet</h3>
        <p className="text-gray-500 max-w-md mx-auto">
          When users contact property owners through the platform, their inquiries will appear here.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-gray-900">
              {inquiries.length}
            </div>
            <div className="text-sm text-gray-600">Total Inquiries</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-yellow-600">
              {inquiries.filter(i => i.status === 'pending').length}
            </div>
            <div className="text-sm text-gray-600">Pending</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-blue-600">
              {inquiries.filter(i => i.status === 'responded').length}
            </div>
            <div className="text-sm text-gray-600">Responded</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-gray-600">
              {inquiries.filter(i => i.status === 'closed').length}
            </div>
            <div className="text-sm text-gray-600">Closed</div>
          </CardContent>
        </Card>
      </div>

      {/* Inquiries List */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold text-gray-800">Recent Inquiries</h3>
        
        {inquiries.map((inquiry: PropertyInquiry) => (
          <InquiryCard key={inquiry.id} inquiry={inquiry} />
        ))}
      </div>
    </div>
  );
}

interface InquiryCardProps {
  inquiry: PropertyInquiry;
}

function InquiryCard({ inquiry }: InquiryCardProps) {
  const [propertyDetails, setPropertyDetails] = useState<any>(null);
  const [isLoadingProperty, setIsLoadingProperty] = useState(false);

  // Load property details
  useEffect(() => {
    const loadProperty = async () => {
      setIsLoadingProperty(true);
      try {
        const property = await trpc.getProperty.query({ property_id: inquiry.property_id });
        setPropertyDetails(property);
      } catch (error) {
        console.error('Failed to load property details:', error);
      } finally {
        setIsLoadingProperty(false);
      }
    };

    loadProperty();
  }, [inquiry.property_id]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'responded':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'closed':
        return 'bg-gray-100 text-gray-800 border-gray-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(new Date(date));
  };

  const handleContactUser = (email: string, phone?: string) => {
    if (phone) {
      window.open(`tel:${phone}`);
    } else {
      window.open(`mailto:${email}`);
    }
  };

  return (
    <Card className="overflow-hidden">
      <CardContent className="p-6">
        <div className="space-y-4">
          {/* Header */}
          <div className="flex items-start justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-br from-pink-100 to-orange-100 rounded-full flex items-center justify-center">
                <User className="w-5 h-5 text-pink-600" />
              </div>
              <div>
                <h4 className="font-semibold text-gray-900">{inquiry.user_name}</h4>
                <p className="text-sm text-gray-600">{inquiry.user_email}</p>
              </div>
            </div>
            
            <div className="flex items-center space-x-2">
              <Badge className={`border ${getStatusColor(inquiry.status)}`}>
                {inquiry.status.charAt(0).toUpperCase() + inquiry.status.slice(1)}
              </Badge>
              <div className="text-xs text-gray-500 flex items-center">
                <Calendar className="w-3 h-3 mr-1" />
                {formatDate(inquiry.created_at)}
              </div>
            </div>
          </div>

          {/* Property Info */}
          {isLoadingProperty ? (
            <div className="bg-gray-50 rounded-lg p-4">
              <div className="flex items-center space-x-2">
                <div className="w-4 h-4 border-2 border-gray-300 border-t-transparent rounded-full animate-spin"></div>
                <span className="text-sm text-gray-600">Loading property details...</span>
              </div>
            </div>
          ) : propertyDetails ? (
            <div className="bg-gray-50 rounded-lg p-4 space-y-2">
              <div className="flex items-center space-x-2">
                <Home className="w-4 h-4 text-gray-600" />
                <span className="font-medium text-gray-900">{propertyDetails.title}</span>
                <Badge variant="outline" className="text-xs">
                  ${propertyDetails.price.toLocaleString()}/mo
                </Badge>
              </div>
              <div className="flex items-center space-x-2 text-sm text-gray-600">
                <MapPin className="w-3 h-3" />
                <span>{propertyDetails.city}, {propertyDetails.country}</span>
              </div>
            </div>
          ) : (
            <div className="bg-red-50 rounded-lg p-4">
              <p className="text-sm text-red-600">Failed to load property details</p>
            </div>
          )}

          {/* Message */}
          <div className="bg-white border border-gray-200 rounded-lg p-4">
            <div className="flex items-start space-x-2">
              <MessageSquare className="w-4 h-4 text-gray-600 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm text-gray-900 leading-relaxed">
                  {inquiry.message}
                </p>
              </div>
            </div>
          </div>

          <Separator />

          {/* Actions */}
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4 text-sm text-gray-600">
              <div className="flex items-center">
                <Mail className="w-4 h-4 mr-1" />
                <span>{inquiry.user_email}</span>
              </div>
              {inquiry.user_phone && (
                <div className="flex items-center">
                  <Phone className="w-4 h-4 mr-1" />
                  <span>{inquiry.user_phone}</span>
                </div>
              )}
            </div>
            
            <div className="flex space-x-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleContactUser(inquiry.user_email, inquiry.user_phone || undefined)}
                className="border-pink-200 hover:bg-pink-50"
              >
                <Mail className="w-4 h-4 mr-1" />
                Contact
              </Button>
              {inquiry.user_phone && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => window.open(`tel:${inquiry.user_phone}`)}
                  className="border-green-200 hover:bg-green-50 text-green-700"
                >
                  <Phone className="w-4 h-4 mr-1" />
                  Call
                </Button>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}