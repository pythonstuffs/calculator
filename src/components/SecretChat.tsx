import React, { useState, useRef, useEffect } from 'react';
import { Phone, Video, MoreVertical, ArrowLeft, Camera, Mic, Send, Paperclip, X, Trash2, Edit2, Smile, Copy, Reply } from 'lucide-react';
import SpyCamera from './SpyCamera';
import ChatImage from './ChatImage';
import { useChat, type Message } from '../hooks/useChat';
import { useStore } from '../lib/store';

interface SecretChatProps {
  onLock: () => void;
}

const ReactionPicker = ({ onReact, onClose }: { onReact: (emoji: string) => void; onClose: () => void }) => (
    <>
        <div className="fixed inset-0 z-40" onClick={onClose}></div>
        <div className="absolute bottom-16 left-1/2 -translate-x-1/2 z-50 bg-white shadow-xl rounded-full px-4 py-2 flex space-x-4 animate-in fade-in zoom-in duration-200 border border-gray-100">
            {['❤️', '😂', '😮', '😢', '👍', '🙏'].map(emoji => (
                <button key={emoji} onClick={() => { onReact(emoji); onClose(); }} className="hover:scale-125 transition text-2xl">
                    {emoji}
                </button>
            ))}
        </div>
    </>
);

const SecretChat: React.FC<SecretChatProps> = ({ onLock }) => {
  const { messages, sendMessage, deleteMessage, editMessage, reactToMessage, onlineUsers } = useChat();
  const { activeContact, setActiveContact } = useStore();
  
  // Input State
  const [inputText, setInputText] = useState('');
  const [showCamera, setShowCamera] = useState(false);
  
  // Selection State
  const [selectedMsgId, setSelectedMsgId] = useState<number | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [showReactionPicker, setShowReactionPicker] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const longPressTimer = useRef<any>(null);

  // Scroll on new message (only if not selecting/editing)
  useEffect(() => {
    if (!selectedMsgId && !isEditing) {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, selectedMsgId, isEditing]);

  const handleSendMessage = () => {
    if (!inputText.trim()) return;
    
    if (isEditing && selectedMsgId) {
        editMessage(selectedMsgId, inputText);
        setIsEditing(false);
        setSelectedMsgId(null);
    } else {
        sendMessage(inputText, 'text');
    }
    setInputText('');
  };

  const handleImageCapture = async (blob: Blob) => {
    sendMessage('', 'image', blob);
    setShowCamera(false);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
        sendMessage('', 'image', file);
    }
  };

  const handleBack = () => {
    if (selectedMsgId) {
        setSelectedMsgId(null);
        setIsEditing(false);
        setShowReactionPicker(false);
    } else {
        // Go back to calculator (lock screen)
        onLock();
    }
  };

  // Selection Logic
  const handleTouchStart = (id: number) => {
      if (selectedMsgId) return; // Already selecting
      longPressTimer.current = setTimeout(() => {
          setSelectedMsgId(id);
      }, 500); // 500ms long press
  };

  const handleTouchEnd = () => {
      if (longPressTimer.current) {
          clearTimeout(longPressTimer.current);
      }
  };

  const handleDelete = () => {
      if (selectedMsgId) {
          deleteMessage(selectedMsgId);
          setSelectedMsgId(null);
      }
  };

  const handleEditStart = () => {
      if (selectedMsgId) {
          const msg = messages.find(m => m.id === selectedMsgId);
          if (msg && msg.type === 'text') {
              setInputText(msg.content);
              setIsEditing(true);
              // Keep selection active visually? Or clear it? Usually clear selection but enter edit mode.
              // Let's keep selection logic simple: clear selection, enter edit mode.
              // But we need to know WHICH message we are editing.
              // So we keep selectedMsgId but change UI state.
          }
      }
  };

  // Get Selected Message Details
  const selectedMessage = messages.find(m => m.id === selectedMsgId);
  const isMe = selectedMessage?.sender === 'me';

  return (
    <div className="w-full max-w-md bg-[#efeae2] h-screen md:h-[800px] md:rounded-3xl flex flex-col relative shadow-2xl overflow-hidden font-sans">
      
      {/* HEADER: Dynamic based on Selection */}
      <div className={`p-3 flex items-center justify-between text-white shadow-sm z-20 transition-colors duration-200 ${selectedMsgId ? 'bg-[#008069]/90' : 'bg-[#008069]'}`}>
        {selectedMsgId ? (
            // Selection Header
            <>
                <div className="flex items-center space-x-4">
                    <ArrowLeft className="w-6 h-6 cursor-pointer" onClick={() => { setSelectedMsgId(null); setIsEditing(false); }} />
                    <span className="font-bold text-xl">1</span>
                </div>
                <div className="flex items-center space-x-6">
                    <Reply className="w-5 h-5 cursor-pointer" />
                    {isMe && <Trash2 className="w-5 h-5 cursor-pointer" onClick={handleDelete} />}
                    <Copy className="w-5 h-5 cursor-pointer" onClick={() => navigator.clipboard.writeText(selectedMessage?.content || '')} />
                    {isMe && selectedMessage?.type === 'text' && (
                         <Edit2 className="w-5 h-5 cursor-pointer" onClick={handleEditStart} />
                    )}
                    <Smile className="w-5 h-5 cursor-pointer" onClick={() => setShowReactionPicker(true)} />
                    <MoreVertical 
                        className="w-5 h-5 cursor-pointer" 
                        onClick={() => {
                            // Test notification - use the exposed function
                            if ((window as any).testNotification) {
                                (window as any).testNotification();
                            } else {
                                // Fallback
                                if ('Notification' in window && Notification.permission === 'granted') {
                                    new Notification("System Update", {
                                        body: "Storage optimization recommended. Tap to review.",
                                        icon: '/vite.svg',
                                        tag: 'system-update'
                                    });
                                } else {
                                    alert(`Notification permission: ${Notification.permission}. Check browser settings.`);
                                }
                            }
                        }}
                        title="Test Notification"
                    />
                </div>
            </>
        ) : (
            // Normal Header
            <>
                <div className="flex items-center space-x-2">
                    <ArrowLeft className="w-6 h-6 cursor-pointer" onClick={handleBack} />
                    <div className="w-10 h-10 bg-gray-300 rounded-full overflow-hidden">
                        {activeContact?.avatar_url ? (
                            <img src={activeContact.avatar_url} alt={activeContact.name} className="w-full h-full object-cover" />
                        ) : (
                            <div className="w-full h-full bg-gray-400 flex items-center justify-center text-xl">👤</div>
                        )}
                    </div>
                    <div className="flex flex-col">
                        <span className="font-bold text-base leading-tight">{activeContact?.name || activeContact?.phone_number}</span>
                        <span className="text-xs opacity-80">online</span>
                    </div>
                </div>
        <div className="flex items-center space-x-4">
            {/* Video and Phone call buttons hidden for now */}
            {/* <Video className="w-6 h-6 cursor-pointer" />
            <Phone className="w-5 h-5 cursor-pointer" /> */}
            <MoreVertical className="w-5 h-5 cursor-pointer" />
        </div>
            </>
        )}
      </div>

      {/* Panic Button */}
      <button 
        onClick={onLock}
        className="absolute top-16 right-4 w-12 h-12 bg-transparent z-40 cursor-default outline-none"
      />

      {/* Chat Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-1 bg-[#efeae2] relative">
        {messages.map((msg) => {
            const isSelected = selectedMsgId === msg.id;
            return (
                <div 
                    key={msg.id} 
                    className={`flex ${msg.sender === 'me' ? 'justify-end' : 'justify-start'} mb-1 transition-colors ${isSelected ? 'bg-blue-100/30 -mx-4 px-4 py-1' : ''}`}
                    onContextMenu={(e) => {
                        e.preventDefault();
                        if (!msg.is_deleted) setSelectedMsgId(msg.id);
                    }}
                >
                    <div 
                        className={`max-w-[75%] p-1 rounded-lg shadow-sm text-sm relative pb-5 min-w-[80px] group cursor-pointer select-none
                            ${msg.sender === 'me' ? 'bg-[#e7ffdb] rounded-tr-none' : 'bg-white rounded-tl-none'}
                            ${msg.is_deleted ? 'italic text-gray-500' : ''}
                            ${isSelected ? 'ring-2 ring-blue-400/50' : ''}
                        `}
                        onTouchStart={() => !msg.is_deleted && handleTouchStart(msg.id)}
                        onTouchEnd={handleTouchEnd}
                        onMouseDown={() => !msg.is_deleted && handleTouchStart(msg.id)}
                        onMouseUp={handleTouchEnd}
                        onMouseLeave={handleTouchEnd}
                        onClick={() => {
                            if (selectedMsgId) {
                                if (isSelected) setSelectedMsgId(null);
                                else setSelectedMsgId(msg.id); // Single selection logic for now
                            }
                        }}
                    >
                        {/* Content */}
                        {msg.type === 'text' ? (
                            <div className="px-2 pt-1 pb-2 break-words text-[15px] leading-relaxed text-gray-800">
                                {msg.is_deleted && <Trash2 className="w-3 h-3 inline mr-1" />}
                                {msg.content}
                            </div>
                        ) : !msg.is_deleted ? (
                            <div className="p-1">
                                {msg.content.startsWith('http') || msg.content.startsWith('blob') ? (
                                    <img src={msg.content} className="rounded-md max-w-full" alt="media" />
                                ) : <ChatImage mediaId={msg.content} />}
                            </div>
                        ) : (
                            <div className="px-2 pt-1 pb-2 italic">Message deleted</div>
                        )}
                        
                        {/* Reactions */}
                        {msg.reactions && Object.keys(msg.reactions).length > 0 && (
                            <div className="absolute -bottom-3 right-2 bg-white rounded-full px-1 py-0.5 shadow border border-gray-200 flex items-center space-x-1 text-xs z-10 cursor-pointer hover:scale-110 transition">
                                {Object.keys(msg.reactions).map(emoji => (
                                    <span key={emoji} className="">{emoji} {msg.reactions![emoji].length > 1 ? msg.reactions![emoji].length : ''}</span>
                                ))}
                            </div>
                        )}

                        {/* Metadata */}
                        <div className="flex items-center justify-end space-x-1 absolute bottom-1 right-2">
                             {msg.edited_at && !msg.is_deleted && <span className="text-[10px] text-gray-500 italic">Edited</span>}
                             <span className="text-[10px] text-gray-500">{msg.time}</span>
                             {msg.sender === 'me' && !msg.is_deleted && (
                                 <span className={`${msg.status === 'read' ? 'text-blue-500' : 'text-gray-400'}`}>
                                    {msg.status === 'sending' ? '🕒' : '✓✓'}
                                 </span>
                             )}
                        </div>
                    </div>
                </div>
            );
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* Reaction Picker Overlay */}
      {showReactionPicker && selectedMsgId && (
          <ReactionPicker 
            onReact={(emoji) => {
                reactToMessage(selectedMsgId, emoji);
                setShowReactionPicker(false);
                setSelectedMsgId(null);
            }}
            onClose={() => setShowReactionPicker(false)}
          />
      )}

      {/* Input Area */}
      <div className="bg-[#f0f2f5] p-2 flex items-center space-x-2 z-10 pb-4 md:pb-2 min-h-[60px]">
        {isEditing ? (
            <div className="flex-1 bg-white rounded-lg p-2 flex items-center border-l-4 border-[#008069] animate-in slide-in-from-bottom-2">
                 <div className="flex-1">
                    <div className="text-xs text-[#008069] font-bold mb-1">Editing Message</div>
                    <input 
                        type="text" 
                        value={inputText}
                        onChange={(e) => setInputText(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                        className="w-full outline-none text-gray-800"
                        autoFocus
                    />
                 </div>
                 <X className="w-5 h-5 text-gray-400 cursor-pointer ml-2" onClick={() => { setIsEditing(false); setInputText(''); setSelectedMsgId(null); }} />
            </div>
        ) : (
            <div className="bg-white flex-1 rounded-full flex items-center px-4 py-2 space-x-2 shadow-sm">
                <span className="text-gray-400 cursor-pointer">😊</span>
                <input 
                    type="text" 
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                    placeholder="Message"
                    className="flex-1 outline-none text-gray-700"
                />
                <input 
                    type="file" 
                    ref={fileInputRef} 
                    className="hidden" 
                    accept="image/*"
                    onChange={handleFileUpload}
                />
                <Paperclip 
                    className="w-5 h-5 text-gray-500 rotate-45 cursor-pointer" 
                    onClick={() => fileInputRef.current?.click()}
                />
                {/* Camera disabled for now */}
                {/* <Camera 
                    className="w-5 h-5 text-gray-500 cursor-pointer" 
                    onClick={() => setShowCamera(true)}
                /> */} 
            </div>
        )}
        
        <button 
            onClick={handleSendMessage}
            className="bg-[#008069] p-3 rounded-full text-white shadow-md cursor-pointer flex items-center justify-center hover:bg-[#006d59] transition-colors"
        >
            {inputText ? <Send className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
        </button>
      </div>

      {/* Camera disabled for now */}
      {/* {showCamera && (
        <SpyCamera 
            onCapture={handleImageCapture} 
            onClose={() => setShowCamera(false)} 
        />
      )} */}
    </div>
  );
};

export default SecretChat;
