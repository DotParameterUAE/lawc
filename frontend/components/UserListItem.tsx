import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { Avatar } from './Avatar';
import { User } from '../store';

interface UserListItemProps {
  user: User;
  onPress: () => void;
  isOnline?: boolean;
  subtitle?: string;
  rightElement?: React.ReactNode;
}

export const UserListItem: React.FC<UserListItemProps> = ({
  user,
  onPress,
  isOnline = false,
  subtitle,
  rightElement,
}) => {
  return (
    <TouchableOpacity style={styles.container} onPress={onPress} activeOpacity={0.7}>
      <Avatar user={user} size={50} showOnlineStatus isOnline={isOnline} />
      <View style={styles.content}>
        <Text style={styles.name} numberOfLines={1}>
          {user.name}
        </Text>
        <Text style={styles.subtitle} numberOfLines={1}>
          {subtitle || user.bio || 'Hey there! I am using WhatsApp'}
        </Text>
      </View>
      {rightElement}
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
  },
  name: {
    fontSize: 17,
    fontWeight: '500',
    color: '#fff',
    marginBottom: 2,
  },
  subtitle: {
    fontSize: 14,
    color: '#999',
  },
});
