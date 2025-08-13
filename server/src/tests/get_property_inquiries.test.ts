import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, propertiesTable, propertyInquiriesTable } from '../db/schema';
import { type GetPropertyInput } from '../schema';
import { getPropertyInquiries } from '../handlers/get_property_inquiries';

// Test data
const testUser = {
  id: 'user-123',
  email: 'test@example.com',
  name: 'Test User',
  profile_picture_url: null,
  auth_provider: 'email' as const,
  auth_provider_id: 'auth-123'
};

const testProperty = {
  id: 'property-123',
  title: 'Test Property',
  description: 'A beautiful test property',
  price: '1500.00', // stored as string in DB
  location: '123 Test St',
  city: 'Test City',
  country: 'Test Country',
  latitude: null,
  longitude: null,
  property_type: 'apartment' as const,
  bedrooms: 2,
  bathrooms: 1,
  area_sqft: '800.00', // stored as string in DB
  amenities: ['wifi', 'parking'],
  owner_name: 'Property Owner',
  owner_email: 'owner@example.com',
  owner_phone: '+1234567890',
  is_active: true
};

const testInquiry1 = {
  id: 'inquiry-1',
  property_id: 'property-123',
  user_id: 'user-123',
  user_name: 'Test User',
  user_email: 'test@example.com',
  user_phone: '+1234567890',
  message: 'I am interested in this property',
  status: 'pending' as const
};

const testInquiry2 = {
  id: 'inquiry-2',
  property_id: 'property-123',
  user_id: 'user-123',
  user_name: 'Test User',
  user_email: 'test@example.com',
  user_phone: null,
  message: 'Can I schedule a viewing?',
  status: 'responded' as const
};

const testProperty2 = {
  id: 'different-property-456',
  title: 'Different Test Property',
  description: 'Another test property',
  price: '2000.00', // stored as string in DB
  location: '456 Other St',
  city: 'Other City',
  country: 'Test Country',
  latitude: null,
  longitude: null,
  property_type: 'house' as const,
  bedrooms: 3,
  bathrooms: 2,
  area_sqft: '1200.00', // stored as string in DB
  amenities: ['garden', 'garage'],
  owner_name: 'Other Owner',
  owner_email: 'other@example.com',
  owner_phone: '+9876543210',
  is_active: true
};

const testInquiry3 = {
  id: 'inquiry-3',
  property_id: 'different-property-456',
  user_id: 'user-123',
  user_name: 'Test User',
  user_email: 'test@example.com',
  user_phone: null,
  message: 'Different property inquiry',
  status: 'pending' as const
};

const testInput: GetPropertyInput = {
  property_id: 'property-123'
};

describe('getPropertyInquiries', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return all inquiries for a specific property', async () => {
    // Create prerequisite data
    await db.insert(usersTable).values(testUser).execute();
    await db.insert(propertiesTable).values([testProperty, testProperty2]).execute();
    await db.insert(propertyInquiriesTable).values([
      testInquiry1,
      testInquiry2,
      testInquiry3 // This one is for a different property
    ]).execute();

    const result = await getPropertyInquiries(testInput);

    // Should return only inquiries for the specified property
    expect(result).toHaveLength(2);
    
    // Verify the inquiries are for the correct property
    result.forEach(inquiry => {
      expect(inquiry.property_id).toEqual('property-123');
    });

    // Verify inquiry details
    const inquiryIds = result.map(inquiry => inquiry.id);
    expect(inquiryIds).toContain('inquiry-1');
    expect(inquiryIds).toContain('inquiry-2');
    expect(inquiryIds).not.toContain('inquiry-3'); // Different property
  });

  it('should return inquiries ordered by creation date (newest first)', async () => {
    // Create prerequisite data
    await db.insert(usersTable).values(testUser).execute();
    await db.insert(propertiesTable).values(testProperty).execute();

    // Insert inquiries with different timestamps
    const now = new Date();
    const inquiry1 = { ...testInquiry1, created_at: new Date(now.getTime() - 3600000) }; // 1 hour ago
    const inquiry2 = { ...testInquiry2, created_at: now }; // Now

    await db.insert(propertyInquiriesTable).values([inquiry1, inquiry2]).execute();

    const result = await getPropertyInquiries(testInput);

    expect(result).toHaveLength(2);
    // First result should be the newer inquiry
    expect(result[0].id).toEqual('inquiry-2');
    expect(result[1].id).toEqual('inquiry-1');
    
    // Verify ordering by checking timestamps
    expect(result[0].created_at >= result[1].created_at).toBe(true);
  });

  it('should return empty array when property has no inquiries', async () => {
    // Create prerequisite data but no inquiries
    await db.insert(usersTable).values(testUser).execute();
    await db.insert(propertiesTable).values(testProperty).execute();

    const result = await getPropertyInquiries(testInput);

    expect(result).toHaveLength(0);
    expect(Array.isArray(result)).toBe(true);
  });

  it('should return empty array for non-existent property', async () => {
    const nonExistentInput: GetPropertyInput = {
      property_id: 'non-existent-property'
    };

    const result = await getPropertyInquiries(nonExistentInput);

    expect(result).toHaveLength(0);
    expect(Array.isArray(result)).toBe(true);
  });

  it('should return inquiries with all required fields', async () => {
    // Create prerequisite data
    await db.insert(usersTable).values(testUser).execute();
    await db.insert(propertiesTable).values(testProperty).execute();
    await db.insert(propertyInquiriesTable).values(testInquiry1).execute();

    const result = await getPropertyInquiries(testInput);

    expect(result).toHaveLength(1);
    const inquiry = result[0];

    // Verify all required fields are present
    expect(inquiry.id).toEqual('inquiry-1');
    expect(inquiry.property_id).toEqual('property-123');
    expect(inquiry.user_id).toEqual('user-123');
    expect(inquiry.user_name).toEqual('Test User');
    expect(inquiry.user_email).toEqual('test@example.com');
    expect(inquiry.user_phone).toEqual('+1234567890');
    expect(inquiry.message).toEqual('I am interested in this property');
    expect(inquiry.status).toEqual('pending');
    expect(inquiry.created_at).toBeInstanceOf(Date);
    expect(inquiry.updated_at).toBeInstanceOf(Date);
  });

  it('should handle inquiries with different status values', async () => {
    // Create prerequisite data
    await db.insert(usersTable).values(testUser).execute();
    await db.insert(propertiesTable).values(testProperty).execute();

    // Create inquiries with different statuses
    const inquiries = [
      { ...testInquiry1, id: 'inquiry-pending', status: 'pending' as const },
      { ...testInquiry1, id: 'inquiry-responded', status: 'responded' as const },
      { ...testInquiry1, id: 'inquiry-closed', status: 'closed' as const }
    ];

    await db.insert(propertyInquiriesTable).values(inquiries).execute();

    const result = await getPropertyInquiries(testInput);

    expect(result).toHaveLength(3);
    
    // Verify all status types are included
    const statuses = result.map(inquiry => inquiry.status);
    expect(statuses).toContain('pending');
    expect(statuses).toContain('responded');
    expect(statuses).toContain('closed');
  });
});