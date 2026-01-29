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
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, Stack } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAppStore, User } from '../store';
import { userApi, chatApi } from '../services/api';
import { UserListItem, Avatar } from '../components';

export default function NewGroupScreen() {
  const router = useRouter();
  const { currentUser, users, setUsers, addChat, onlineUsers } = useAppStore();
  
  const [step, setStep] = useState<'select' | 'details'>('select');
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [groupName, setGroupName] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);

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

  const toggleUserSelection = (userId: string) => {
    setSelectedUsers((prev) =>
      prev.includes(userId)
        ? prev.filter((id) => id !== userId)
        : [...prev, userId]
    );
  };

  const handleNext = () => {
    if (selectedUsers.length < 1) {
      Alert.alert('Error', 'Please select at least 1 participant');
      return;
    }
    setStep('details');
  };

  const handleCreateGroup = async () => {
    if (!groupName.trim()) {
      Alert.alert('Error', 'Please enter a group name');
      return;
    }

    if (!currentUser) return;

    setIsCreating(true);
    try {
      const chat = await chatApi.create({
        participants: [currentUser.id, ...selectedUsers],
        is_group: true,
        group_name: groupName.trim(),
        created_by: currentUser.id,
      });

      addChat(chat);
      router.replace(`/chat/${chat.id}`);
    } catch (error) {
      console.error('Error creating group:', error);
      Alert.alert('Error', 'Failed to create group');
    } finally {
      setIsCreating(false);
    }
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#25D366" />
      </View>
    );
  }

  if (step === 'details') {
    return (
      <>
        <Stack.Screen
          options={{
            headerTitle: 'New Group',
            headerLeft: () => (
              <TouchableOpacity onPress={() => setStep('select')} style={styles.backButton}>
                <Ionicons name="arrow-back" size={24} color="#fff" />
              </TouchableOpacity>
            ),
          }}
        />
        <View style={styles.container}>
          <View style={styles.groupDetailsContainer}>
            <TouchableOpacity style={styles.groupImagePicker}>
              <Ionicons name="camera" size={32} color="#999" />
            </TouchableOpacity>
            <TextInput
              style={styles.groupNameInput}
              placeholder="Group name"
              placeholderTextColor="#666"
              value={groupName}
              onChangeText={setGroupName}
              maxLength={50}
            />
          </View>

          <Text style={styles.sectionTitle}>
            Participants: {selectedUsers.length}
          </Text>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.selectedUsersScroll}
          >
            {selectedUsers.map((userId) => {
              const user = users[userId];
              return (
                <View key={userId} style={styles.selectedUserChip}>
                  <Avatar user={user} size={40} />
                  <Text style={styles.selectedUserName} numberOfLines={1}>
                    {user?.name?.split(' ')[0]}
                  </Text>
                </View>
              );
            })}
          </ScrollView>

          <TouchableOpacity
            style={[styles.createButton, isCreating && styles.buttonDisabled]}
            onPress={handleCreateGroup}
            disabled={isCreating}
          >
            {isCreating ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Ionicons name="checkmark" size={24} color="#fff" />
                <Text style={styles.createButtonText}>Create Group</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </>
    );
  }

  return (
    <>
      <Stack.Screen
        options={{
          headerTitle: 'Add Participants',
          headerRight: () =>
            selectedUsers.length > 0 ? (
              <TouchableOpacity onPress={handleNext} style={styles.nextButton}>
                <Text style={styles.nextButtonText}>Next</Text>
                <Ionicons name="arrow-forward" size={20} color="#25D366" />
              </TouchableOpacity>
            ) : null,
        }}
      />
      <View style={styles.container}>
        {/* Selected Users */}
        {selectedUsers.length > 0 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.selectedContainer}
            contentContainerStyle={styles.selectedContent}
          >
            {selectedUsers.map((userId) => {
              const user = users[userId];
              return (
                <TouchableOpacity
                  key={userId}
                  style={styles.selectedUser}
                  onPress={() => toggleUserSelection(userId)}
                >
                  <Avatar user={user} size={50} />
                  <View style={styles.removeIcon}>
                    <Ionicons name="close" size={12} color="#fff" />
                  </View>
                  <Text style={styles.selectedName} numberOfLines={1}>
                    {user?.name?.split(' ')[0]}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}

        {/* Search */}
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

        {/* User List */}
        <FlatList
          data={filteredUsers}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.userItem}
              onPress={() => toggleUserSelection(item.id)}
            >
              <UserListItem
                user={item}
                onPress={() => toggleUserSelection(item.id)}
                isOnline={onlineUsers.has(item.id)}
                rightElement={
                  <View
                    style={[
                      styles.checkbox,
                      selectedUsers.includes(item.id) && styles.checkboxSelected,
                    ]}
                  >
                    {selectedUsers.includes(item.id) && (
                      <Ionicons name="checkmark" size={16} color="#fff" />
                    )}
                  </View>
                }
              />
            </TouchableOpacity>
          )}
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
  backButton: {
    padding: 8,
    marginRight: 8,
  },
  nextButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
  },
  nextButtonText: {
    color: '#25D366',
    fontSize: 16,
    fontWeight: '500',
    marginRight: 4,
  },
  selectedContainer: {
    maxHeight: 100,
    borderBottomWidth: 0.5,
    borderBottomColor: '#2a2a2a',
  },
  selectedContent: {
    padding: 12,
  },
  selectedUser: {
    alignItems: 'center',
    marginRight: 16,
    width: 60,
  },
  removeIcon: {
    position: 'absolute',
    top: 0,
    right: 0,
    backgroundColor: '#666',
    borderRadius: 10,
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedName: {
    color: '#fff',
    fontSize: 12,
    marginTop: 4,
    textAlign: 'center',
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
  userItem: {
    // Wrapper for touch effect
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#666',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxSelected: {
    backgroundColor: '#25D366',
    borderColor: '#25D366',
  },
  groupDetailsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 0.5,
    borderBottomColor: '#2a2a2a',
  },
  groupImagePicker: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: '#2a2a2a',
    alignItems: 'center',
    justifyContent: 'center',
  },
  groupNameInput: {
    flex: 1,
    marginLeft: 16,
    fontSize: 18,
    color: '#fff',
    borderBottomWidth: 2,
    borderBottomColor: '#25D366',
    paddingVertical: 8,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#999',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  selectedUsersScroll: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  selectedUserChip: {
    alignItems: 'center',
    marginRight: 16,
  },
  selectedUserName: {
    color: '#fff',
    fontSize: 12,
    marginTop: 4,
    maxWidth: 60,
    textAlign: 'center',
  },
  createButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#25D366',
    margin: 20,
    padding: 16,
    borderRadius: 12,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  createButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
});
