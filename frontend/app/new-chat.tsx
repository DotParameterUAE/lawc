import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, Stack } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAppStore, User } from '../store';
import { userApi, chatApi } from '../services/api';
import { UserListItem } from '../components';

export default function NewChatScreen() {
  const router = useRouter();
  const { currentUser, users, setUsers, addChat, onlineUsers } = useAppStore();
  
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    try {
      const allUsers = await userApi.getAll(currentUser?.id);
      setUsers(allUsers);
    } catch (error) {
      console.error('Error loading users:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const userList = Object.values(users).filter(
    (user) => user.id !== currentUser?.id
  );

  const filteredUsers = userList.filter((user) =>
    user.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleUserPress = async (user: User) => {
    if (!currentUser) return;

    try {
      // Create or get existing chat
      const chat = await chatApi.create({
        participants: [currentUser.id, user.id],
        is_group: false,
        created_by: currentUser.id,
      });

      addChat(chat);
      router.replace(`/chat/${chat.id}`);
    } catch (error) {
      console.error('Error creating chat:', error);
      Alert.alert('Error', 'Failed to create chat');
    }
  };

  const handleNewGroup = () => {
    router.push('/new-group');
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#25D366" />
      </View>
    );
  }

  return (
    <>
      <Stack.Screen
        options={{
          headerRight: () => (
            <TouchableOpacity style={styles.headerButton}>
              <Ionicons name="search" size={22} color="#fff" />
            </TouchableOpacity>
          ),
        }}
      />
      <View style={styles.container}>
        {/* Search Bar */}
        <View style={styles.searchContainer}>
          <Ionicons name="search" size={20} color="#666" />
          <TextInput
            style={styles.searchInput}
            placeholder="Search contacts..."
            placeholderTextColor="#666"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>

        {/* New Group Option */}
        <TouchableOpacity style={styles.newGroupButton} onPress={handleNewGroup}>
          <View style={styles.newGroupIcon}>
            <Ionicons name="people" size={24} color="#fff" />
          </View>
          <Text style={styles.newGroupText}>New Group</Text>
        </TouchableOpacity>

        {/* Contacts Header */}
        <Text style={styles.sectionTitle}>Contacts on WhatsApp</Text>

        {/* User List */}
        <FlatList
          data={filteredUsers}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <UserListItem
              user={item}
              onPress={() => handleUserPress(item)}
              isOnline={onlineUsers.has(item.id)}
            />
          )}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="people-outline" size={60} color="#333" />
              <Text style={styles.emptyText}>
                {searchQuery ? 'No contacts found' : 'No contacts yet'}
              </Text>
            </View>
          }
        />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212',
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#121212',
  },
  headerButton: {
    padding: 8,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2a2a2a',
    margin: 12,
    paddingHorizontal: 16,
    borderRadius: 20,
    height: 44,
  },
  searchInput: {
    flex: 1,
    color: '#fff',
    marginLeft: 12,
    fontSize: 16,
  },
  newGroupButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 0.5,
    borderBottomColor: '#2a2a2a',
  },
  newGroupIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#25D366',
    alignItems: 'center',
    justifyContent: 'center',
  },
  newGroupText: {
    fontSize: 17,
    fontWeight: '500',
    color: '#fff',
    marginLeft: 16,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#999',
    paddingHorizontal: 16,
    paddingVertical: 12,
    textTransform: 'uppercase',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 60,
  },
  emptyText: {
    fontSize: 16,
    color: '#999',
    marginTop: 16,
  },
});
