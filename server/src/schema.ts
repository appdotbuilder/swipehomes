import { z } from 'zod';

// Enums
export const PropertyTypeEnum = z.enum(['apartment', 'house', 'condo', 'townhouse', 'villa', 'studio']);
export const AuthProviderEnum = z.enum(['google', 'facebook', 'email']);
export const InquiryStatusEnum = z.enum(['pending', 'responded', 'closed']);

// User schema
export const userSchema = z.object({
  id: z.string(),
  email: z.string().email(),
  name: z.string(),
  profile_picture_url: z.string().nullable(),
  auth_provider: AuthProviderEnum,
  auth_provider_id: z.string(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type User = z.infer<typeof userSchema>;

// User preferences schema
export const userPreferencesSchema = z.object({
  id: z.number(),
  user_id: z.string(),
  min_price: z.number().nullable(),
  max_price: z.number().nullable(),
  preferred_locations: z.array(z.string()).nullable(),
  property_types: z.array(PropertyTypeEnum).nullable(),
  min_bedrooms: z.number().int().nullable(),
  max_bedrooms: z.number().int().nullable(),
  preferred_amenities: z.array(z.string()).nullable(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type UserPreferences = z.infer<typeof userPreferencesSchema>;

// Property schema
export const propertySchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  price: z.number(),
  location: z.string(),
  city: z.string(),
  country: z.string(),
  latitude: z.number().nullable(),
  longitude: z.number().nullable(),
  property_type: PropertyTypeEnum,
  bedrooms: z.number().int(),
  bathrooms: z.number().int(),
  area_sqft: z.number().nullable(),
  amenities: z.array(z.string()),
  owner_name: z.string(),
  owner_email: z.string().email(),
  owner_phone: z.string().nullable(),
  is_active: z.boolean(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type Property = z.infer<typeof propertySchema>;

// Property image schema
export const propertyImageSchema = z.object({
  id: z.string(),
  property_id: z.string(),
  image_url: z.string(),
  is_cover: z.boolean(),
  sort_order: z.number().int(),
  created_at: z.coerce.date()
});

export type PropertyImage = z.infer<typeof propertyImageSchema>;

// User property interaction schema (swipes)
export const userPropertyInteractionSchema = z.object({
  id: z.string(),
  user_id: z.string(),
  property_id: z.string(),
  action: z.enum(['liked', 'skipped']),
  created_at: z.coerce.date()
});

export type UserPropertyInteraction = z.infer<typeof userPropertyInteractionSchema>;

// User favorites schema
export const userFavoriteSchema = z.object({
  id: z.string(),
  user_id: z.string(),
  property_id: z.string(),
  created_at: z.coerce.date()
});

export type UserFavorite = z.infer<typeof userFavoriteSchema>;

// Property inquiry schema
export const propertyInquirySchema = z.object({
  id: z.string(),
  property_id: z.string(),
  user_id: z.string(),
  user_name: z.string(),
  user_email: z.string().email(),
  user_phone: z.string().nullable(),
  message: z.string(),
  status: InquiryStatusEnum,
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type PropertyInquiry = z.infer<typeof propertyInquirySchema>;

// Input schemas for creating/updating records

// Create user input
export const createUserInputSchema = z.object({
  email: z.string().email(),
  name: z.string(),
  profile_picture_url: z.string().nullable().optional(),
  auth_provider: AuthProviderEnum,
  auth_provider_id: z.string()
});

export type CreateUserInput = z.infer<typeof createUserInputSchema>;

// Update user preferences input
export const updateUserPreferencesInputSchema = z.object({
  user_id: z.string(),
  min_price: z.number().nullable().optional(),
  max_price: z.number().nullable().optional(),
  preferred_locations: z.array(z.string()).nullable().optional(),
  property_types: z.array(PropertyTypeEnum).nullable().optional(),
  min_bedrooms: z.number().int().nullable().optional(),
  max_bedrooms: z.number().int().nullable().optional(),
  preferred_amenities: z.array(z.string()).nullable().optional()
});

export type UpdateUserPreferencesInput = z.infer<typeof updateUserPreferencesInputSchema>;

// Create property input
export const createPropertyInputSchema = z.object({
  title: z.string(),
  description: z.string(),
  price: z.number().positive(),
  location: z.string(),
  city: z.string(),
  country: z.string(),
  latitude: z.number().nullable().optional(),
  longitude: z.number().nullable().optional(),
  property_type: PropertyTypeEnum,
  bedrooms: z.number().int().nonnegative(),
  bathrooms: z.number().int().nonnegative(),
  area_sqft: z.number().positive().nullable().optional(),
  amenities: z.array(z.string()),
  owner_name: z.string(),
  owner_email: z.string().email(),
  owner_phone: z.string().nullable().optional()
});

export type CreatePropertyInput = z.infer<typeof createPropertyInputSchema>;

// Update property input
export const updatePropertyInputSchema = z.object({
  id: z.string(),
  title: z.string().optional(),
  description: z.string().optional(),
  price: z.number().positive().optional(),
  location: z.string().optional(),
  city: z.string().optional(),
  country: z.string().optional(),
  latitude: z.number().nullable().optional(),
  longitude: z.number().nullable().optional(),
  property_type: PropertyTypeEnum.optional(),
  bedrooms: z.number().int().nonnegative().optional(),
  bathrooms: z.number().int().nonnegative().optional(),
  area_sqft: z.number().positive().nullable().optional(),
  amenities: z.array(z.string()).optional(),
  owner_name: z.string().optional(),
  owner_email: z.string().email().optional(),
  owner_phone: z.string().nullable().optional(),
  is_active: z.boolean().optional()
});

export type UpdatePropertyInput = z.infer<typeof updatePropertyInputSchema>;

// Add property image input
export const addPropertyImageInputSchema = z.object({
  property_id: z.string(),
  image_url: z.string(),
  is_cover: z.boolean().optional(),
  sort_order: z.number().int().optional()
});

export type AddPropertyImageInput = z.infer<typeof addPropertyImageInputSchema>;

// User property interaction input
export const userPropertyInteractionInputSchema = z.object({
  user_id: z.string(),
  property_id: z.string(),
  action: z.enum(['liked', 'skipped'])
});

export type UserPropertyInteractionInput = z.infer<typeof userPropertyInteractionInputSchema>;

// Property inquiry input
export const createPropertyInquiryInputSchema = z.object({
  property_id: z.string(),
  user_id: z.string(),
  user_name: z.string(),
  user_email: z.string().email(),
  user_phone: z.string().nullable().optional(),
  message: z.string()
});

export type CreatePropertyInquiryInput = z.infer<typeof createPropertyInquiryInputSchema>;

// Property search filters input
export const propertySearchFiltersSchema = z.object({
  user_id: z.string(),
  min_price: z.number().nullable().optional(),
  max_price: z.number().nullable().optional(),
  locations: z.array(z.string()).optional(),
  property_types: z.array(PropertyTypeEnum).optional(),
  min_bedrooms: z.number().int().nullable().optional(),
  max_bedrooms: z.number().int().nullable().optional(),
  amenities: z.array(z.string()).optional(),
  exclude_interacted: z.boolean().optional() // Exclude properties user has already swiped on
});

export type PropertySearchFilters = z.infer<typeof propertySearchFiltersSchema>;

// Get user ID input
export const getUserInputSchema = z.object({
  user_id: z.string()
});

export type GetUserInput = z.infer<typeof getUserInputSchema>;

// Get property input
export const getPropertyInputSchema = z.object({
  property_id: z.string()
});

export type GetPropertyInput = z.infer<typeof getPropertyInputSchema>;

// Reset user interactions input
export const resetUserInteractionsInputSchema = z.object({
  user_id: z.string()
});

export type ResetUserInteractionsInput = z.infer<typeof resetUserInteractionsInputSchema>;