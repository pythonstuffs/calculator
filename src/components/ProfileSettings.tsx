import React, { useState, useRef } from 'react';
import { ArrowLeft, Camera, User, Save } from 'lucide-react';
import { useStore } from '../lib/store';
import { supabase, uploadMedia } from '../lib/supabase';

interface ProfileSettingsProps {
  onBack: () => void;
}

const ProfileSettings: React.FC<ProfileSettingsProps> = ({ onBack }) => {
  const { currentUser, setCurrentUser } = useStore();
  const [name, setName] = useState(currentUser?.name || '');
  const [status, setStatus] = useState(currentUser?.status || 'Available');
  const [loading, setLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSave = async () => {
    if (!currentUser?.id || !supabase) return;
    setLoading(true);
    
    try {
        const updates = {
            name,
            status,
            // valid Supabase update payload
        };

        const { data, error } = await supabase
            .from('users')
            .update(updates)
            .eq('id', currentUser.id)
            .select()
            .single();
            
        if (error) throw error;

        if (data) {
            setCurrentUser(data);
            alert('Profile updated!');
        }
    } catch (error: any) {
        console.error('Update error:', error);
        alert(`Failed to update profile: ${error.message || 'Unknown error'}`);
    } finally {
        setLoading(false);
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !currentUser?.id || !supabase) return;
    setLoading(true);

    try {
        const url = await uploadMedia(file);
        if (url) {
            const { data, error } = await supabase
                .from('users')
                .update({ avatar_url: url })
                .eq('id', currentUser.id)
                .select()
                .single();
            
            if (error) throw error;
                
            if (data) setCurrentUser(data);
        }
    } catch (error: any) {
        console.error('Avatar error:', error);
        alert(`Failed to update avatar: ${error.message}`);
    } finally {
        setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md bg-gray-50 h-screen md:h-[800px] md:rounded-3xl flex flex-col relative shadow-2xl font-sans">
        {/* Header */}
        <div className="bg-[#008069] p-4 flex items-center text-white shadow-md">
            <ArrowLeft className="w-6 h-6 cursor-pointer mr-4" onClick={onBack} />
            <h1 className="text-xl font-bold">Profile</h1>
        </div>

        <div className="p-6 flex flex-col items-center space-y-6">
            {/* Avatar */}
            <div className="relative group cursor-pointer" onClick={() => fileInputRef.current?.click()}>
                <div className="w-40 h-40 rounded-full overflow-hidden bg-gray-200 border-4 border-white shadow-lg">
                    {currentUser?.avatar_url ? (
                        <img src={currentUser.avatar_url} alt="Profile" className="w-full h-full object-cover" />
                    ) : (
                        <div className="w-full h-full flex items-center justify-center bg-gray-300 text-gray-500">
                            <User className="w-20 h-20" />
                        </div>
                    )}
                </div>
                <div className="absolute bottom-2 right-2 bg-[#008069] p-3 rounded-full text-white shadow-lg group-hover:scale-110 transition">
                    <Camera className="w-6 h-6" />
                </div>
                <input 
                    type="file" 
                    ref={fileInputRef} 
                    className="hidden" 
                    accept="image/*" 
                    onChange={handleAvatarUpload}
                />
            </div>

            {/* Form */}
            <div className="w-full space-y-4">
                <div>
                    <label className="text-xs text-[#008069] font-bold uppercase px-1">Your Name</label>
                    <div className="flex items-center border-b-2 border-gray-200 focus-within:border-[#008069] py-2">
                        <input 
                            type="text" 
                            value={name} 
                            onChange={(e) => setName(e.target.value)}
                            className="w-full bg-transparent outline-none text-gray-800 text-lg"
                            placeholder="Enter your name"
                        />
                    </div>
                    <p className="text-xs text-gray-500 mt-1 px-1">This is not your username or pin. This name will be visible to your contacts.</p>
                </div>

                <div className="pt-4">
                    <label className="text-xs text-[#008069] font-bold uppercase px-1">About</label>
                    <div className="flex items-center border-b-2 border-gray-200 focus-within:border-[#008069] py-2">
                        <input 
                            type="text" 
                            value={status} 
                            onChange={(e) => setStatus(e.target.value)}
                            className="w-full bg-transparent outline-none text-gray-800 text-lg"
                            placeholder="Available"
                        />
                    </div>
                </div>

                <button 
                    onClick={handleSave}
                    disabled={loading}
                    className="w-full mt-8 bg-[#008069] text-white p-3 rounded-lg font-bold hover:bg-[#006d59] transition flex items-center justify-center space-x-2 shadow-md"
                >
                    {loading ? <span>Saving...</span> : <><Save className="w-5 h-5" /> <span>Save Profile</span></>}
                </button>
            </div>
        </div>
    </div>
  );
};

export default ProfileSettings;
