import { useEffect, useState, useRef } from 'react';
import { supabase, uploadMedia } from '../lib/supabase';
import { useStore } from '../lib/store';

export interface Message {
  id: number;
  type: 'text' | 'image';
  content: string; // Text content or Media URL
  sender: 'me' | 'them';
  time: string;
  status: 'sending' | 'sent' | 'delivered' | 'read';
  uploadProgress?: number; // 0 to 100
  localBlobUrl?: string; // For immediate display before upload
  is_deleted?: boolean;
  edited_at?: string;
  reactions?: Record<string, string[]>; // emoji -> [user_ids]
}

export const useChat = () => {
  const { currentUser, activeContact } = useStore();
  const [messages, setMessages] = useState<Message[]>([]);
  const [onlineUsers, setOnlineUsers] = useState<number>(0);
  const lastNotificationTimeRef = useRef<number>(0);

  // Request notification permission on mount
  useEffect(() => {
    if ('Notification' in window) {
      if (Notification.permission === 'default') {
        Notification.requestPermission().then(permission => {
          console.log('✅ Notification permission:', permission);
        });
      } else {
        console.log('✅ Notification permission already:', Notification.permission);
      }
    } else {
      console.warn('❌ This browser does not support notifications');
    }
  }, []);

  useEffect(() => {
    if (!supabase || !currentUser || !activeContact) return;

    // Load initial messages
    const fetchMessages = async () => {
        const { data } = await supabase
            .from('messages')
            .select('*')
            .or(`and(sender_id.eq.${currentUser.id},receiver_id.eq.${activeContact.id}),and(sender_id.eq.${activeContact.id},receiver_id.eq.${currentUser.id})`)
            .order('created_at', { ascending: true });

        if (data) {
            const loadedMsgs: Message[] = data.map(m => ({
                id: m.id,
                type: m.type as 'text' | 'image',
                content: m.type === 'image' ? (m.media_url || '') : m.content,
                sender: m.sender_id === currentUser.id ? 'me' : 'them',
                time: new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                status: 'read',
                is_deleted: m.is_deleted,
                edited_at: m.edited_at,
                reactions: m.reactions || {}
            }));
            setMessages(loadedMsgs);
        }
    };

    fetchMessages();

    // Subscribe to new messages
    const channel = supabase.channel(`chat:${currentUser.id}`)
        .on('postgres_changes', { 
            event: '*', 
            schema: 'public', 
            table: 'messages',
            filter: `or(receiver_id.eq.${currentUser.id},sender_id.eq.${currentUser.id})` 
        }, payload => {
            console.log('📨 Supabase event received:', payload.eventType);
            
            if (payload.eventType === 'INSERT') {
                const newMsg = payload.new;
                console.log('📩 New message from DB:', newMsg);
                
                // Check if it belongs to this conversation
                const isRelated = (newMsg.sender_id === activeContact.id || newMsg.sender_id === currentUser.id);
                if (!isRelated) {
                    console.log('⚠️ Message not related to current chat');
                    return;
                }

                // If I sent it, ignore
                if (newMsg.sender_id === currentUser.id) {
                    console.log('ℹ️ Message from me, ignoring');
                    return;
                }

                console.log('✅ Incoming message from partner!');
                const incomingMsg: Message = {
                    id: newMsg.id,
                    type: newMsg.type,
                    content: newMsg.type === 'image' ? (newMsg.media_url || '') : newMsg.content,
                    sender: 'them', 
                    time: new Date(newMsg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                    status: 'read',
                    is_deleted: newMsg.is_deleted,
                    edited_at: newMsg.edited_at,
                    reactions: newMsg.reactions || {}
                };
                setMessages(prev => [...prev, incomingMsg]);

                // Show notification
                console.log('🔔 Attempting to show notification...');
                showStealthNotification();
            } else if (payload.eventType === 'UPDATE') {
                 const updatedMsg = payload.new;
                 setMessages(prev => prev.map(m => {
                    if (m.id === updatedMsg.id) {
                        return {
                            ...m,
                            content: updatedMsg.is_deleted ? 'This message was deleted' : (updatedMsg.type === 'image' ? (updatedMsg.media_url || '') : updatedMsg.content),
                            is_deleted: updatedMsg.is_deleted,
                            edited_at: updatedMsg.edited_at,
                            reactions: updatedMsg.reactions || {}
                        };
                    }
                    return m;
                 }));
            }
        })
        .subscribe((status) => {
            console.log('📡 Supabase subscription status:', status);
        });

    return () => {
        supabase.removeChannel(channel);
    };
  }, [currentUser, activeContact]);

  const showStealthNotification = () => {
      console.log('🔔 showStealthNotification() called');
      
      // Check if notification was shown recently (within last 5 seconds)
      const now = Date.now();
      const timeSinceLastNotification = now - lastNotificationTimeRef.current;
      
      if (timeSinceLastNotification < 5000) {
          console.log(`⏸️ Notification suppressed - only ${Math.round(timeSinceLastNotification/1000)}s since last one`);
          return;
      }

      if (!('Notification' in window)) {
          console.error('❌ Notifications not supported in this browser');
          return;
      }

      console.log('📋 Notification permission status:', Notification.permission);

      if (Notification.permission === 'denied') {
          console.error('❌ Notification permission denied by user');
          return;
      }

      if (Notification.permission === 'default') {
          console.log('⚠️ Requesting notification permission...');
          Notification.requestPermission().then(permission => {
              console.log('📋 Permission result:', permission);
              if (permission === 'granted') {
                  // Retry showing notification after permission granted
                  setTimeout(() => showStealthNotification(), 100);
              }
          });
          return;
      }

      if (Notification.permission === 'granted') {
          try {
              console.log('✅ Permission granted, creating notification...');
              lastNotificationTimeRef.current = now;

              // Disguised system notification
              const notification = new Notification("System Update", {
                  body: "Storage optimization recommended. Tap to review.",
                  icon: '/vite.svg',
                  badge: '/vite.svg',
                  tag: 'system-update',
                  requireInteraction: false,
                  silent: false
              });

              console.log('✅ Notification created successfully!', notification);

              // Handle click - focus app
              notification.onclick = (event) => {
                  console.log('👆 Notification clicked');
                  event.preventDefault();
                  window.focus();
                  notification.close();
              };

              notification.onshow = () => {
                  console.log('👁️ Notification shown');
              };

              notification.onerror = (error) => {
                  console.error('❌ Notification error:', error);
              };

              notification.onclose = () => {
                  console.log('🔒 Notification closed');
              };

              // Auto-close after 10 seconds (longer for testing)
              setTimeout(() => {
                  notification.close();
              }, 10000);

          } catch (error) {
              console.error('❌ Error creating notification:', error);
          }
      } else {
          console.error('❌ Unexpected permission state:', Notification.permission);
      }
  };

  // Expose notification function for testing
  (window as any).testNotification = showStealthNotification;

  const sendMessage = async (content: string, type: 'text' | 'image', file?: Blob) => {
    if (!currentUser || !activeContact) return;

    const tempId = Date.now(); 
    let localUrl = '';
    
    if (type === 'image' && file) {
        localUrl = URL.createObjectURL(file);
    }

    const newMsg: Message = {
        id: tempId,
        type,
        content: type === 'image' ? localUrl : content,
        sender: 'me',
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        status: 'sending',
        uploadProgress: type === 'image' ? 0 : undefined,
        localBlobUrl: localUrl
    };

    setMessages(prev => [...prev, newMsg]);

    let mediaUrl = null;
    if (type === 'image' && file) {
        const progressInterval = setInterval(() => {
            setMessages(prev => prev.map(m => {
                if (m.id === tempId && (m.uploadProgress || 0) < 90) {
                    return { ...m, uploadProgress: (m.uploadProgress || 0) + 10 };
                }
                return m;
            }));
        }, 200);

        const url = await uploadMedia(file);
        clearInterval(progressInterval);

        if (url) {
            mediaUrl = url;
            setMessages(prev => prev.map(m => 
                m.id === tempId ? { ...m, uploadProgress: 100, status: 'sent' } : m
            ));
        } else {
            return;
        }
    }

    if (supabase) {
        try {
            const { data, error } = await supabase.from('messages').insert({
                content: type === 'image' ? 'Image' : content,
                type,
                sender_id: currentUser.id,
                receiver_id: activeContact.id,
                media_url: mediaUrl
            }).select().single();

            if (data) {
                setMessages(prev => prev.map(m => 
                    m.id === tempId ? { ...m, id: data.id, status: 'sent' } : m
                ));
            }
            
        } catch (error) {
            console.error("Send error", error);
        }
    }
  };

  const deleteMessage = async (id: number) => {
    if (!supabase) return;
    
    setMessages(prev => prev.map(m => 
        m.id === id ? { ...m, is_deleted: true, content: 'This message was deleted' } : m
    ));

    await supabase.from('messages').update({ is_deleted: true, content: 'This message was deleted' }).eq('id', id);
  };

  const editMessage = async (id: number, newContent: string) => {
    if (!supabase) return;

    setMessages(prev => prev.map(m => 
        m.id === id ? { ...m, content: newContent, edited_at: new Date().toISOString() } : m
    ));

    await supabase.from('messages').update({ content: newContent, edited_at: new Date().toISOString() }).eq('id', id);
  };

  const reactToMessage = async (id: number, emoji: string) => {
     if (!supabase || !currentUser) return;
     
     setMessages(prev => prev.map(m => {
         if (m.id === id) {
            const currentReactions = { ...(m.reactions || {}) };
            const users = currentReactions[emoji] || [];
            
            if (users.includes(currentUser.id)) {
                currentReactions[emoji] = users.filter((u: string) => u !== currentUser.id);
                if (currentReactions[emoji].length === 0) delete currentReactions[emoji];
            } else {
                currentReactions[emoji] = [...users, currentUser.id];
            }
            return { ...m, reactions: currentReactions };
         }
         return m;
     }));

     const { data } = await supabase.from('messages').select('reactions').eq('id', id).single();
     if (data) {
        const currentReactions = data.reactions || {};
        const users = currentReactions[emoji] || [];
        if (users.includes(currentUser.id)) {
            currentReactions[emoji] = users.filter((u: string) => u !== currentUser.id);
        } else {
            currentReactions[emoji] = [...users, currentUser.id];
        }
        await supabase.from('messages').update({ reactions: currentReactions }).eq('id', id);
     }
  };

  return { messages, sendMessage, deleteMessage, editMessage, reactToMessage, onlineUsers };
};
