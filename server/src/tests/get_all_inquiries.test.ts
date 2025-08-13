import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, propertiesTable, propertyInquiriesTable } from '../db/schema';
import { getAllInquiries } from '../handlers/get_all_inquiries';

describe('getAllInquiries', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when no inquiries exist', async () => {
    const result = await getAllInquiries();
    
    expect(result).toEqual([]);
  });

  it('should return all inquiries ordered by creation date descending', async () => {
    // Create test user
    await db.insert(usersTable).values({
      id: 'user-1',
      email: 'user1@example.com',
      name: 'Test User 1',
      auth_provider: 'email',
      auth_provider_id: 'auth-1',
      profile_picture_url: null
    }).execute();

    // Create test property
    await db.insert(propertiesTable).values({
      id: 'property-1',
      title: 'Test Property',
      description: 'A test property',
      price: '100000.00',
      location: 'Test Location',
      city: 'Test City',
      country: 'Test Country',
      property_type: 'apartment',
      bedrooms: 2,
      bathrooms: 1,
      amenities: ['wifi', 'parking'],
      owner_name: 'Owner Name',
      owner_email: 'owner@example.com',
      owner_phone: '+1234567890',
      latitude: null,
      longitude: null,
      area_sqft: null,
      is_active: true
    }).execute();

    // Create multiple inquiries with different timestamps
    const baseTime = new Date('2024-01-01T00:00:00Z');
    
    await db.insert(propertyInquiriesTable).values([
      {
        id: 'inquiry-1',
        property_id: 'property-1',
        user_id: 'user-1',
        user_name: 'Test User 1',
        user_email: 'user1@example.com',
        user_phone: '+1234567890',
        message: 'First inquiry',
        status: 'pending',
        created_at: new Date(baseTime.getTime() + 1000), // 1 second later
        updated_at: new Date(baseTime.getTime() + 1000)
      },
      {
        id: 'inquiry-2',
        property_id: 'property-1',
        user_id: 'user-1',
        user_name: 'Test User 1',
        user_email: 'user1@example.com',
        user_phone: null,
        message: 'Second inquiry',
        status: 'responded',
        created_at: new Date(baseTime.getTime() + 3000), // 3 seconds later
        updated_at: new Date(baseTime.getTime() + 3000)
      },
      {
        id: 'inquiry-3',
        property_id: 'property-1',
        user_id: 'user-1',
        user_name: 'Test User 1',
        user_email: 'user1@example.com',
        user_phone: '+1234567890',
        message: 'Third inquiry',
        status: 'closed',
        created_at: new Date(baseTime.getTime() + 2000), // 2 seconds later
        updated_at: new Date(baseTime.getTime() + 2000)
      }
    ]).execute();

    const result = await getAllInquiries();

    expect(result).toHaveLength(3);
    
    // Should be ordered by created_at descending (most recent first)
    expect(result[0].id).toBe('inquiry-2'); // created at +3000ms
    expect(result[1].id).toBe('inquiry-3'); // created at +2000ms
    expect(result[2].id).toBe('inquiry-1'); // created at +1000ms

    // Verify inquiry details
    expect(result[0].message).toBe('Second inquiry');
    expect(result[0].status).toBe('responded');
    expect(result[0].user_name).toBe('Test User 1');
    expect(result[0].user_email).toBe('user1@example.com');
    expect(result[0].user_phone).toBe(null);
    expect(result[0].property_id).toBe('property-1');
    expect(result[0].user_id).toBe('user-1');
    expect(result[0].created_at).toBeInstanceOf(Date);
    expect(result[0].updated_at).toBeInstanceOf(Date);
  });

  it('should handle inquiries with different statuses', async () => {
    // Create test user
    await db.insert(usersTable).values({
      id: 'user-1',
      email: 'user1@example.com',
      name: 'Test User 1',
      auth_provider: 'email',
      auth_provider_id: 'auth-1',
      profile_picture_url: null
    }).execute();

    // Create test property
    await db.insert(propertiesTable).values({
      id: 'property-1',
      title: 'Test Property',
      description: 'A test property',
      price: '100000.00',
      location: 'Test Location',
      city: 'Test City',
      country: 'Test Country',
      property_type: 'house',
      bedrooms: 3,
      bathrooms: 2,
      amenities: ['garden', 'garage'],
      owner_name: 'Owner Name',
      owner_email: 'owner@example.com',
      owner_phone: null,
      latitude: null,
      longitude: null,
      area_sqft: null,
      is_active: true
    }).execute();

    // Create inquiries with all possible statuses
    await db.insert(propertyInquiriesTable).values([
      {
        id: 'inquiry-pending',
        property_id: 'property-1',
        user_id: 'user-1',
        user_name: 'Test User 1',
        user_email: 'user1@example.com',
        user_phone: '+1234567890',
        message: 'Pending inquiry',
        status: 'pending'
      },
      {
        id: 'inquiry-responded',
        property_id: 'property-1',
        user_id: 'user-1',
        user_name: 'Test User 1',
        user_email: 'user1@example.com',
        user_phone: null,
        message: 'Responded inquiry',
        status: 'responded'
      },
      {
        id: 'inquiry-closed',
        property_id: 'property-1',
        user_id: 'user-1',
        user_name: 'Test User 1',
        user_email: 'user1@example.com',
        user_phone: '+1234567890',
        message: 'Closed inquiry',
        status: 'closed'
      }
    ]).execute();

    const result = await getAllInquiries();

    expect(result).toHaveLength(3);
    
    // Find each status type in results
    const pendingInquiry = result.find(r => r.status === 'pending');
    const respondedInquiry = result.find(r => r.status === 'responded');
    const closedInquiry = result.find(r => r.status === 'closed');

    expect(pendingInquiry).toBeDefined();
    expect(pendingInquiry!.message).toBe('Pending inquiry');
    expect(pendingInquiry!.user_phone).toBe('+1234567890');

    expect(respondedInquiry).toBeDefined();
    expect(respondedInquiry!.message).toBe('Responded inquiry');
    expect(respondedInquiry!.user_phone).toBe(null);

    expect(closedInquiry).toBeDefined();
    expect(closedInquiry!.message).toBe('Closed inquiry');
    expect(closedInquiry!.user_phone).toBe('+1234567890');
  });

  it('should handle inquiries across multiple properties and users', async () => {
    // Create test users
    await db.insert(usersTable).values([
      {
        id: 'user-1',
        email: 'user1@example.com',
        name: 'Test User 1',
        auth_provider: 'email',
        auth_provider_id: 'auth-1',
        profile_picture_url: null
      },
      {
        id: 'user-2',
        email: 'user2@example.com',
        name: 'Test User 2',
        auth_provider: 'google',
        auth_provider_id: 'auth-2',
        profile_picture_url: 'https://example.com/avatar.jpg'
      }
    ]).execute();

    // Create test properties
    await db.insert(propertiesTable).values([
      {
        id: 'property-1',
        title: 'Apartment Downtown',
        description: 'Modern apartment',
        price: '150000.00',
        location: 'Downtown',
        city: 'City 1',
        country: 'Country 1',
        property_type: 'apartment',
        bedrooms: 1,
        bathrooms: 1,
        amenities: ['wifi'],
        owner_name: 'Owner 1',
        owner_email: 'owner1@example.com',
        owner_phone: '+1111111111',
        latitude: null,
        longitude: null,
        area_sqft: null,
        is_active: true
      },
      {
        id: 'property-2',
        title: 'Suburban House',
        description: 'Family house',
        price: '300000.00',
        location: 'Suburbs',
        city: 'City 2',
        country: 'Country 2',
        property_type: 'house',
        bedrooms: 4,
        bathrooms: 3,
        amenities: ['garden', 'garage', 'pool'],
        owner_name: 'Owner 2',
        owner_email: 'owner2@example.com',
        owner_phone: null,
        latitude: null,
        longitude: null,
        area_sqft: null,
        is_active: true
      }
    ]).execute();

    // Create inquiries for different properties and users
    await db.insert(propertyInquiriesTable).values([
      {
        id: 'inquiry-1',
        property_id: 'property-1',
        user_id: 'user-1',
        user_name: 'Test User 1',
        user_email: 'user1@example.com',
        user_phone: '+1234567890',
        message: 'Inquiry about apartment',
        status: 'pending'
      },
      {
        id: 'inquiry-2',
        property_id: 'property-2',
        user_id: 'user-2',
        user_name: 'Test User 2',
        user_email: 'user2@example.com',
        user_phone: null,
        message: 'Inquiry about house',
        status: 'responded'
      },
      {
        id: 'inquiry-3',
        property_id: 'property-1',
        user_id: 'user-2',
        user_name: 'Test User 2',
        user_email: 'user2@example.com',
        user_phone: '+9876543210',
        message: 'Another inquiry about apartment',
        status: 'closed'
      }
    ]).execute();

    const result = await getAllInquiries();

    expect(result).toHaveLength(3);
    
    // Verify we get inquiries from different properties and users
    const propertyIds = [...new Set(result.map(r => r.property_id))];
    const userIds = [...new Set(result.map(r => r.user_id))];
    
    expect(propertyIds).toContain('property-1');
    expect(propertyIds).toContain('property-2');
    expect(userIds).toContain('user-1');
    expect(userIds).toContain('user-2');

    // Verify inquiry details
    const apartmentInquiries = result.filter(r => r.property_id === 'property-1');
    const houseInquiry = result.find(r => r.property_id === 'property-2');

    expect(apartmentInquiries).toHaveLength(2);
    expect(houseInquiry).toBeDefined();
    expect(houseInquiry!.message).toBe('Inquiry about house');
    expect(houseInquiry!.user_name).toBe('Test User 2');
  });
});