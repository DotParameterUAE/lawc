import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAppStore } from '../../store';
import { userApi } from '../../services/api';
import { isClerkConfigured } from '../../config/clerk';

export default function SignIn() {
  const router = useRouter();
  const { setCurrentUser, setAuthenticated, setUsers, addUser } = useAppStore();
  
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showDemo, setShowDemo] = useState(!isClerkConfigured());

  const handleDemoSignIn = async () => {
    if (!name.trim()) {
      Alert.alert('Error', 'Please enter your name');
      return;
    }

    setIsLoading(true);
    try {
      // Create demo user
      const user = await userApi.create({
        name: name.trim(),
        email: email.trim() || `${name.toLowerCase().replace(/\s/g, '')}@demo.com`,
        bio: 'Hey there! I am using WhatsApp Clone',
      });

      // Fetch all users
      const allUsers = await userApi.getAll();
      setUsers(allUsers);
      
      setCurrentUser(user);
      setAuthenticated(true);
      router.replace('/(tabs)/chats');
    } catch (error: any) {
      console.error('Sign in error:', error);
      Alert.alert('Error', error.message || 'Failed to sign in');
    } finally {
      setIsLoading(false);
    }
  };

  const handleClerkSignIn = () => {
    // Placeholder for Clerk authentication
    Alert.alert(
      'Clerk Not Configured',
      'Please configure Clerk with your publishable key in the .env file.\n\nUsing demo mode instead.',
      [{ text: 'OK', onPress: () => setShowDemo(true) }]
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.header}>
            <Ionicons name="chatbubbles" size={80} color="#25D366" />
            <Text style={styles.title}>WhatsApp Clone</Text>
            <Text style={styles.subtitle}>
              {showDemo ? 'Demo Mode' : 'Sign in to continue'}
            </Text>
          </View>

          {showDemo ? (
            <View style={styles.form}>
              <View style={styles.inputContainer}>
                <Ionicons name="person-outline" size={20} color="#999" style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Your Name"
                  placeholderTextColor="#666"
                  value={name}
                  onChangeText={setName}
                  autoCapitalize="words"
                />
              </View>

              <View style={styles.inputContainer}>
                <Ionicons name="mail-outline" size={20} color="#999" style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Email (optional)"
                  placeholderTextColor="#666"
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </View>

              <TouchableOpacity
                style={[styles.button, isLoading && styles.buttonDisabled]}
                onPress={handleDemoSignIn}
                disabled={isLoading}
              >
                {isLoading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.buttonText}>Continue</Text>
                )}
              </TouchableOpacity>

              <Text style={styles.demoNote}>
                This is demo mode. Your data will be stored locally.
              </Text>
            </View>
          ) : (
            <View style={styles.form}>
              <TouchableOpacity
                style={styles.clerkButton}
                onPress={handleClerkSignIn}
              >
                <Ionicons name="phone-portrait-outline" size={20} color="#fff" />
                <Text style={styles.buttonText}>Sign in with Phone</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.clerkButton, styles.googleButton]}
                onPress={handleClerkSignIn}
              >
                <Ionicons name="logo-google" size={20} color="#fff" />
                <Text style={styles.buttonText}>Sign in with Google</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.demoButton}
                onPress={() => setShowDemo(true)}
              >
                <Text style={styles.demoButtonText}>Use Demo Mode</Text>
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212',
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#fff',
    marginTop: 16,
  },
  subtitle: {
    fontSize: 16,
    color: '#999',
    marginTop: 8,
  },
  form: {
    width: '100%',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2a2a2a',
    borderRadius: 12,
    marginBottom: 16,
    paddingHorizontal: 16,
  },
  inputIcon: {
    marginRight: 12,
  },
  input: {
    flex: 1,
    height: 52,
    color: '#fff',
    fontSize: 16,
  },
  button: {
    backgroundColor: '#25D366',
    height: 52,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  clerkButton: {
    backgroundColor: '#075E54',
    height: 52,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  googleButton: {
    backgroundColor: '#4285F4',
  },
  demoButton: {
    alignItems: 'center',
    padding: 16,
  },
  demoButtonText: {
    color: '#25D366',
    fontSize: 14,
  },
  demoNote: {
    textAlign: 'center',
    color: '#666',
    fontSize: 12,
    marginTop: 24,
  },
});
