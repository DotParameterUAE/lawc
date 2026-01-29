# WhatsApp Clone - Setup Guide

A full-featured WhatsApp-like real-time chat application built with React Native (Expo) and FastAPI.

## 🏗️ Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                      FRONTEND                                │
│   React Native + Expo (iOS, Android, Web)                   │
│   ├── Expo Router (File-based routing)                      │
│   ├── Zustand (State management)                            │
│   ├── Socket.IO Client (Real-time messaging)                │
│   └── Clerk SDK (Authentication - placeholder)              │
├─────────────────────────────────────────────────────────────┤
│                      BACKEND                                 │
│   FastAPI + Python-SocketIO                                 │
│   ├── REST APIs (CRUD operations)                           │
│   ├── WebSocket (Real-time events)                          │
│   └── Motor (Async MongoDB driver)                          │
├─────────────────────────────────────────────────────────────┤
│                      DATABASE                                │
│   MongoDB                                                    │
│   ├── Users, Chats, Messages                                │
│   ├── Status/Stories                                         │
│   └── Media metadata                                         │
├─────────────────────────────────────────────────────────────┤
│                 EXTERNAL SERVICES                            │
│   ├── Clerk (Authentication)                                 │
│   ├── Firebase Storage (Media files)                        │
│   └── Firebase Cloud Messaging (Push notifications)         │
└─────────────────────────────────────────────────────────────┘
```

## ✨ Features Implemented

### Core Features
- ✅ User registration & profiles
- ✅ 1-to-1 chat
- ✅ Group chat with admin controls
- ✅ Real-time messaging (Socket.IO)
- ✅ Message status (sent, delivered, seen)
- ✅ Typing indicators
- ✅ Online/offline presence
- ✅ Message delete (for me / for everyone)
- ✅ Message edit
- ✅ Reply to message (UI ready)
- ✅ Forward message (UI ready)
- ✅ Status/Stories (24h expiry)
- ✅ Profile editing with image upload
- ✅ Chat search
- ✅ Dark theme UI

### Placeholder Features (Need Configuration)
- 🔲 Clerk authentication (OTP, Social login)
- 🔲 Firebase Storage for media
- 🔲 Push notifications (FCM)
- 🔲 End-to-end encryption

---

## 🔧 Configuration Guide

### 1. Clerk Authentication Setup

**Step 1:** Create Clerk Account
1. Go to [Clerk Dashboard](https://dashboard.clerk.com/)
2. Create a new application
3. Go to **API Keys** section

**Step 2:** Configure Phone Authentication
1. Navigate to **User & Authentication > Email, Phone, Username**
2. Enable "Phone number" as identifier
3. Set up SMS provider (Twilio recommended)

**Step 3:** Add Credentials
Add to `/app/frontend/.env`:
```env
EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_your_key_here
```

**Step 4:** Install Clerk SDK (if using Clerk)
```bash
cd /app/frontend
yarn add @clerk/clerk-expo
```

---

### 2. Firebase Setup

#### A. Create Firebase Project
1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Create a new project or select existing
3. Enable **Google Analytics** (optional)

#### B. Configure Firebase Storage
1. Go to **Storage** in Firebase Console
2. Click "Get started"
3. Choose security rules:
   ```
   rules_version = '2';
   service firebase.storage {
     match /b/{bucket}/o {
       match /{allPaths=**} {
         allow read, write: if request.auth != null;
       }
     }
   }
   ```

#### C. Configure Cloud Messaging (FCM)
1. Go to **Project Settings > Cloud Messaging**
2. Enable Cloud Messaging API
3. For iOS: Upload APNs certificate
4. For Android: Download `google-services.json`

#### D. Add Firebase Config to Frontend
Add to `/app/frontend/.env`:
```env
EXPO_PUBLIC_FIREBASE_API_KEY=your-api-key
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
EXPO_PUBLIC_FIREBASE_PROJECT_ID=your-project-id
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=123456789
EXPO_PUBLIC_FIREBASE_APP_ID=1:123456789:web:abcdef
```

#### E. Backend Firebase Admin Setup
1. Go to **Project Settings > Service Accounts**
2. Click "Generate new private key"
3. Save as `/app/backend/config/firebase-service-account.json`

Or set environment variable in `/app/backend/.env`:
```env
FIREBASE_SERVICE_ACCOUNT_JSON='{"type":"service_account",...}'
FIREBASE_STORAGE_BUCKET=your-project.appspot.com
```

---

### 3. Environment Variables Summary

#### Frontend (`/app/frontend/.env`)
```env
# Required (already set)
EXPO_PUBLIC_BACKEND_URL=https://your-domain.com

# Clerk (add when ready)
EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_xxxxx

# Firebase (add when ready)
EXPO_PUBLIC_FIREBASE_API_KEY=xxxxx
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=xxxxx.firebaseapp.com
EXPO_PUBLIC_FIREBASE_PROJECT_ID=xxxxx
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=xxxxx.appspot.com
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=xxxxx
EXPO_PUBLIC_FIREBASE_APP_ID=xxxxx
```

#### Backend (`/app/backend/.env`)
```env
# Required (already set)
MONGO_URL=mongodb://localhost:27017
DB_NAME=whatsapp_clone

# Firebase Admin (add when ready)
FIREBASE_SERVICE_ACCOUNT_PATH=/app/backend/config/firebase-service-account.json
FIREBASE_STORAGE_BUCKET=your-project.appspot.com
```

---

## 📱 Running the App

### Development Mode
The app is already running! Access at:
- **Web Preview**: Your preview URL
- **Mobile (Expo Go)**: Scan QR code from terminal

### Local Development
```bash
# Backend
cd /app/backend
pip install -r requirements.txt
uvicorn server:application --host 0.0.0.0 --port 8001 --reload

# Frontend
cd /app/frontend
yarn install
yarn start
```

---

## 🔌 API Documentation

### REST Endpoints

#### Users
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/users` | Create user |
| GET | `/api/users/{id}` | Get user |
| PUT | `/api/users/{id}` | Update user |
| GET | `/api/users` | List all users |
| POST | `/api/users/{id}/block/{blockedId}` | Block user |

#### Chats
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/chats` | Create chat/group |
| GET | `/api/chats/user/{userId}` | Get user's chats |
| GET | `/api/chats/{id}` | Get chat details |
| PUT | `/api/chats/{id}/group` | Update group |
| POST | `/api/chats/{id}/participants/{userId}` | Add member |
| DELETE | `/api/chats/{id}/participants/{userId}` | Remove member |

#### Messages
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/messages/{chatId}` | Get messages |
| POST | `/api/messages` | Send message (REST fallback) |
| PUT | `/api/messages/{id}` | Edit message |
| DELETE | `/api/messages/{id}` | Delete message |

#### Status
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/status` | Create status |
| GET | `/api/status/user/{userId}` | Get user's statuses |
| GET | `/api/status/contacts/{userId}` | Get contacts' statuses |
| POST | `/api/status/{id}/view/{userId}` | Mark as viewed |

### Socket.IO Events

#### Client → Server
| Event | Payload | Description |
|-------|---------|-------------|
| `register_user` | `{user_id}` | Register socket connection |
| `join_chat` | `{chat_id}` | Join chat room |
| `leave_chat` | `{chat_id}` | Leave chat room |
| `send_message` | `{chat_id, sender_id, content, ...}` | Send message |
| `typing_start` | `{chat_id, user_id}` | Start typing |
| `typing_stop` | `{chat_id, user_id}` | Stop typing |
| `mark_delivered` | `{message_id, user_id}` | Mark as delivered |
| `mark_seen` | `{message_id, user_id}` | Mark as seen |

#### Server → Client
| Event | Payload | Description |
|-------|---------|-------------|
| `new_message` | `{message}` | New message received |
| `message_sent` | `{message_id}` | Message sent confirmation |
| `message_delivered` | `{message_id, user_id}` | Delivery status |
| `message_seen` | `{message_id, user_id}` | Read status |
| `user_typing` | `{user_id, chat_id}` | User typing |
| `user_stopped_typing` | `{user_id, chat_id}` | User stopped typing |
| `user_online` | `{user_id}` | User came online |
| `user_offline` | `{user_id}` | User went offline |

---

## 📁 Project Structure

```
/app
├── backend/
│   ├── config/
│   │   ├── __init__.py
│   │   └── firebase_config.py    # Firebase admin setup
│   ├── server.py                 # Main FastAPI + Socket.IO app
│   ├── requirements.txt
│   └── .env
│
├── frontend/
│   ├── app/                      # Expo Router screens
│   │   ├── (auth)/               # Auth screens
│   │   │   ├── sign-in.tsx
│   │   │   └── sign-up.tsx
│   │   ├── (tabs)/               # Tab navigation
│   │   │   ├── _layout.tsx
│   │   │   ├── chats.tsx
│   │   │   ├── status.tsx
│   │   │   └── profile.tsx
│   │   ├── chat/
│   │   │   └── [id].tsx          # Chat screen
│   │   ├── profile/
│   │   │   └── edit.tsx          # Edit profile
│   │   ├── new-chat.tsx
│   │   ├── new-group.tsx
│   │   ├── _layout.tsx
│   │   └── index.tsx
│   │
│   ├── components/               # Reusable components
│   │   ├── Avatar.tsx
│   │   ├── ChatListItem.tsx
│   │   ├── MessageBubble.tsx
│   │   ├── MessageInput.tsx
│   │   └── UserListItem.tsx
│   │
│   ├── config/                   # Configuration
│   │   ├── clerk.ts
│   │   └── firebase.ts
│   │
│   ├── services/                 # API & Socket services
│   │   ├── api.ts
│   │   └── socket.ts
│   │
│   ├── store/                    # Zustand store
│   │   └── index.ts
│   │
│   ├── app.json
│   ├── package.json
│   └── .env
│
└── SETUP_GUIDE.md
```

---

## 🚀 Deployment Guide

### Backend Deployment
The backend is designed to work with any ASGI server:

```bash
# Production with Gunicorn + Uvicorn workers
gunicorn server:application -w 4 -k uvicorn.workers.UvicornWorker --bind 0.0.0.0:8001
```

### Frontend Deployment

#### For Expo/EAS Build
```bash
# Install EAS CLI
npm install -g eas-cli

# Configure
eas build:configure

# Build for stores
eas build --platform android
eas build --platform ios
```

#### For Web
```bash
npx expo export --platform web
# Deploy the 'dist' folder to your hosting
```

---

## 🔒 Security Notes

1. **Never commit** `.env` files or service account JSON
2. Use **HTTPS** in production
3. Implement **rate limiting** for API endpoints
4. Enable **input validation** on all endpoints
5. Use **parameterized queries** (already implemented with Motor)

---

## 📞 Support

For issues or questions:
1. Check the logs: `sudo supervisorctl tail -f backend`
2. Review the API at `/api/docs` (Swagger)
3. Test Socket.IO connection at the preview URL

---

**Note:** This is a **demo/MVP version**. For production:
- Implement proper Clerk authentication
- Configure Firebase services
- Add end-to-end encryption
- Set up proper error handling and logging
- Implement rate limiting and security measures
