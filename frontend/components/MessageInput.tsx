import React, { useState, useRef } from 'react';
import {
  View,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface MessageInputProps {
  onSend: (text: string) => void;
  onTypingStart?: () => void;
  onTypingStop?: () => void;
  onAttach?: () => void;
  onCamera?: () => void;
  onVoiceNote?: () => void;
  placeholder?: string;
}

export const MessageInput: React.FC<MessageInputProps> = ({
  onSend,
  onTypingStart,
  onTypingStop,
  onAttach,
  onCamera,
  onVoiceNote,
  placeholder = 'Message',
}) => {
  const [text, setText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const handleTextChange = (value: string) => {
    setText(value);

    if (!isTyping && value.length > 0) {
      setIsTyping(true);
      onTypingStart?.();
    }

    // Clear existing timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    // Set new timeout
    typingTimeoutRef.current = setTimeout(() => {
      if (isTyping) {
        setIsTyping(false);
        onTypingStop?.();
      }
    }, 2000);
  };

  const handleSend = () => {
    if (text.trim()) {
      onSend(text.trim());
      setText('');
      setIsTyping(false);
      onTypingStop?.();
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.inputContainer}>
        <TouchableOpacity style={styles.iconButton} onPress={onAttach}>
          <Ionicons name="add" size={24} color="#999" />
        </TouchableOpacity>
        
        <TextInput
          style={styles.input}
          value={text}
          onChangeText={handleTextChange}
          placeholder={placeholder}
          placeholderTextColor="#666"
          multiline
          maxLength={4096}
        />
        
        <TouchableOpacity style={styles.iconButton} onPress={onCamera}>
          <Ionicons name="camera" size={24} color="#999" />
        </TouchableOpacity>
      </View>
      
      <TouchableOpacity
        style={[styles.sendButton, text.trim() ? styles.sendButtonActive : {}]}
        onPress={text.trim() ? handleSend : onVoiceNote}
      >
        <Ionicons
          name={text.trim() ? 'send' : 'mic'}
          size={22}
          color="#fff"
        />
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 8,
    paddingVertical: 8,
    backgroundColor: '#121212',
    borderTopWidth: 0.5,
    borderTopColor: '#2a2a2a',
  },
  inputContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-end',
    backgroundColor: '#2a2a2a',
    borderRadius: 24,
    paddingHorizontal: 4,
    marginRight: 8,
    minHeight: 48,
  },
  input: {
    flex: 1,
    color: '#fff',
    fontSize: 16,
    paddingVertical: 12,
    paddingHorizontal: 8,
    maxHeight: 120,
  },
  iconButton: {
    padding: 10,
  },
  sendButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#075E54',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendButtonActive: {
    backgroundColor: '#25D366',
  },
});
