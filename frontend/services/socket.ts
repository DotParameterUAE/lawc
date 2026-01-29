import { io, Socket } from 'socket.io-client';
import { Platform } from 'react-native';
import { useAppStore } from '../store';

// For web, use relative URL. For native, use the full backend URL.
const getSocketUrl = () => {
  if (Platform.OS === 'web') {
    // For web, connect to the same origin (leverages proxy)
    return '';
  }
  return process.env.EXPO_PUBLIC_BACKEND_URL || 'http://localhost:8001';
};

class SocketService {
  private socket: Socket | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;

  connect(userId: string) {
    if (this.socket?.connected) {
      return;
    }

    const socketUrl = getSocketUrl();
    this.socket = io(socketUrl, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: this.maxReconnectAttempts,
      reconnectionDelay: 1000,
      path: '/socket.io',
    });

    this.socket.on('connect', () => {
      console.log('Socket connected:', this.socket?.id);
      this.reconnectAttempts = 0;
      // Register user
      this.socket?.emit('register_user', { user_id: userId });
    });

    this.socket.on('disconnect', (reason) => {
      console.log('Socket disconnected:', reason);
    });

    this.socket.on('connect_error', (error) => {
      console.error('Socket connection error:', error);
      this.reconnectAttempts++;
    });

    // Listen for events
    this.setupEventListeners();
  }

  private setupEventListeners() {
    if (!this.socket) return;

    const store = useAppStore.getState();

    // New message received
    this.socket.on('new_message', (message) => {
      console.log('New message received:', message);
      store.addMessage(message.chat_id, message);
      
      // Update chat's last message
      store.updateChat(message.chat_id, {
        last_message: {
          id: message.id,
          content: message.content,
          sender_id: message.sender_id,
          message_type: message.message_type
        },
        last_message_time: message.created_at
      });
    });

    // Message status updates
    this.socket.on('message_sent', (data) => {
      console.log('Message sent confirmation:', data);
    });

    this.socket.on('message_delivered', (data) => {
      const { message_id, user_id } = data;
      const messages = store.messages;
      Object.keys(messages).forEach(chatId => {
        store.updateMessage(chatId, message_id, { status: 'delivered' });
      });
    });

    this.socket.on('message_seen', (data) => {
      const { message_id } = data;
      const messages = store.messages;
      Object.keys(messages).forEach(chatId => {
        store.updateMessage(chatId, message_id, { status: 'seen' });
      });
    });

    // Typing indicators
    this.socket.on('user_typing', (data) => {
      const { user_id, chat_id } = data;
      store.setTyping(chat_id, user_id);
    });

    this.socket.on('user_stopped_typing', (data) => {
      const { user_id, chat_id } = data;
      store.clearTyping(chat_id, user_id);
    });

    // Online status
    this.socket.on('user_online', (data) => {
      store.setUserOnline(data.user_id);
    });

    this.socket.on('user_offline', (data) => {
      store.setUserOffline(data.user_id);
    });
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  joinChat(chatId: string) {
    this.socket?.emit('join_chat', { chat_id: chatId });
  }

  leaveChat(chatId: string) {
    this.socket?.emit('leave_chat', { chat_id: chatId });
  }

  sendMessage(message: {
    chat_id: string;
    sender_id: string;
    content: string;
    message_type?: string;
    media_url?: string;
    reply_to?: string;
    forwarded_from?: string;
  }) {
    this.socket?.emit('send_message', message);
  }

  startTyping(chatId: string, userId: string) {
    this.socket?.emit('typing_start', { chat_id: chatId, user_id: userId });
  }

  stopTyping(chatId: string, userId: string) {
    this.socket?.emit('typing_stop', { chat_id: chatId, user_id: userId });
  }

  markDelivered(messageId: string, userId: string) {
    this.socket?.emit('mark_delivered', { message_id: messageId, user_id: userId });
  }

  markSeen(messageId: string, userId: string) {
    this.socket?.emit('mark_seen', { message_id: messageId, user_id: userId });
  }

  isConnected() {
    return this.socket?.connected || false;
  }
}

export const socketService = new SocketService();
