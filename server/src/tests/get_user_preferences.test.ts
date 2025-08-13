import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable, userPreferencesTable } from '../db/schema';
import { type GetUserInput } from '../schema';
import { getUserPreferences } from '../handlers/get_user_preferences';

describe('getUserPreferences', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return user preferences when they exist', async () => {
    // Create test user first
    await db.insert(usersTable).values({
      id: 'user-123',
      email: 'test@example.com',
      name: 'Test User',
      auth_provider: 'email',
      auth_provider_id: 'auth-123'
    }).execute();

    // Create user preferences
    await db.insert(userPreferencesTable).values({
      user_id: 'user-123',
      min_price: '1000.00',
      max_price: '5000.00',
      preferred_locations: ['New York', 'Los Angeles'],
      property_types: ['apartment', 'condo'],
      min_bedrooms: 2,
      max_bedrooms: 4,
      preferred_amenities: ['gym', 'pool', 'parking']
    }).execute();

    const input: GetUserInput = {
      user_id: 'user-123'
    };

    const result = await getUserPreferences(input);

    expect(result).not.toBeNull();
    expect(result!.user_id).toEqual('user-123');
    expect(result!.min_price).toEqual(1000);
    expect(result!.max_price).toEqual(5000);
    expect(result!.preferred_locations).toEqual(['New York', 'Los Angeles']);
    expect(result!.property_types).toEqual(['apartment', 'condo']);
    expect(result!.min_bedrooms).toEqual(2);
    expect(result!.max_bedrooms).toEqual(4);
    expect(result!.preferred_amenities).toEqual(['gym', 'pool', 'parking']);
    expect(result!.id).toBeDefined();
    expect(result!.created_at).toBeInstanceOf(Date);
    expect(result!.updated_at).toBeInstanceOf(Date);
  });

  it('should return null when user preferences do not exist', async () => {
    // Create test user without preferences
    await db.insert(usersTable).values({
      id: 'user-without-prefs',
      email: 'noprofs@example.com',
      name: 'User Without Prefs',
      auth_provider: 'email',
      auth_provider_id: 'auth-456'
    }).execute();

    const input: GetUserInput = {
      user_id: 'user-without-prefs'
    };

    const result = await getUserPreferences(input);

    expect(result).toBeNull();
  });

  it('should return null for non-existent user', async () => {
    const input: GetUserInput = {
      user_id: 'non-existent-user'
    };

    const result = await getUserPreferences(input);

    expect(result).toBeNull();
  });

  it('should handle preferences with null values correctly', async () => {
    // Create test user
    await db.insert(usersTable).values({
      id: 'user-null-prefs',
      email: 'nullprefs@example.com',
      name: 'User With Null Prefs',
      auth_provider: 'google',
      auth_provider_id: 'google-123'
    }).execute();

    // Create preferences with null values
    await db.insert(userPreferencesTable).values({
      user_id: 'user-null-prefs',
      min_price: null,
      max_price: null,
      preferred_locations: null,
      property_types: null,
      min_bedrooms: null,
      max_bedrooms: null,
      preferred_amenities: null
    }).execute();

    const input: GetUserInput = {
      user_id: 'user-null-prefs'
    };

    const result = await getUserPreferences(input);

    expect(result).not.toBeNull();
    expect(result!.user_id).toEqual('user-null-prefs');
    expect(result!.min_price).toBeNull();
    expect(result!.max_price).toBeNull();
    expect(result!.preferred_locations).toBeNull();
    expect(result!.property_types).toBeNull();
    expect(result!.min_bedrooms).toBeNull();
    expect(result!.max_bedrooms).toBeNull();
    expect(result!.preferred_amenities).toBeNull();
    expect(result!.id).toBeDefined();
    expect(result!.created_at).toBeInstanceOf(Date);
    expect(result!.updated_at).toBeInstanceOf(Date);
  });

  it('should handle preferences with partial data', async () => {
    // Create test user
    await db.insert(usersTable).values({
      id: 'user-partial',
      email: 'partial@example.com',
      name: 'User With Partial Prefs',
      auth_provider: 'facebook',
      auth_provider_id: 'fb-789'
    }).execute();

    // Create preferences with only some fields set
    await db.insert(userPreferencesTable).values({
      user_id: 'user-partial',
      min_price: '2000.50',
      max_price: null,
      preferred_locations: ['Chicago'],
      property_types: null,
      min_bedrooms: 1,
      max_bedrooms: null,
      preferred_amenities: ['parking']
    }).execute();

    const input: GetUserInput = {
      user_id: 'user-partial'
    };

    const result = await getUserPreferences(input);

    expect(result).not.toBeNull();
    expect(result!.user_id).toEqual('user-partial');
    expect(result!.min_price).toEqual(2000.5);
    expect(result!.max_price).toBeNull();
    expect(result!.preferred_locations).toEqual(['Chicago']);
    expect(result!.property_types).toBeNull();
    expect(result!.min_bedrooms).toEqual(1);
    expect(result!.max_bedrooms).toBeNull();
    expect(result!.preferred_amenities).toEqual(['parking']);
  });

  it('should handle numeric price conversion correctly', async () => {
    // Create test user
    await db.insert(usersTable).values({
      id: 'user-numeric',
      email: 'numeric@example.com',
      name: 'User With Numeric Prefs',
      auth_provider: 'email',
      auth_provider_id: 'numeric-123'
    }).execute();

    // Create preferences with precise decimal values
    await db.insert(userPreferencesTable).values({
      user_id: 'user-numeric',
      min_price: '1500.99',
      max_price: '3250.75',
      preferred_locations: null,
      property_types: null,
      min_bedrooms: null,
      max_bedrooms: null,
      preferred_amenities: null
    }).execute();

    const input: GetUserInput = {
      user_id: 'user-numeric'
    };

    const result = await getUserPreferences(input);

    expect(result).not.toBeNull();
    expect(typeof result!.min_price).toBe('number');
    expect(typeof result!.max_price).toBe('number');
    expect(result!.min_price).toEqual(1500.99);
    expect(result!.max_price).toEqual(3250.75);
  });

  it('should handle empty arrays correctly', async () => {
    // Create test user
    await db.insert(usersTable).values({
      id: 'user-empty-arrays',
      email: 'empty@example.com',
      name: 'User With Empty Arrays',
      auth_provider: 'google',
      auth_provider_id: 'empty-456'
    }).execute();

    // Create preferences with empty arrays
    await db.insert(userPreferencesTable).values({
      user_id: 'user-empty-arrays',
      min_price: null,
      max_price: null,
      preferred_locations: [],
      property_types: [],
      min_bedrooms: null,
      max_bedrooms: null,
      preferred_amenities: []
    }).execute();

    const input: GetUserInput = {
      user_id: 'user-empty-arrays'
    };

    const result = await getUserPreferences(input);

    expect(result).not.toBeNull();
    expect(result!.preferred_locations).toEqual([]);
    expect(result!.property_types).toEqual([]);
    expect(result!.preferred_amenities).toEqual([]);
  });
});