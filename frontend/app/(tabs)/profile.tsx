import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAppStore } from '../../store';
import { Avatar } from '../../components';
import { socketService } from '../../services/socket';

export default function ProfileScreen() {
  const router = useRouter();
  const { currentUser, logout } = useAppStore();

  const handleLogout = () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: () => {
            socketService.disconnect();
            logout();
            router.replace('/(auth)/sign-in');
          },
        },
      ]
    );
  };

  const menuItems = [
    {
      icon: 'key-outline',
      title: 'Account',
      subtitle: 'Privacy, security, change number',
    },
    {
      icon: 'chatbubble-outline',
      title: 'Chats',
      subtitle: 'Theme, wallpapers, chat history',
    },
    {
      icon: 'notifications-outline',
      title: 'Notifications',
      subtitle: 'Message, group & call tones',
    },
    {
      icon: 'server-outline',
      title: 'Storage and data',
      subtitle: 'Network usage, auto-download',
    },
    {
      icon: 'help-circle-outline',
      title: 'Help',
      subtitle: 'Help center, contact us, privacy policy',
    },
  ];

  return (
    <ScrollView style={styles.container}>
      {/* Profile Header */}
      <TouchableOpacity
        style={styles.profileHeader}
        onPress={() => router.push('/profile/edit')}
      >
        <Avatar user={currentUser} size={70} />
        <View style={styles.profileInfo}>
          <Text style={styles.profileName}>{currentUser?.name || 'Guest'}</Text>
          <Text style={styles.profileBio}>
            {currentUser?.bio || 'Hey there! I am using WhatsApp Clone'}
          </Text>
        </View>
        <Ionicons name="qr-code-outline" size={24} color="#25D366" />
      </TouchableOpacity>

      {/* Menu Items */}
      <View style={styles.menuContainer}>
        {menuItems.map((item, index) => (
          <TouchableOpacity key={index} style={styles.menuItem}>
            <View style={styles.menuIconContainer}>
              <Ionicons name={item.icon as any} size={22} color="#999" />
            </View>
            <View style={styles.menuContent}>
              <Text style={styles.menuTitle}>{item.title}</Text>
              <Text style={styles.menuSubtitle}>{item.subtitle}</Text>
            </View>
          </TouchableOpacity>
        ))}
      </View>

      {/* Logout Button */}
      <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
        <Ionicons name="log-out-outline" size={22} color="#ff4444" />
        <Text style={styles.logoutText}>Logout</Text>
      </TouchableOpacity>

      {/* Version */}
      <Text style={styles.version}>WhatsApp Clone v1.0.0</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212',
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 0.5,
    borderBottomColor: '#2a2a2a',
  },
  profileInfo: {
    flex: 1,
    marginLeft: 16,
  },
  profileName: {
    fontSize: 22,
    fontWeight: '600',
    color: '#fff',
  },
  profileBio: {
    fontSize: 14,
    color: '#999',
    marginTop: 4,
  },
  menuContainer: {
    marginTop: 8,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 20,
  },
  menuIconContainer: {
    width: 40,
  },
  menuContent: {
    flex: 1,
  },
  menuTitle: {
    fontSize: 16,
    color: '#fff',
  },
  menuSubtitle: {
    fontSize: 13,
    color: '#999',
    marginTop: 2,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 30,
    paddingVertical: 16,
    marginHorizontal: 20,
    backgroundColor: 'rgba(255,68,68,0.1)',
    borderRadius: 12,
  },
  logoutText: {
    color: '#ff4444',
    fontSize: 16,
    fontWeight: '500',
    marginLeft: 8,
  },
  version: {
    textAlign: 'center',
    color: '#666',
    fontSize: 12,
    marginTop: 20,
    marginBottom: 40,
  },
});
