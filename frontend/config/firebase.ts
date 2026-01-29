/**
 * Firebase Configuration for React Native
 * 
 * INSTRUCTIONS TO SETUP FIREBASE:
 * 
 * 1. Go to Firebase Console: https://console.firebase.google.com/
 * 2. Create a new project or select existing one
 * 3. Add a Web App to your project
 * 4. Copy the configuration object
 * 5. Update the values below or set environment variables
 * 
 * For Firebase Storage:
 * 1. Go to Firebase Console > Storage
 * 2. Click "Get started" and set up security rules
 * 
 * For Firebase Cloud Messaging:
 * 1. Go to Project Settings > Cloud Messaging
 * 2. Enable Cloud Messaging API
 * 3. For iOS: Upload APNs certificate
 * 4. For Android: Download google-services.json
 */

export const FIREBASE_CONFIG = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY || 'your-api-key',
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN || 'your-project.firebaseapp.com',
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID || 'your-project-id',
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET || 'your-project.appspot.com',
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || '123456789',
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID || '1:123456789:web:abcdef',
};

// Check if Firebase is configured
export const isFirebaseConfigured = () => {
  return FIREBASE_CONFIG.apiKey && 
         !FIREBASE_CONFIG.apiKey.includes('your-');
};
