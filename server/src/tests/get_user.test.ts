import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable } from '../db/schema';
import { type GetUserInput } from '../schema';
import { getUser } from '../handlers/get_user';
import { eq } from 'drizzle-orm';

const testUserId = 'test-user-id-123';

describe('getUser', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return user when user exists', async () => {
    // Create test user first
    await db.insert(usersTable)
      .values({
        id: testUserId,
        email: 'test@example.com',
        name: 'Test User',
        profile_picture_url: 'https://example.com/avatar.jpg',
        auth_provider: 'email',
        auth_provider_id: 'auth123'
      })
      .execute();

    const input: GetUserInput = {
      user_id: testUserId
    };

    const result = await getUser(input);

    expect(result).not.toBeNull();
    expect(result!.id).toEqual(testUserId);
    expect(result!.email).toEqual('test@example.com');
    expect(result!.name).toEqual('Test User');
    expect(result!.profile_picture_url).toEqual('https://example.com/avatar.jpg');
    expect(result!.auth_provider).toEqual('email');
    expect(result!.auth_provider_id).toEqual('auth123');
    expect(result!.created_at).toBeInstanceOf(Date);
    expect(result!.updated_at).toBeInstanceOf(Date);
  });

  it('should return user with null profile_picture_url', async () => {
    // Create test user without profile picture
    await db.insert(usersTable)
      .values({
        id: testUserId,
        email: 'test@example.com',
        name: 'Test User',
        profile_picture_url: null,
        auth_provider: 'email',
        auth_provider_id: 'auth123'
      })
      .execute();

    const input: GetUserInput = {
      user_id: testUserId
    };

    const result = await getUser(input);

    expect(result).not.toBeNull();
    expect(result!.profile_picture_url).toBeNull();
    expect(result!.email).toEqual('test@example.com');
    expect(result!.name).toEqual('Test User');
  });

  it('should return null when user does not exist', async () => {
    const input: GetUserInput = {
      user_id: 'non-existent-user-id'
    };

    const result = await getUser(input);

    expect(result).toBeNull();
  });

  it('should handle different auth providers correctly', async () => {
    const googleUserId = 'google-user-id';
    
    // Create user with Google auth
    await db.insert(usersTable)
      .values({
        id: googleUserId,
        email: 'google@example.com',
        name: 'Google User',
        profile_picture_url: null,
        auth_provider: 'google',
        auth_provider_id: 'google-auth-123'
      })
      .execute();

    const input: GetUserInput = {
      user_id: googleUserId
    };

    const result = await getUser(input);

    expect(result).not.toBeNull();
    expect(result!.auth_provider).toEqual('google');
    expect(result!.auth_provider_id).toEqual('google-auth-123');
    expect(result!.email).toEqual('google@example.com');
  });

  it('should verify user exists in database after retrieval', async () => {
    // Create test user
    await db.insert(usersTable)
      .values({
        id: testUserId,
        email: 'test@example.com',
        name: 'Test User',
        profile_picture_url: 'https://example.com/avatar.jpg',
        auth_provider: 'email',
        auth_provider_id: 'auth123'
      })
      .execute();

    const input: GetUserInput = {
      user_id: testUserId
    };

    // Get user through handler
    const result = await getUser(input);

    // Verify user exists in database directly
    const dbUsers = await db.select()
      .from(usersTable)
      .where(eq(usersTable.id, testUserId))
      .execute();

    expect(dbUsers).toHaveLength(1);
    expect(dbUsers[0].id).toEqual(result!.id);
    expect(dbUsers[0].email).toEqual(result!.email);
    expect(dbUsers[0].created_at).toBeInstanceOf(Date);
    expect(dbUsers[0].updated_at).toBeInstanceOf(Date);
  });

  it('should handle UUID-style user IDs', async () => {
    const uuidUserId = '550e8400-e29b-41d4-a716-446655440000';
    
    await db.insert(usersTable)
      .values({
        id: uuidUserId,
        email: 'uuid@example.com',
        name: 'UUID User',
        profile_picture_url: null,
        auth_provider: 'facebook',
        auth_provider_id: 'fb-123'
      })
      .execute();

    const input: GetUserInput = {
      user_id: uuidUserId
    };

    const result = await getUser(input);

    expect(result).not.toBeNull();
    expect(result!.id).toEqual(uuidUserId);
    expect(result!.auth_provider).toEqual('facebook');
  });
});