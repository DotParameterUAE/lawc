import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useRouter, Stack } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useAppStore } from '../../store';
import { userApi } from '../../services/api';
import { Avatar } from '../../components';

export default function EditProfileScreen() {
  const router = useRouter();
  const { currentUser, setCurrentUser } = useAppStore();

  const [name, setName] = useState(currentUser?.name || '');
  const [bio, setBio] = useState(currentUser?.bio || '');
  const [profilePicture, setProfilePicture] = useState(currentUser?.profile_picture || '');
  const [isSaving, setIsSaving] = useState(false);

  const handlePickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.5,
      base64: true,
    });

    if (!result.canceled && result.assets[0].base64) {
      const base64Image = `data:image/jpeg;base64,${result.assets[0].base64}`;
      setProfilePicture(base64Image);
    }
  };

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert('Error', 'Name is required');
      return;
    }

    if (!currentUser) return;

    setIsSaving(true);
    try {
      const updatedUser = await userApi.update(currentUser.id, {
        name: name.trim(),
        bio: bio.trim(),
        profile_picture: profilePicture,
      });

      setCurrentUser(updatedUser);
      router.back();
    } catch (error) {
      console.error('Error updating profile:', error);
      Alert.alert('Error', 'Failed to update profile');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <>
      <Stack.Screen
        options={{
          headerRight: () => (
            <TouchableOpacity onPress={handleSave} disabled={isSaving}>
              {isSaving ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.saveButton}>Save</Text>
              )}
            </TouchableOpacity>
          ),
        }}
      />
      <ScrollView style={styles.container}>
        {/* Profile Picture */}
        <TouchableOpacity style={styles.avatarContainer} onPress={handlePickImage}>
          <Avatar
            user={{ name, profile_picture: profilePicture } as any}
            size={120}
          />
          <View style={styles.cameraIcon}>
            <Ionicons name="camera" size={20} color="#fff" />
          </View>
        </TouchableOpacity>

        {/* Name Input */}
        <View style={styles.inputSection}>
          <View style={styles.inputHeader}>
            <Ionicons name="person-outline" size={20} color="#25D366" />
            <Text style={styles.inputLabel}>Name</Text>
          </View>
          <TextInput
            style={styles.input}
            value={name}
            onChangeText={setName}
            placeholder="Enter your name"
            placeholderTextColor="#666"
            maxLength={50}
          />
          <Text style={styles.hint}>
            This is not your username or pin. This name will be visible to your contacts.
          </Text>
        </View>

        {/* Bio Input */}
        <View style={styles.inputSection}>
          <View style={styles.inputHeader}>
            <Ionicons name="information-circle-outline" size={20} color="#25D366" />
            <Text style={styles.inputLabel}>About</Text>
          </View>
          <TextInput
            style={styles.input}
            value={bio}
            onChangeText={setBio}
            placeholder="Hey there! I am using WhatsApp Clone"
            placeholderTextColor="#666"
            maxLength={140}
            multiline
          />
          <Text style={styles.characterCount}>{bio.length}/140</Text>
        </View>
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212',
  },
  saveButton: {
    color: '#25D366',
    fontSize: 16,
    fontWeight: '600',
  },
  avatarContainer: {
    alignItems: 'center',
    paddingVertical: 30,
  },
  cameraIcon: {
    position: 'absolute',
    bottom: 30,
    right: '35%',
    backgroundColor: '#25D366',
    borderRadius: 20,
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: '#121212',
  },
  inputSection: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 0.5,
    borderBottomColor: '#2a2a2a',
  },
  inputHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  inputLabel: {
    color: '#25D366',
    fontSize: 14,
    marginLeft: 12,
  },
  input: {
    color: '#fff',
    fontSize: 16,
    paddingBottom: 8,
    borderBottomWidth: 2,
    borderBottomColor: '#25D366',
  },
  hint: {
    color: '#666',
    fontSize: 12,
    marginTop: 12,
  },
  characterCount: {
    color: '#666',
    fontSize: 12,
    textAlign: 'right',
    marginTop: 8,
  },
});
