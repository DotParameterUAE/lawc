from fastapi import FastAPI, APIRouter, HTTPException, UploadFile, File, Form, Query
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import socketio
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timedelta
import json
import base64
import aiofiles

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Create Socket.IO server
sio = socketio.AsyncServer(
    async_mode='asgi',
    cors_allowed_origins='*',
    logger=True,
    engineio_logger=True
)

# Create FastAPI app
app = FastAPI(title="WhatsApp Clone API")

# Wrap with Socket.IO
socket_app = socketio.ASGIApp(sio, app)

# Create API router
api_router = APIRouter(prefix="/api")

# ========================
# PYDANTIC MODELS
# ========================

class User(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    clerk_id: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    name: str
    bio: Optional[str] = ""
    profile_picture: Optional[str] = None
    last_seen: datetime = Field(default_factory=datetime.utcnow)
    is_online: bool = False
    created_at: datetime = Field(default_factory=datetime.utcnow)
    contacts: List[str] = []
    blocked_users: List[str] = []
    fcm_token: Optional[str] = None

class UserCreate(BaseModel):
    clerk_id: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    name: str
    bio: Optional[str] = ""
    profile_picture: Optional[str] = None

class UserUpdate(BaseModel):
    name: Optional[str] = None
    bio: Optional[str] = None
    profile_picture: Optional[str] = None
    fcm_token: Optional[str] = None

class Message(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    chat_id: str
    sender_id: str
    content: str
    message_type: str = "text"  # text, image, video, audio, document, voice_note
    media_url: Optional[str] = None
    reply_to: Optional[str] = None
    forwarded_from: Optional[str] = None
    status: str = "sent"  # sent, delivered, seen
    delivered_to: List[str] = []
    seen_by: List[str] = []
    is_edited: bool = False
    is_deleted: bool = False
    deleted_for: List[str] = []
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

class MessageCreate(BaseModel):
    chat_id: str
    sender_id: str
    content: str
    message_type: str = "text"
    media_url: Optional[str] = None
    reply_to: Optional[str] = None
    forwarded_from: Optional[str] = None

class MessageUpdate(BaseModel):
    content: Optional[str] = None
    is_deleted: Optional[bool] = None

class Chat(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    is_group: bool = False
    participants: List[str]
    group_name: Optional[str] = None
    group_picture: Optional[str] = None
    group_description: Optional[str] = None
    admins: List[str] = []
    created_by: str
    last_message: Optional[Dict[str, Any]] = None
    last_message_time: Optional[datetime] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)
    muted_by: List[str] = []
    pinned_by: List[str] = []

class ChatCreate(BaseModel):
    is_group: bool = False
    participants: List[str]
    group_name: Optional[str] = None
    group_picture: Optional[str] = None
    group_description: Optional[str] = None
    created_by: str

class GroupUpdate(BaseModel):
    group_name: Optional[str] = None
    group_picture: Optional[str] = None
    group_description: Optional[str] = None

class Status(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    content: str
    media_type: str = "text"  # text, image, video
    media_url: Optional[str] = None
    background_color: Optional[str] = "#075E54"
    viewed_by: List[str] = []
    created_at: datetime = Field(default_factory=datetime.utcnow)
    expires_at: datetime = Field(default_factory=lambda: datetime.utcnow() + timedelta(hours=24))

class StatusCreate(BaseModel):
    user_id: str
    content: str
    media_type: str = "text"
    media_url: Optional[str] = None
    background_color: Optional[str] = "#075E54"

# ========================
# SOCKET.IO EVENTS
# ========================

# Store connected users: {socket_id: user_id}
connected_users: Dict[str, str] = {}
# Store user sockets: {user_id: [socket_ids]}
user_sockets: Dict[str, List[str]] = {}

@sio.event
async def connect(sid, environ):
    logger.info(f"Client connected: {sid}")
    await sio.emit('connected', {'sid': sid}, to=sid)

@sio.event
async def disconnect(sid):
    logger.info(f"Client disconnected: {sid}")
    if sid in connected_users:
        user_id = connected_users[sid]
        del connected_users[sid]
        if user_id in user_sockets:
            user_sockets[user_id].remove(sid)
            if not user_sockets[user_id]:
                del user_sockets[user_id]
                # Update user offline status
                await db.users.update_one(
                    {"id": user_id},
                    {"$set": {"is_online": False, "last_seen": datetime.utcnow()}}
                )
                # Broadcast offline status
                await sio.emit('user_offline', {'user_id': user_id})

@sio.event
async def register_user(sid, data):
    """Register user's socket connection"""
    user_id = data.get('user_id')
    if user_id:
        connected_users[sid] = user_id
        if user_id not in user_sockets:
            user_sockets[user_id] = []
        user_sockets[user_id].append(sid)
        
        # Update user online status
        await db.users.update_one(
            {"id": user_id},
            {"$set": {"is_online": True, "last_seen": datetime.utcnow()}}
        )
        
        # Broadcast online status
        await sio.emit('user_online', {'user_id': user_id})
        logger.info(f"User {user_id} registered with socket {sid}")

@sio.event
async def join_chat(sid, data):
    """Join a chat room"""
    chat_id = data.get('chat_id')
    if chat_id:
        await sio.enter_room(sid, chat_id)
        logger.info(f"Socket {sid} joined chat {chat_id}")

@sio.event
async def leave_chat(sid, data):
    """Leave a chat room"""
    chat_id = data.get('chat_id')
    if chat_id:
        await sio.leave_room(sid, chat_id)
        logger.info(f"Socket {sid} left chat {chat_id}")

@sio.event
async def send_message(sid, data):
    """Handle sending a new message"""
    try:
        message_data = MessageCreate(**data)
        message = Message(**message_data.dict())
        
        # Save to database
        await db.messages.insert_one(message.dict())
        
        # Update chat's last message
        await db.chats.update_one(
            {"id": message.chat_id},
            {
                "$set": {
                    "last_message": {
                        "id": message.id,
                        "content": message.content,
                        "sender_id": message.sender_id,
                        "message_type": message.message_type
                    },
                    "last_message_time": message.created_at,
                    "updated_at": datetime.utcnow()
                }
            }
        )
        
        # Emit to chat room
        await sio.emit('new_message', message.dict(), room=message.chat_id)
        
        # Send delivery confirmations to sender
        await sio.emit('message_sent', {'message_id': message.id}, to=sid)
        
        logger.info(f"Message sent in chat {message.chat_id}")
        
    except Exception as e:
        logger.error(f"Error sending message: {e}")
        await sio.emit('error', {'message': str(e)}, to=sid)

@sio.event
async def typing_start(sid, data):
    """Handle typing indicator start"""
    chat_id = data.get('chat_id')
    user_id = data.get('user_id')
    if chat_id and user_id:
        await sio.emit('user_typing', {'user_id': user_id, 'chat_id': chat_id}, room=chat_id, skip_sid=sid)

@sio.event
async def typing_stop(sid, data):
    """Handle typing indicator stop"""
    chat_id = data.get('chat_id')
    user_id = data.get('user_id')
    if chat_id and user_id:
        await sio.emit('user_stopped_typing', {'user_id': user_id, 'chat_id': chat_id}, room=chat_id, skip_sid=sid)

@sio.event
async def mark_delivered(sid, data):
    """Mark message as delivered"""
    message_id = data.get('message_id')
    user_id = data.get('user_id')
    if message_id and user_id:
        await db.messages.update_one(
            {"id": message_id},
            {"$addToSet": {"delivered_to": user_id}, "$set": {"status": "delivered"}}
        )
        message = await db.messages.find_one({"id": message_id})
        if message:
            await sio.emit('message_delivered', {'message_id': message_id, 'user_id': user_id}, room=message['chat_id'])

@sio.event
async def mark_seen(sid, data):
    """Mark message as seen"""
    message_id = data.get('message_id')
    user_id = data.get('user_id')
    if message_id and user_id:
        await db.messages.update_one(
            {"id": message_id},
            {"$addToSet": {"seen_by": user_id}, "$set": {"status": "seen"}}
        )
        message = await db.messages.find_one({"id": message_id})
        if message:
            await sio.emit('message_seen', {'message_id': message_id, 'user_id': user_id}, room=message['chat_id'])

# ========================
# USER ROUTES
# ========================

@api_router.post("/users", response_model=User)
async def create_user(user: UserCreate):
    """Create a new user"""
    user_obj = User(**user.dict())
    await db.users.insert_one(user_obj.dict())
    return user_obj

@api_router.get("/users/{user_id}", response_model=User)
async def get_user(user_id: str):
    """Get user by ID"""
    user = await db.users.find_one({"id": user_id})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return User(**user)

@api_router.get("/users/clerk/{clerk_id}", response_model=User)
async def get_user_by_clerk_id(clerk_id: str):
    """Get user by Clerk ID"""
    user = await db.users.find_one({"clerk_id": clerk_id})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return User(**user)

@api_router.put("/users/{user_id}", response_model=User)
async def update_user(user_id: str, user_update: UserUpdate):
    """Update user profile"""
    update_data = {k: v for k, v in user_update.dict().items() if v is not None}
    if update_data:
        await db.users.update_one({"id": user_id}, {"$set": update_data})
    user = await db.users.find_one({"id": user_id})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return User(**user)

@api_router.get("/users", response_model=List[User])
async def get_all_users(exclude_user_id: Optional[str] = None):
    """Get all users, optionally excluding a specific user"""
    query = {}
    if exclude_user_id:
        query["id"] = {"$ne": exclude_user_id}
    users = await db.users.find(query).to_list(1000)
    return [User(**user) for user in users]

@api_router.post("/users/{user_id}/block/{blocked_user_id}")
async def block_user(user_id: str, blocked_user_id: str):
    """Block a user"""
    await db.users.update_one(
        {"id": user_id},
        {"$addToSet": {"blocked_users": blocked_user_id}}
    )
    return {"message": "User blocked successfully"}

@api_router.post("/users/{user_id}/unblock/{blocked_user_id}")
async def unblock_user(user_id: str, blocked_user_id: str):
    """Unblock a user"""
    await db.users.update_one(
        {"id": user_id},
        {"$pull": {"blocked_users": blocked_user_id}}
    )
    return {"message": "User unblocked successfully"}

# ========================
# CHAT ROUTES
# ========================

@api_router.post("/chats", response_model=Chat)
async def create_chat(chat: ChatCreate):
    """Create a new chat (1-to-1 or group)"""
    # For 1-to-1 chats, check if chat already exists
    if not chat.is_group and len(chat.participants) == 2:
        existing_chat = await db.chats.find_one({
            "is_group": False,
            "participants": {"$all": chat.participants, "$size": 2}
        })
        if existing_chat:
            return Chat(**existing_chat)
    
    chat_obj = Chat(**chat.dict())
    if chat.is_group:
        chat_obj.admins = [chat.created_by]
    await db.chats.insert_one(chat_obj.dict())
    return chat_obj

@api_router.get("/chats/user/{user_id}", response_model=List[Chat])
async def get_user_chats(user_id: str):
    """Get all chats for a user"""
    chats = await db.chats.find(
        {"participants": user_id}
    ).sort("last_message_time", -1).to_list(1000)
    return [Chat(**chat) for chat in chats]

@api_router.get("/chats/{chat_id}", response_model=Chat)
async def get_chat(chat_id: str):
    """Get chat by ID"""
    chat = await db.chats.find_one({"id": chat_id})
    if not chat:
        raise HTTPException(status_code=404, detail="Chat not found")
    return Chat(**chat)

@api_router.put("/chats/{chat_id}/group", response_model=Chat)
async def update_group(chat_id: str, update: GroupUpdate):
    """Update group details"""
    update_data = {k: v for k, v in update.dict().items() if v is not None}
    if update_data:
        update_data["updated_at"] = datetime.utcnow()
        await db.chats.update_one({"id": chat_id}, {"$set": update_data})
    chat = await db.chats.find_one({"id": chat_id})
    return Chat(**chat)

@api_router.post("/chats/{chat_id}/participants/{user_id}")
async def add_participant(chat_id: str, user_id: str):
    """Add participant to group"""
    await db.chats.update_one(
        {"id": chat_id},
        {"$addToSet": {"participants": user_id}}
    )
    return {"message": "Participant added successfully"}

@api_router.delete("/chats/{chat_id}/participants/{user_id}")
async def remove_participant(chat_id: str, user_id: str):
    """Remove participant from group"""
    await db.chats.update_one(
        {"id": chat_id},
        {"$pull": {"participants": user_id, "admins": user_id}}
    )
    return {"message": "Participant removed successfully"}

@api_router.post("/chats/{chat_id}/admins/{user_id}")
async def make_admin(chat_id: str, user_id: str):
    """Make user an admin"""
    await db.chats.update_one(
        {"id": chat_id},
        {"$addToSet": {"admins": user_id}}
    )
    return {"message": "User is now an admin"}

@api_router.delete("/chats/{chat_id}/admins/{user_id}")
async def remove_admin(chat_id: str, user_id: str):
    """Remove admin privileges"""
    await db.chats.update_one(
        {"id": chat_id},
        {"$pull": {"admins": user_id}}
    )
    return {"message": "Admin privileges removed"}

@api_router.post("/chats/{chat_id}/mute/{user_id}")
async def mute_chat(chat_id: str, user_id: str):
    """Mute chat for user"""
    await db.chats.update_one(
        {"id": chat_id},
        {"$addToSet": {"muted_by": user_id}}
    )
    return {"message": "Chat muted"}

@api_router.post("/chats/{chat_id}/unmute/{user_id}")
async def unmute_chat(chat_id: str, user_id: str):
    """Unmute chat for user"""
    await db.chats.update_one(
        {"id": chat_id},
        {"$pull": {"muted_by": user_id}}
    )
    return {"message": "Chat unmuted"}

# ========================
# MESSAGE ROUTES
# ========================

@api_router.get("/messages/{chat_id}", response_model=List[Message])
async def get_messages(
    chat_id: str,
    limit: int = Query(default=50, le=100),
    before: Optional[str] = None
):
    """Get messages for a chat"""
    query = {"chat_id": chat_id}
    if before:
        query["created_at"] = {"$lt": before}
    
    messages = await db.messages.find(query).sort("created_at", -1).limit(limit).to_list(limit)
    return [Message(**msg) for msg in reversed(messages)]

@api_router.post("/messages", response_model=Message)
async def create_message(message: MessageCreate):
    """Create a new message (REST fallback)"""
    message_obj = Message(**message.dict())
    await db.messages.insert_one(message_obj.dict())
    
    # Update chat's last message
    await db.chats.update_one(
        {"id": message_obj.chat_id},
        {
            "$set": {
                "last_message": {
                    "id": message_obj.id,
                    "content": message_obj.content,
                    "sender_id": message_obj.sender_id,
                    "message_type": message_obj.message_type
                },
                "last_message_time": message_obj.created_at,
                "updated_at": datetime.utcnow()
            }
        }
    )
    
    return message_obj

@api_router.put("/messages/{message_id}", response_model=Message)
async def update_message(message_id: str, update: MessageUpdate):
    """Update/Edit a message"""
    update_data = {k: v for k, v in update.dict().items() if v is not None}
    if "content" in update_data:
        update_data["is_edited"] = True
    update_data["updated_at"] = datetime.utcnow()
    
    await db.messages.update_one({"id": message_id}, {"$set": update_data})
    message = await db.messages.find_one({"id": message_id})
    return Message(**message)

@api_router.delete("/messages/{message_id}")
async def delete_message(message_id: str, for_everyone: bool = False, user_id: str = None):
    """Delete a message"""
    if for_everyone:
        await db.messages.update_one(
            {"id": message_id},
            {"$set": {"is_deleted": True, "content": "This message was deleted"}}
        )
    elif user_id:
        await db.messages.update_one(
            {"id": message_id},
            {"$addToSet": {"deleted_for": user_id}}
        )
    return {"message": "Message deleted"}

@api_router.get("/messages/search/{chat_id}")
async def search_messages(chat_id: str, query: str):
    """Search messages in a chat"""
    messages = await db.messages.find({
        "chat_id": chat_id,
        "content": {"$regex": query, "$options": "i"},
        "is_deleted": False
    }).to_list(100)
    return [Message(**msg) for msg in messages]

# ========================
# STATUS/STORIES ROUTES
# ========================

@api_router.post("/status", response_model=Status)
async def create_status(status: StatusCreate):
    """Create a new status/story"""
    status_obj = Status(**status.dict())
    await db.statuses.insert_one(status_obj.dict())
    return status_obj

@api_router.get("/status/user/{user_id}", response_model=List[Status])
async def get_user_statuses(user_id: str):
    """Get all active statuses for a user"""
    statuses = await db.statuses.find({
        "user_id": user_id,
        "expires_at": {"$gt": datetime.utcnow()}
    }).sort("created_at", -1).to_list(100)
    return [Status(**status) for status in statuses]

@api_router.get("/status/contacts/{user_id}", response_model=List[Dict])
async def get_contacts_statuses(user_id: str):
    """Get all statuses from contacts"""
    # Get user's contacts
    user = await db.users.find_one({"id": user_id})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    contacts = user.get("contacts", [])
    
    # Get all active statuses from contacts
    statuses = await db.statuses.find({
        "user_id": {"$in": contacts},
        "expires_at": {"$gt": datetime.utcnow()}
    }).sort("created_at", -1).to_list(100)
    
    # Get unique user IDs from statuses
    status_user_ids = list(set(status["user_id"] for status in statuses))
    
    # Batch fetch all users in one query (N+1 fix)
    users_list = await db.users.find({"id": {"$in": status_user_ids}}).to_list(100)
    users_dict = {u["id"]: User(**u) for u in users_list}
    
    # Group statuses by user
    grouped = {}
    for status in statuses:
        uid = status["user_id"]
        if uid not in grouped:
            grouped[uid] = []
        grouped[uid].append(Status(**status).dict())
    
    result = []
    for uid, user_statuses in grouped.items():
        if uid in users_dict:
            result.append({
                "user": users_dict[uid].dict(),
                "statuses": user_statuses
            })
    
    return result

@api_router.post("/status/{status_id}/view/{user_id}")
async def view_status(status_id: str, user_id: str):
    """Mark status as viewed"""
    await db.statuses.update_one(
        {"id": status_id},
        {"$addToSet": {"viewed_by": user_id}}
    )
    return {"message": "Status viewed"}

@api_router.delete("/status/{status_id}")
async def delete_status(status_id: str):
    """Delete a status"""
    await db.statuses.delete_one({"id": status_id})
    return {"message": "Status deleted"}

# ========================
# MEDIA UPLOAD ROUTES
# ========================

UPLOAD_DIR = ROOT_DIR / "uploads"
UPLOAD_DIR.mkdir(exist_ok=True)

@api_router.post("/upload")
async def upload_file(file: UploadFile = File(...)):
    """Upload a file and return base64"""
    try:
        contents = await file.read()
        base64_data = base64.b64encode(contents).decode('utf-8')
        
        # Determine content type
        content_type = file.content_type or "application/octet-stream"
        
        return {
            "filename": file.filename,
            "content_type": content_type,
            "base64": f"data:{content_type};base64,{base64_data}"
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# ========================
# HEALTH CHECK
# ========================

@api_router.get("/")
async def root():
    return {"message": "WhatsApp Clone API", "status": "running"}

@api_router.get("/health")
async def health_check():
    return {"status": "healthy", "timestamp": datetime.utcnow().isoformat()}

# Include router
app.include_router(api_router)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()

# Export the socket app for uvicorn
application = socket_app
