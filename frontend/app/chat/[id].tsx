import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useLocalSearchParams, useRouter, Stack } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAppStore, Message } from '../../store';
import { chatApi, messageApi, userApi } from '../../services/api';
import { socketService } from '../../services/socket';
import { MessageBubble, MessageInput, Avatar } from '../../components';

export default function ChatScreen() {
  const { id: chatId } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const flatListRef = useRef<FlatList>(null);
  
  const {
    currentUser,
    users,
    messages,
    setMessages,
    addMessage,
    typingUsers,
    onlineUsers,
    activeChat,
    setActiveChat,
  } = useAppStore();

  const [isLoading, setIsLoading] = useState(true);
  const [chat, setChat] = useState<any>(null);

  const chatMessages = chatId ? messages[chatId] || [] : [];
  const typingInChat = chatId ? typingUsers[chatId] || [] : [];

  // Get other user for 1-to-1 chats
  const otherUserId = chat?.participants?.find((id: string) => id !== currentUser?.id);
  const otherUser = otherUserId ? users[otherUserId] : null;
  const isOtherOnline = otherUserId ? onlineUsers.has(otherUserId) : false;

  const displayName = chat?.is_group ? chat.group_name : otherUser?.name || 'Chat';

  const loadChat = useCallback(async () => {
    if (!chatId) return;

    try {
      setIsLoading(true);
      
      // Load chat details
      const chatData = await chatApi.get(chatId);
      setChat(chatData);
      setActiveChat(chatData);

      // Load users if needed
      const allUsers = await userApi.getAll();
      useAppStore.getState().setUsers(allUsers);

      // Load messages
      const msgs = await messageApi.getMessages(chatId);
      setMessages(chatId, msgs);

      // Join socket room
      socketService.joinChat(chatId);

      // Mark messages as seen
      if (currentUser) {
        msgs.forEach((msg: Message) => {
          if (msg.sender_id !== currentUser.id && msg.status !== 'seen') {
            socketService.markSeen(msg.id, currentUser.id);
          }
        });
      }
    } catch (error) {
      console.error('Error loading chat:', error);
      Alert.alert('Error', 'Failed to load chat');
    } finally {
      setIsLoading(false);
    }
  }, [chatId, currentUser]);

  useEffect(() => {
    loadChat();

    return () => {
      if (chatId) {
        socketService.leaveChat(chatId);
        setActiveChat(null);
      }
    };
  }, [loadChat]);

  const handleSend = (text: string) => {
    if (!currentUser || !chatId) return;

    const messageData = {
      chat_id: chatId,
      sender_id: currentUser.id,
      content: text,
      message_type: 'text',
    };

    socketService.sendMessage(messageData);
  };

  const handleTypingStart = () => {
    if (currentUser && chatId) {
      socketService.startTyping(chatId, currentUser.id);
    }
  };

  const handleTypingStop = () => {
    if (currentUser && chatId) {
      socketService.stopTyping(chatId, currentUser.id);
    }
  };

  const handleMessageLongPress = (message: Message) => {
    const options = ['Cancel'];
    const actions: (() => void)[] = [() => {}];

    if (message.sender_id === currentUser?.id) {
      options.unshift('Delete for Everyone', 'Delete for Me', 'Edit');
      actions.unshift(
        async () => {
          await messageApi.delete(message.id, true);
          loadChat();
        },
        async () => {
          await messageApi.delete(message.id, false, currentUser?.id);
          loadChat();
        },
        () => {
          Alert.prompt('Edit Message', 'Enter new message:', async (newText) => {
            if (newText) {
              await messageApi.update(message.id, { content: newText });
              loadChat();
            }
          }, 'plain-text', message.content);
        }
      );
    } else {
      options.unshift('Reply', 'Forward');
      actions.unshift(
        () => {/* Reply functionality */},
        () => {/* Forward functionality */}
      );
    }

    Alert.alert('Message Options', '', 
      options.map((opt, idx) => ({
        text: opt,
        style: opt === 'Cancel' ? 'cancel' : opt.includes('Delete') ? 'destructive' : 'default',
        onPress: actions[idx],
      }))
    );
  };

  const renderTypingIndicator = () => {
    if (typingInChat.length === 0) return null;

    const typingNames = typingInChat
      .filter(id => id !== currentUser?.id)
      .map(id => users[id]?.name?.split(' ')[0] || 'Someone');

    if (typingNames.length === 0) return null;

    return (
      <View style={styles.typingContainer}>
        <Text style={styles.typingText}>
          {typingNames.join(', ')} {typingNames.length === 1 ? 'is' : 'are'} typing...
        </Text>
      </View>
    );
  };

  const getHeaderSubtitle = () => {
    if (chat?.is_group) {
      return `${chat.participants?.length || 0} participants`;
    }
    return isOtherOnline ? 'online' : 'offline';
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
          headerTitle: () => (
            <TouchableOpacity style={styles.headerTitle}>
              <Avatar
                user={chat?.is_group ? { name: chat.group_name, profile_picture: chat.group_picture } : otherUser}
                size={36}
                showOnlineStatus={!chat?.is_group}
                isOnline={isOtherOnline}
              />
              <View style={styles.headerInfo}>
                <Text style={styles.headerName} numberOfLines={1}>
                  {displayName}
                </Text>
                <Text style={styles.headerStatus}>{getHeaderSubtitle()}</Text>
              </View>
            </TouchableOpacity>
          ),
          headerRight: () => (
            <View style={styles.headerActions}>
              <TouchableOpacity style={styles.headerButton}>
                <Ionicons name="videocam" size={22} color="#fff" />
              </TouchableOpacity>
              <TouchableOpacity style={styles.headerButton}>
                <Ionicons name="call" size={20} color="#fff" />
              </TouchableOpacity>
              <TouchableOpacity style={styles.headerButton}>
                <Ionicons name="ellipsis-vertical" size={20} color="#fff" />
              </TouchableOpacity>
            </View>
          ),
        }}
      />
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={90}
      >
        <FlatList
          ref={flatListRef}
          data={chatMessages}
          keyExtractor={(item) => item.id}
          renderItem={({ item, index }) => (
            <MessageBubble
              message={item}
              isOwn={item.sender_id === currentUser?.id}
              showSender={chat?.is_group && item.sender_id !== currentUser?.id}
              onLongPress={() => handleMessageLongPress(item)}
            />
          )}
          contentContainerStyle={styles.messageList}
          onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
          ListFooterComponent={renderTypingIndicator}
          inverted={false}
        />
        <MessageInput
          onSend={handleSend}
          onTypingStart={handleTypingStart}
          onTypingStop={handleTypingStop}
        />
      </KeyboardAvoidingView>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0b141a',
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#121212',
  },
  headerTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: -8,
  },
  headerInfo: {
    marginLeft: 10,
  },
  headerName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
    maxWidth: 150,
  },
  headerStatus: {
    fontSize: 12,
    color: '#aaa',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerButton: {
    padding: 8,
    marginLeft: 4,
  },
  messageList: {
    paddingVertical: 8,
  },
  typingContainer: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  typingText: {
    color: '#999',
    fontSize: 12,
    fontStyle: 'italic',
  },
});
