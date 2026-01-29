import axios from 'axios';
import { Platform } from 'react-native';
import { User, Chat, Message, Status } from '../store';

// For web, use relative URL to leverage proxy. For native, use the backend URL directly.
const getBaseUrl = () => {
  if (Platform.OS === 'web') {
    // Use relative path for web to leverage the ingress proxy
    return '/api';
  }
  // For native apps, use the full URL
  const backendUrl = process.env.EXPO_PUBLIC_BACKEND_URL || 'http://localhost:8001';
  return `${backendUrl}/api`;
};

const api = axios.create({
  baseURL: getBaseUrl(),
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000,
});

// User APIs
export const userApi = {
  create: async (data: Partial<User>) => {
    const response = await api.post<User>('/users', data);
    return response.data;
  },
  
  get: async (userId: string) => {
    const response = await api.get<User>(`/users/${userId}`);
    return response.data;
  },
  
  getByClerkId: async (clerkId: string) => {
    const response = await api.get<User>(`/users/clerk/${clerkId}`);
    return response.data;
  },
  
  update: async (userId: string, data: Partial<User>) => {
    const response = await api.put<User>(`/users/${userId}`, data);
    return response.data;
  },
  
  getAll: async (excludeUserId?: string) => {
    const params = excludeUserId ? { exclude_user_id: excludeUserId } : {};
    const response = await api.get<User[]>('/users', { params });
    return response.data;
  },
  
  block: async (userId: string, blockedUserId: string) => {
    const response = await api.post(`/users/${userId}/block/${blockedUserId}`);
    return response.data;
  },
  
  unblock: async (userId: string, blockedUserId: string) => {
    const response = await api.post(`/users/${userId}/unblock/${blockedUserId}`);
    return response.data;
  },
};

// Chat APIs
export const chatApi = {
  create: async (data: Partial<Chat>) => {
    const response = await api.post<Chat>('/chats', data);
    return response.data;
  },
  
  getUserChats: async (userId: string) => {
    const response = await api.get<Chat[]>(`/chats/user/${userId}`);
    return response.data;
  },
  
  get: async (chatId: string) => {
    const response = await api.get<Chat>(`/chats/${chatId}`);
    return response.data;
  },
  
  updateGroup: async (chatId: string, data: Partial<Chat>) => {
    const response = await api.put<Chat>(`/chats/${chatId}/group`, data);
    return response.data;
  },
  
  addParticipant: async (chatId: string, userId: string) => {
    const response = await api.post(`/chats/${chatId}/participants/${userId}`);
    return response.data;
  },
  
  removeParticipant: async (chatId: string, userId: string) => {
    const response = await api.delete(`/chats/${chatId}/participants/${userId}`);
    return response.data;
  },
  
  makeAdmin: async (chatId: string, userId: string) => {
    const response = await api.post(`/chats/${chatId}/admins/${userId}`);
    return response.data;
  },
  
  removeAdmin: async (chatId: string, userId: string) => {
    const response = await api.delete(`/chats/${chatId}/admins/${userId}`);
    return response.data;
  },
  
  mute: async (chatId: string, userId: string) => {
    const response = await api.post(`/chats/${chatId}/mute/${userId}`);
    return response.data;
  },
  
  unmute: async (chatId: string, userId: string) => {
    const response = await api.post(`/chats/${chatId}/unmute/${userId}`);
    return response.data;
  },
};

// Message APIs
export const messageApi = {
  getMessages: async (chatId: string, limit = 50, before?: string) => {
    const params: any = { limit };
    if (before) params.before = before;
    const response = await api.get<Message[]>(`/messages/${chatId}`, { params });
    return response.data;
  },
  
  create: async (data: Partial<Message>) => {
    const response = await api.post<Message>('/messages', data);
    return response.data;
  },
  
  update: async (messageId: string, data: Partial<Message>) => {
    const response = await api.put<Message>(`/messages/${messageId}`, data);
    return response.data;
  },
  
  delete: async (messageId: string, forEveryone = false, userId?: string) => {
    const params: any = { for_everyone: forEveryone };
    if (userId) params.user_id = userId;
    const response = await api.delete(`/messages/${messageId}`, { params });
    return response.data;
  },
  
  search: async (chatId: string, query: string) => {
    const response = await api.get<Message[]>(`/messages/search/${chatId}`, {
      params: { query }
    });
    return response.data;
  },
};

// Status APIs
export const statusApi = {
  create: async (data: Partial<Status>) => {
    const response = await api.post<Status>('/status', data);
    return response.data;
  },
  
  getUserStatuses: async (userId: string) => {
    const response = await api.get<Status[]>(`/status/user/${userId}`);
    return response.data;
  },
  
  getContactsStatuses: async (userId: string) => {
    const response = await api.get<{ user: User; statuses: Status[] }[]>(
      `/status/contacts/${userId}`
    );
    return response.data;
  },
  
  view: async (statusId: string, userId: string) => {
    const response = await api.post(`/status/${statusId}/view/${userId}`);
    return response.data;
  },
  
  delete: async (statusId: string) => {
    const response = await api.delete(`/status/${statusId}`);
    return response.data;
  },
};

// Upload API
export const uploadApi = {
  upload: async (file: any) => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await api.post('/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },
};

export default api;
