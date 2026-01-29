"""
Firebase Configuration

INSTRUCTIONS TO SETUP FIREBASE:

1. Go to Firebase Console: https://console.firebase.google.com/
2. Create a new project or select existing one
3. Go to Project Settings > Service Accounts
4. Click "Generate new private key"
5. Save the JSON file and update the path below OR set the environment variable

For Firebase Storage:
1. Go to Firebase Console > Storage
2. Click "Get started"
3. Choose your security rules (start in test mode for development)
4. Note your bucket URL (e.g., your-project.appspot.com)

For Firebase Cloud Messaging (FCM):
1. Go to Firebase Console > Project Settings > Cloud Messaging
2. Note your Server Key (for legacy) or use service account for v1 API
"""

import os
from pathlib import Path

# Firebase Admin SDK Configuration
# Option 1: Set path to service account JSON file
FIREBASE_SERVICE_ACCOUNT_PATH = os.environ.get(
    'FIREBASE_SERVICE_ACCOUNT_PATH',
    '/app/backend/config/firebase-service-account.json'
)

# Option 2: Use environment variable with JSON content
FIREBASE_SERVICE_ACCOUNT_JSON = os.environ.get('FIREBASE_SERVICE_ACCOUNT_JSON', None)

# Firebase Storage Bucket
FIREBASE_STORAGE_BUCKET = os.environ.get(
    'FIREBASE_STORAGE_BUCKET',
    'your-project-id.appspot.com'  # Replace with your bucket
)

# Firebase Database URL (if using Realtime Database)
FIREBASE_DATABASE_URL = os.environ.get(
    'FIREBASE_DATABASE_URL',
    'https://your-project-id.firebaseio.com'  # Replace with your URL
)


def initialize_firebase():
    """
    Initialize Firebase Admin SDK
    Call this function once at app startup
    """
    import firebase_admin
    from firebase_admin import credentials
    
    # Check if already initialized
    try:
        firebase_admin.get_app()
        return True
    except ValueError:
        pass
    
    try:
        if FIREBASE_SERVICE_ACCOUNT_JSON:
            # Use JSON from environment variable
            import json
            cred_dict = json.loads(FIREBASE_SERVICE_ACCOUNT_JSON)
            cred = credentials.Certificate(cred_dict)
        elif Path(FIREBASE_SERVICE_ACCOUNT_PATH).exists():
            # Use JSON file
            cred = credentials.Certificate(FIREBASE_SERVICE_ACCOUNT_PATH)
        else:
            print("WARNING: Firebase credentials not found. Firebase features will be disabled.")
            print(f"Expected path: {FIREBASE_SERVICE_ACCOUNT_PATH}")
            print("Set FIREBASE_SERVICE_ACCOUNT_PATH or FIREBASE_SERVICE_ACCOUNT_JSON environment variable.")
            return False
        
        firebase_admin.initialize_app(cred, {
            'storageBucket': FIREBASE_STORAGE_BUCKET,
            'databaseURL': FIREBASE_DATABASE_URL
        })
        print("Firebase initialized successfully!")
        return True
        
    except Exception as e:
        print(f"Failed to initialize Firebase: {e}")
        return False


def send_push_notification(fcm_token: str, title: str, body: str, data: dict = None):
    """
    Send push notification using Firebase Cloud Messaging
    
    Args:
        fcm_token: Device FCM token
        title: Notification title
        body: Notification body
        data: Optional data payload
    """
    from firebase_admin import messaging
    
    try:
        message = messaging.Message(
            notification=messaging.Notification(
                title=title,
                body=body,
            ),
            data=data or {},
            token=fcm_token,
        )
        
        response = messaging.send(message)
        print(f"Successfully sent message: {response}")
        return response
        
    except Exception as e:
        print(f"Error sending notification: {e}")
        return None


def upload_to_firebase_storage(file_data: bytes, file_path: str, content_type: str = None):
    """
    Upload file to Firebase Storage
    
    Args:
        file_data: File bytes
        file_path: Path in storage bucket
        content_type: MIME type of file
    
    Returns:
        Public URL of uploaded file
    """
    from firebase_admin import storage
    
    try:
        bucket = storage.bucket()
        blob = bucket.blob(file_path)
        
        blob.upload_from_string(
            file_data,
            content_type=content_type
        )
        
        # Make the blob publicly readable
        blob.make_public()
        
        return blob.public_url
        
    except Exception as e:
        print(f"Error uploading to Firebase Storage: {e}")
        return None
