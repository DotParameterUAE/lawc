import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface User {
  id: string;
  clerk_id?: string;
  phone?: string;
  email?: string;
  name: string;
  bio?: string;
  profile_picture?: string;
  last_seen?: string;
  is_online?: boolean;
  created_at?: string;
  contacts?: string[];
  blocked_users?: string[];
  fcm_token?: string;
}

export interface Message {
  id: string;
  chat_id: string;
  sender_id: string;
  content: string;
  message_type: 'text' | 'image' | 'video' | 'audio' | 'document' | 'voice_note';
  media_url?: string;
  reply_to?: string;
  forwarded_from?: string;
  status: 'sent' | 'delivered' | 'seen';
  delivered_to: string[];
  seen_by: string[];
  is_edited: boolean;
  is_deleted: boolean;
  deleted_for: string[];
  created_at: string;
  updated_at: string;
}

export interface Chat {
  id: string;
  is_group: boolean;
  participants: string[];
  group_name?: string;
  group_picture?: string;
  group_description?: string;
  admins: string[];
  created_by: string;
  last_message?: {
    id: string;
    content: string;
    sender_id: string;
    message_type: string;
  };
  last_message_time?: string;
  created_at: string;
  updated_at: string;
  muted_by: string[];
  pinned_by: string[];
}

export interface Status {
  id: string;
  user_id: string;
  content: string;
  media_type: 'text' | 'image' | 'video';
  media_url?: string;
  background_color?: string;
  viewed_by: string[];
  created_at: string;
  expires_at: string;
}

interface AppState {
  // Auth state
  currentUser: User | null;
  isAuthenticated: boolean;
  
  // Users
  users: Record<string, User>;
  
  // Chats
  chats: Chat[];
  activeChat: Chat | null;
  
  // Messages
  messages: Record<string, Message[]>; // chat_id -> messages
  
  // Status/Stories
  statuses: Record<string, Status[]>; // user_id -> statuses
  
  // Online users
  onlineUsers: Set<string>;
  
  // Typing indicators
  typingUsers: Record<string, string[]>; // chat_id -> user_ids
  
  // Actions
  setCurrentUser: (user: User | null) => void;
  setAuthenticated: (auth: boolean) => void;
  addUser: (user: User) => void;
  setUsers: (users: User[]) => void;
  setChats: (chats: Chat[]) => void;
  addChat: (chat: Chat) => void;
  updateChat: (chatId: string, updates: Partial<Chat>) => void;
  setActiveChat: (chat: Chat | null) => void;
  setMessages: (chatId: string, messages: Message[]) => void;
  addMessage: (chatId: string, message: Message) => void;
  updateMessage: (chatId: string, messageId: string, updates: Partial<Message>) => void;
  setUserOnline: (userId: string) => void;
  setUserOffline: (userId: string) => void;
  setTyping: (chatId: string, userId: string) => void;
  clearTyping: (chatId: string, userId: string) => void;
  addStatus: (status: Status) => void;
  setStatuses: (userId: string, statuses: Status[]) => void;
  logout: () => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      // Initial state
      currentUser: null,
      isAuthenticated: false,
      users: {},
      chats: [],
      activeChat: null,
      messages: {},
      statuses: {},
      onlineUsers: new Set(),
      typingUsers: {},
      
      // Actions
      setCurrentUser: (user) => set({ currentUser: user }),
      
      setAuthenticated: (auth) => set({ isAuthenticated: auth }),
      
      addUser: (user) => set((state) => ({
        users: { ...state.users, [user.id]: user }
      })),
      
      setUsers: (users) => set({
        users: users.reduce((acc, user) => ({ ...acc, [user.id]: user }), {})
      }),
      
      setChats: (chats) => set({ chats }),
      
      addChat: (chat) => set((state) => ({
        chats: [chat, ...state.chats.filter(c => c.id !== chat.id)]
      })),
      
      updateChat: (chatId, updates) => set((state) => ({
        chats: state.chats.map(c => 
          c.id === chatId ? { ...c, ...updates } : c
        )
      })),
      
      setActiveChat: (chat) => set({ activeChat: chat }),
      
      setMessages: (chatId, messages) => set((state) => ({
        messages: { ...state.messages, [chatId]: messages }
      })),
      
      addMessage: (chatId, message) => set((state) => {
        const existing = state.messages[chatId] || [];
        // Avoid duplicates
        if (existing.find(m => m.id === message.id)) {
          return state;
        }
        return {
          messages: {
            ...state.messages,
            [chatId]: [...existing, message]
          }
        };
      }),
      
      updateMessage: (chatId, messageId, updates) => set((state) => ({
        messages: {
          ...state.messages,
          [chatId]: (state.messages[chatId] || []).map(m =>
            m.id === messageId ? { ...m, ...updates } : m
          )
        }
      })),
      
      setUserOnline: (userId) => set((state) => {
        const newOnline = new Set(state.onlineUsers);
        newOnline.add(userId);
        return { onlineUsers: newOnline };
      }),
      
      setUserOffline: (userId) => set((state) => {
        const newOnline = new Set(state.onlineUsers);
        newOnline.delete(userId);
        return { onlineUsers: newOnline };
      }),
      
      setTyping: (chatId, userId) => set((state) => {
        const current = state.typingUsers[chatId] || [];
        if (current.includes(userId)) return state;
        return {
          typingUsers: {
            ...state.typingUsers,
            [chatId]: [...current, userId]
          }
        };
      }),
      
      clearTyping: (chatId, userId) => set((state) => ({
        typingUsers: {
          ...state.typingUsers,
          [chatId]: (state.typingUsers[chatId] || []).filter(id => id !== userId)
        }
      })),
      
      addStatus: (status) => set((state) => {
        const userStatuses = state.statuses[status.user_id] || [];
        return {
          statuses: {
            ...state.statuses,
            [status.user_id]: [status, ...userStatuses.filter(s => s.id !== status.id)]
          }
        };
      }),
      
      setStatuses: (userId, statuses) => set((state) => ({
        statuses: { ...state.statuses, [userId]: statuses }
      })),
      
      logout: () => set({
        currentUser: null,
        isAuthenticated: false,
        chats: [],
        activeChat: null,
        messages: {},
        statuses: {},
        onlineUsers: new Set(),
        typingUsers: {}
      })
    }),
    {
      name: 'whatsapp-storage',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        currentUser: state.currentUser,
        isAuthenticated: state.isAuthenticated
      })
    }
  )
);
