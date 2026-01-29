import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Message, useAppStore } from '../store';
import { format } from 'date-fns';

interface MessageBubbleProps {
  message: Message;
  isOwn: boolean;
  showSender?: boolean;
  onLongPress?: () => void;
  onReply?: () => void;
}

export const MessageBubble: React.FC<MessageBubbleProps> = ({
  message,
  isOwn,
  showSender = false,
  onLongPress,
  onReply,
}) => {
  const { users } = useAppStore();
  const sender = users[message.sender_id];

  const getStatusIcon = () => {
    if (!isOwn) return null;
    
    switch (message.status) {
      case 'sent':
        return <Ionicons name="checkmark" size={14} color="#999" />;
      case 'delivered':
        return <Ionicons name="checkmark-done" size={14} color="#999" />;
      case 'seen':
        return <Ionicons name="checkmark-done" size={14} color="#53bdeb" />;
      default:
        return <Ionicons name="time-outline" size={14} color="#999" />;
    }
  };

  if (message.is_deleted) {
    return (
      <View style={[styles.container, isOwn ? styles.ownContainer : styles.otherContainer]}>
        <View style={[styles.bubble, styles.deletedBubble]}>
          <Ionicons name="ban-outline" size={14} color="#999" />
          <Text style={styles.deletedText}>This message was deleted</Text>
        </View>
      </View>
    );
  }

  return (
    <TouchableOpacity
      style={[styles.container, isOwn ? styles.ownContainer : styles.otherContainer]}
      onLongPress={onLongPress}
      activeOpacity={0.8}
    >
      <View style={[styles.bubble, isOwn ? styles.ownBubble : styles.otherBubble]}>
        {showSender && !isOwn && (
          <Text style={styles.senderName}>{sender?.name || 'Unknown'}</Text>
        )}
        
        {message.reply_to && (
          <View style={styles.replyContainer}>
            <View style={styles.replyBar} />
            <Text style={styles.replyText} numberOfLines={1}>
              Replying to a message
            </Text>
          </View>
        )}
        
        {message.forwarded_from && (
          <View style={styles.forwardedContainer}>
            <Ionicons name="arrow-redo" size={12} color="#999" />
            <Text style={styles.forwardedText}>Forwarded</Text>
          </View>
        )}
        
        {message.message_type === 'image' && message.media_url && (
          <View style={styles.mediaContainer}>
            <Ionicons name="image" size={40} color="#25D366" />
            <Text style={styles.mediaText}>Photo</Text>
          </View>
        )}
        
        <Text style={[styles.messageText, isOwn ? styles.ownText : styles.otherText]}>
          {message.content}
        </Text>
        
        <View style={styles.footer}>
          {message.is_edited && (
            <Text style={styles.editedText}>edited</Text>
          )}
          <Text style={styles.time}>
            {format(new Date(message.created_at), 'HH:mm')}
          </Text>
          {getStatusIcon()}
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 12,
    paddingVertical: 2,
    maxWidth: '85%',
  },
  ownContainer: {
    alignSelf: 'flex-end',
  },
  otherContainer: {
    alignSelf: 'flex-start',
  },
  bubble: {
    padding: 8,
    paddingHorizontal: 12,
    borderRadius: 16,
    minWidth: 80,
  },
  ownBubble: {
    backgroundColor: '#005C4B',
    borderBottomRightRadius: 4,
  },
  otherBubble: {
    backgroundColor: '#202C33',
    borderBottomLeftRadius: 4,
  },
  deletedBubble: {
    backgroundColor: '#202C33',
    flexDirection: 'row',
    alignItems: 'center',
  },
  deletedText: {
    color: '#999',
    fontStyle: 'italic',
    marginLeft: 4,
    fontSize: 14,
  },
  senderName: {
    fontSize: 13,
    fontWeight: '600',
    color: '#25D366',
    marginBottom: 2,
  },
  replyContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.2)',
    padding: 6,
    borderRadius: 8,
    marginBottom: 4,
  },
  replyBar: {
    width: 3,
    height: '100%',
    backgroundColor: '#25D366',
    borderRadius: 2,
    marginRight: 8,
  },
  replyText: {
    color: '#aaa',
    fontSize: 12,
  },
  forwardedContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  forwardedText: {
    color: '#999',
    fontSize: 11,
    fontStyle: 'italic',
    marginLeft: 4,
  },
  mediaContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    backgroundColor: 'rgba(0,0,0,0.2)',
    borderRadius: 8,
    marginBottom: 4,
  },
  mediaText: {
    color: '#fff',
    marginTop: 4,
  },
  messageText: {
    fontSize: 15,
    lineHeight: 20,
  },
  ownText: {
    color: '#fff',
  },
  otherText: {
    color: '#fff',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginTop: 2,
  },
  editedText: {
    fontSize: 11,
    color: '#999',
    fontStyle: 'italic',
    marginRight: 4,
  },
  time: {
    fontSize: 11,
    color: '#999',
    marginRight: 4,
  },
});
