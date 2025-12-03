import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useStore, type User } from '../lib/store'; // Fixed import
import { User as UserIcon, LogOut, Settings } from 'lucide-react';
import ProfileSettings from './ProfileSettings';

const ContactList = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [showProfile, setShowProfile] = useState(false);
  const { currentUser, setCurrentUser, setActiveContact } = useStore();

  useEffect(() => {
    if (!supabase) return;
    
    const fetchUsers = async () => {
        const { data } = await supabase
            .from('users')
            .select('*')
            .neq('id', currentUser?.id); // Don't show self
        
        if (data) setUsers(data);
    };

    fetchUsers();
    
    // Subscribe to user updates (e.g. status/avatar changes)
    const channel = supabase.channel('users_list')
        .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'users' }, (payload) => {
            setUsers(prev => prev.map(u => u.id === payload.new.id ? payload.new as User : u));
        })
        .subscribe();
        
    return () => { supabase.removeChannel(channel); };
  }, [currentUser]);

  if (showProfile) {
      return <ProfileSettings onBack={() => setShowProfile(false)} />;
  }

  return (
    <div className="w-full max-w-md bg-white h-screen md:h-[800px] md:rounded-3xl shadow-xl flex flex-col">
      <div className="bg-[#008069] p-4 text-white flex justify-between items-center shadow-md z-10">
        <h1 className="text-xl font-bold">Chats</h1>
        <div className="flex items-center space-x-3">
            <button onClick={() => setShowProfile(true)} title="Profile">
                {currentUser?.avatar_url ? (
                    <img src={currentUser.avatar_url} alt="Me" className="w-8 h-8 rounded-full object-cover border border-white/50" />
                ) : (
                    <Settings className="w-6 h-6" />
                )}
            </button>
            <button onClick={() => setCurrentUser(null)} className="hover:bg-[#006d59] rounded-full p-1" title="Logout">
                <LogOut className="w-5 h-5" />
            </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto bg-white">
        {users.map((user) => (
            <div 
                key={user.id}
                onClick={() => setActiveContact(user)}
                className="flex items-center p-4 hover:bg-gray-50 cursor-pointer border-b border-gray-100 transition"
            >
                <div className="w-12 h-12 bg-gray-200 rounded-full overflow-hidden mr-4 flex-shrink-0">
                    {user.avatar_url ? (
                        <img src={user.avatar_url} alt={user.name} className="w-full h-full object-cover" />
                    ) : (
                        <div className="w-full h-full flex items-center justify-center">
                            <UserIcon className="w-6 h-6 text-gray-500" />
                        </div>
                    )}
                </div>
                <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-baseline mb-1">
                        <h3 className="font-semibold text-gray-900 truncate">{user.name || user.phone_number}</h3>
                    </div>
                    <p className="text-sm text-gray-500 truncate">{user.status || 'Available'}</p>
                </div>
            </div>
        ))}
        
        {users.length === 0 && (
            <div className="p-8 text-center text-gray-500">
                <p>No contacts found.</p>
                <p className="text-xs mt-2">Invite friends or open in another browser to test.</p>
            </div>
        )}
      </div>
    </div>
  );
};

export default ContactList;
