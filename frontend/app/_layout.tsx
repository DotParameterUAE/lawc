import React, { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View, StyleSheet } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useAppStore } from '../store';
import { socketService } from '../services/socket';

export default function RootLayout() {
  const { currentUser, isAuthenticated } = useAppStore();

  useEffect(() => {
    // Connect socket when user is authenticated
    if (isAuthenticated && currentUser) {
      socketService.connect(currentUser.id);
    }

    return () => {
      socketService.disconnect();
    };
  }, [isAuthenticated, currentUser]);

  return (
    <SafeAreaProvider>
      <View style={styles.container}>
        <StatusBar style="light" />
        <Stack
          screenOptions={{
            headerStyle: {
              backgroundColor: '#075E54',
            },
            headerTintColor: '#fff',
            headerTitleStyle: {
              fontWeight: '600',
            },
            contentStyle: {
              backgroundColor: '#121212',
            },
          }}
        >
          <Stack.Screen name="index" options={{ headerShown: false }} />
          <Stack.Screen name="(auth)/sign-in" options={{ headerShown: false }} />
          <Stack.Screen name="(auth)/sign-up" options={{ headerShown: false }} />
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen 
            name="chat/[id]" 
            options={{ 
              headerShown: true,
              title: 'Chat',
            }} 
          />
          <Stack.Screen 
            name="new-chat" 
            options={{ 
              headerShown: true,
              title: 'New Chat',
              presentation: 'modal',
            }} 
          />
          <Stack.Screen 
            name="new-group" 
            options={{ 
              headerShown: true,
              title: 'New Group',
              presentation: 'modal',
            }} 
          />
          <Stack.Screen 
            name="profile/edit" 
            options={{ 
              headerShown: true,
              title: 'Edit Profile',
              presentation: 'modal',
            }} 
          />
        </Stack>
      </View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212',
  },
});
