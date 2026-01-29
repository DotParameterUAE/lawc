import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Alert,
  TextInput,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAppStore, Status, User } from '../../store';
import { statusApi, userApi } from '../../services/api';
import { Avatar } from '../../components';
import { format, formatDistanceToNow } from 'date-fns';

interface StatusGroup {
  user: User;
  statuses: Status[];
}

export default function StatusScreen() {
  const { currentUser, statuses, setStatuses, addStatus } = useAppStore();
  const [refreshing, setRefreshing] = useState(false);
  const [contactStatuses, setContactStatuses] = useState<StatusGroup[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newStatusText, setNewStatusText] = useState('');
  const [selectedColor, setSelectedColor] = useState('#075E54');

  const colors = ['#075E54', '#128C7E', '#25D366', '#34B7F1', '#9C27B0', '#E91E63', '#FF5722', '#795548'];

  const loadStatuses = useCallback(async () => {
    if (!currentUser) return;

    try {
      // Load own statuses
      const ownStatuses = await statusApi.getUserStatuses(currentUser.id);
      setStatuses(currentUser.id, ownStatuses);

      // Load contacts' statuses
      const contacts = await statusApi.getContactsStatuses(currentUser.id);
      setContactStatuses(contacts);
    } catch (error) {
      console.error('Error loading statuses:', error);
    }
  }, [currentUser]);

  useEffect(() => {
    loadStatuses();
  }, [loadStatuses]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadStatuses();
    setRefreshing(false);
  };

  const handleAddStatus = async () => {
    if (!newStatusText.trim() || !currentUser) return;

    try {
      const status = await statusApi.create({
        user_id: currentUser.id,
        content: newStatusText.trim(),
        media_type: 'text',
        background_color: selectedColor,
      });
      addStatus(status);
      setNewStatusText('');
      setShowAddModal(false);
      loadStatuses();
    } catch (error) {
      console.error('Error creating status:', error);
      Alert.alert('Error', 'Failed to create status');
    }
  };

  const myStatuses = currentUser ? statuses[currentUser.id] || [] : [];

  const renderMyStatus = () => (
    <TouchableOpacity
      style={styles.myStatusContainer}
      onPress={() => myStatuses.length > 0 ? null : setShowAddModal(true)}
    >
      <View style={styles.myStatusAvatar}>
        <Avatar user={currentUser} size={55} />
        {myStatuses.length === 0 && (
          <View style={styles.addBadge}>
            <Ionicons name="add" size={16} color="#fff" />
          </View>
        )}
      </View>
      <View style={styles.myStatusInfo}>
        <Text style={styles.myStatusTitle}>My Status</Text>
        <Text style={styles.myStatusSubtitle}>
          {myStatuses.length > 0
            ? `${myStatuses.length} status${myStatuses.length > 1 ? 'es' : ''}`
            : 'Tap to add status update'}
        </Text>
      </View>
      <TouchableOpacity style={styles.addButton} onPress={() => setShowAddModal(true)}>
        <Ionicons name="add-circle" size={24} color="#25D366" />
      </TouchableOpacity>
    </TouchableOpacity>
  );

  const renderStatusItem = ({ item }: { item: StatusGroup }) => (
    <TouchableOpacity style={styles.statusItem}>
      <View style={styles.statusRing}>
        <Avatar user={item.user} size={50} />
      </View>
      <View style={styles.statusInfo}>
        <Text style={styles.statusName}>{item.user.name}</Text>
        <Text style={styles.statusTime}>
          {formatDistanceToNow(new Date(item.statuses[0].created_at), { addSuffix: true })}
        </Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <FlatList
        data={contactStatuses}
        keyExtractor={(item) => item.user.id}
        ListHeaderComponent={
          <>
            {renderMyStatus()}
            {contactStatuses.length > 0 && (
              <Text style={styles.sectionTitle}>Recent updates</Text>
            )}
          </>
        }
        renderItem={renderStatusItem}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="radio-button-on-outline" size={60} color="#333" />
            <Text style={styles.emptyText}>No status updates</Text>
            <Text style={styles.emptySubtext}>
              Status updates from your contacts will appear here
            </Text>
          </View>
        }
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#25D366"
          />
        }
      />

      {/* Add Status Modal */}
      <Modal
        visible={showAddModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowAddModal(false)}
      >
        <View style={styles.modalContainer}>
          <View style={[styles.modalContent, { backgroundColor: selectedColor }]}>
            <View style={styles.modalHeader}>
              <TouchableOpacity onPress={() => setShowAddModal(false)}>
                <Ionicons name="close" size={28} color="#fff" />
              </TouchableOpacity>
              <TouchableOpacity onPress={handleAddStatus}>
                <Ionicons name="send" size={28} color="#fff" />
              </TouchableOpacity>
            </View>

            <View style={styles.statusInputContainer}>
              <TextInput
                style={styles.statusInput}
                placeholder="Type a status..."
                placeholderTextColor="rgba(255,255,255,0.7)"
                value={newStatusText}
                onChangeText={setNewStatusText}
                multiline
                maxLength={700}
                autoFocus
              />
            </View>

            <View style={styles.colorPicker}>
              {colors.map((color) => (
                <TouchableOpacity
                  key={color}
                  style={[
                    styles.colorOption,
                    { backgroundColor: color },
                    selectedColor === color && styles.colorOptionSelected,
                  ]}
                  onPress={() => setSelectedColor(color)}
                />
              ))}
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212',
  },
  myStatusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 0.5,
    borderBottomColor: '#2a2a2a',
  },
  myStatusAvatar: {
    position: 'relative',
  },
  addBadge: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#25D366',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#121212',
  },
  myStatusInfo: {
    flex: 1,
    marginLeft: 12,
  },
  myStatusTitle: {
    fontSize: 17,
    fontWeight: '500',
    color: '#fff',
  },
  myStatusSubtitle: {
    fontSize: 14,
    color: '#999',
    marginTop: 2,
  },
  addButton: {
    padding: 8,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#999',
    paddingHorizontal: 16,
    paddingVertical: 12,
    textTransform: 'uppercase',
  },
  statusItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    paddingHorizontal: 16,
  },
  statusRing: {
    borderWidth: 2,
    borderColor: '#25D366',
    borderRadius: 28,
    padding: 2,
  },
  statusInfo: {
    marginLeft: 12,
  },
  statusName: {
    fontSize: 17,
    fontWeight: '500',
    color: '#fff',
  },
  statusTime: {
    fontSize: 13,
    color: '#999',
    marginTop: 2,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 60,
    paddingHorizontal: 40,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '500',
    color: '#fff',
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
    marginTop: 8,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.9)',
  },
  modalContent: {
    flex: 1,
    padding: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 40,
  },
  statusInputContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statusInput: {
    fontSize: 24,
    color: '#fff',
    textAlign: 'center',
    width: '100%',
  },
  colorPicker: {
    flexDirection: 'row',
    justifyContent: 'center',
    paddingBottom: 40,
  },
  colorOption: {
    width: 32,
    height: 32,
    borderRadius: 16,
    marginHorizontal: 6,
  },
  colorOptionSelected: {
    borderWidth: 3,
    borderColor: '#fff',
  },
});
