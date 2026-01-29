import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Avatar } from './Avatar';
import { Chat, User, useAppStore } from '../store';
import { format, isToday, isYesterday } from 'date-fns';

interface ChatListItemProps {
  chat: Chat;
  onPress: () => void;
}

export const ChatListItem: React.FC<ChatListItemProps> = ({ chat, onPress }) => {
  const { users, currentUser, onlineUsers } = useAppStore();

  // Get the other user for 1-to-1 chats
  const otherUserId = chat.participants.find((id) => id !== currentUser?.id);
  const otherUser = otherUserId ? users[otherUserId] : null;
  const isOnline = otherUserId ? onlineUsers.has(otherUserId) : false;

  const displayName = chat.is_group ? chat.group_name : otherUser?.name || 'Unknown';
  const displayUser = chat.is_group ? { name: chat.group_name || 'Group', profile_picture: chat.group_picture } : otherUser;

  const formatTime = (dateStr?: string) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    if (isToday(date)) {
      return format(date, 'HH:mm');
    } else if (isYesterday(date)) {
      return 'Yesterday';
    } else {
      return format(date, 'dd/MM/yy');
    }
  };

  const getMessagePreview = () => {
    if (!chat.last_message) return '';
    
    const prefix = chat.is_group && chat.last_message.sender_id !== currentUser?.id
      ? `${users[chat.last_message.sender_id]?.name?.split(' ')[0] || 'Someone'}: `
      : '';
    
    if (chat.last_message.message_type === 'image') {
      return `${prefix}📷 Photo`;
    } else if (chat.last_message.message_type === 'video') {
      return `${prefix}🎥 Video`;
    } else if (chat.last_message.message_type === 'audio' || chat.last_message.message_type === 'voice_note') {
      return `${prefix}🎵 Audio`;
    } else if (chat.last_message.message_type === 'document') {
      return `${prefix}📄 Document`;
    }
    return `${prefix}${chat.last_message.content}`;
  };

  const isMuted = currentUser?.id && chat.muted_by?.includes(currentUser.id);

  return (
    <TouchableOpacity style={styles.container} onPress={onPress} activeOpacity={0.7}>
      <Avatar
        user={displayUser as User}
        size={55}
        showOnlineStatus={!chat.is_group}
        isOnline={isOnline}
      />
      <View style={styles.content}>
        <View style={styles.header}>
          <Text style={styles.name} numberOfLines={1}>
            {displayName}
          </Text>
          <Text style={styles.time}>{formatTime(chat.last_message_time)}</Text>
        </View>
        <View style={styles.footer}>
          <Text style={styles.message} numberOfLines={1}>
            {getMessagePreview()}
          </Text>
          {isMuted && (
            <Ionicons name="volume-mute" size={16} color="#999" style={styles.muteIcon} />
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    padding: 12,
    paddingHorizontal: 16,
    alignItems: 'center',
    backgroundColor: '#121212',
  },
  content: {
    flex: 1,
    marginLeft: 12,
    borderBottomWidth: 0.5,
    borderBottomColor: '#2a2a2a',
    paddingBottom: 12,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  name: {
    fontSize: 17,
    fontWeight: '500',
    color: '#fff',
    flex: 1,
    marginRight: 8,
  },
  time: {
    fontSize: 12,
    color: '#999',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  message: {
    fontSize: 14,
    color: '#999',
    flex: 1,
  },
  muteIcon: {
    marginLeft: 8,
  },
});
