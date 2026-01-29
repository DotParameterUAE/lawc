/**
 * Clerk Configuration
 * 
 * INSTRUCTIONS TO SETUP CLERK:
 * 
 * 1. Go to Clerk Dashboard: https://dashboard.clerk.com/
 * 2. Create a new application or select existing one
 * 3. Go to API Keys section
 * 4. Copy your Publishable Key (starts with pk_)
 * 5. Update EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY in .env file
 * 
 * For Phone Number Authentication:
 * 1. Go to User & Authentication > Email, Phone, Username
 * 2. Enable "Phone number" as identifier
 * 3. Configure SMS provider (Twilio recommended)
 * 
 * For Social Login (Google):
 * 1. Go to User & Authentication > Social Connections
 * 2. Enable Google and configure OAuth credentials
 */

// Clerk Publishable Key - Replace with your actual key
export const CLERK_PUBLISHABLE_KEY = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY || 'pk_test_your_clerk_publishable_key';

// Check if Clerk is configured
export const isClerkConfigured = () => {
  return CLERK_PUBLISHABLE_KEY && 
         !CLERK_PUBLISHABLE_KEY.includes('your_clerk_publishable_key');
};
