import React from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { User } from '../store';

interface AvatarProps {
  user?: User | null;
  size?: number;
  showOnlineStatus?: boolean;
  isOnline?: boolean;
  onPress?: () => void;
}

export const Avatar: React.FC<AvatarProps> = ({
  user,
  size = 50,
  showOnlineStatus = false,
  isOnline = false,
  onPress,
}) => {
  const initials = user?.name
    ? user.name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2)
    : '?';

  const Container = onPress ? TouchableOpacity : View;

  return (
    <Container onPress={onPress} style={[styles.container, { width: size, height: size }]}>
      {user?.profile_picture ? (
        <Image
          source={{ uri: user.profile_picture }}
          style={[styles.image, { width: size, height: size, borderRadius: size / 2 }]}
        />
      ) : (
        <View
          style={[
            styles.placeholder,
            { width: size, height: size, borderRadius: size / 2 },
          ]}
        >
          <Text style={[styles.initials, { fontSize: size * 0.4 }]}>{initials}</Text>
        </View>
      )}
      {showOnlineStatus && (
        <View
          style={[
            styles.onlineIndicator,
            {
              backgroundColor: isOnline ? '#25D366' : '#999',
              width: size * 0.3,
              height: size * 0.3,
              borderRadius: size * 0.15,
              right: 0,
              bottom: 0,
            },
          ]}
        />
      )}
    </Container>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'relative',
  },
  image: {
    backgroundColor: '#2a2a2a',
  },
  placeholder: {
    backgroundColor: '#075E54',
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    color: '#fff',
    fontWeight: '600',
  },
  onlineIndicator: {
    position: 'absolute',
    borderWidth: 2,
    borderColor: '#121212',
  },
});
