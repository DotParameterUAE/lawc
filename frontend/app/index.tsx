import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { useAppStore } from '../store';
import { isClerkConfigured } from '../config/clerk';

export default function Index() {
  const router = useRouter();
  const { isAuthenticated, currentUser } = useAppStore();
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Check auth state
    const checkAuth = async () => {
      await new Promise(resolve => setTimeout(resolve, 500)); // Small delay for store hydration
      
      if (isAuthenticated && currentUser) {
        router.replace('/(tabs)/chats');
      } else {
        router.replace('/(auth)/sign-in');
      }
      setIsLoading(false);
    };

    checkAuth();
  }, []);

  return (
    <View style={styles.container}>
      <View style={styles.logoContainer}>
        <Text style={styles.logo}>WhatsApp</Text>
        <Text style={styles.subtitle}>Clone</Text>
      </View>
      <ActivityIndicator size="large" color="#25D366" />
      {!isClerkConfigured() && (
        <Text style={styles.warning}>
          Clerk is not configured. Using demo mode.
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoContainer: {
    marginBottom: 40,
    alignItems: 'center',
  },
  logo: {
    fontSize: 42,
    fontWeight: 'bold',
    color: '#25D366',
  },
  subtitle: {
    fontSize: 18,
    color: '#999',
    marginTop: 4,
  },
  warning: {
    marginTop: 20,
    color: '#ff9800',
    fontSize: 12,
    textAlign: 'center',
    paddingHorizontal: 40,
  },
});
