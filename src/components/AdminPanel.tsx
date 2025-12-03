import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { type User } from '../lib/store';
import { ArrowLeft, Save, Trash2, Key, UserPlus } from 'lucide-react';

interface AdminPanelProps {
  onBack: () => void;
}

const AdminPanel: React.FC<AdminPanelProps> = ({ onBack }) => {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [editCode, setEditCode] = useState<{ [key: string]: string }>({});
  const [editPartner, setEditPartner] = useState<{ [key: string]: string }>({});
  const [newUserPhone, setNewUserPhone] = useState('');

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    if (!supabase) return;
    const { data } = await supabase.from('users').select('*').order('created_at');
    if (data) setUsers(data);
  };

  const handleCreateUser = async () => {
    if (!supabase || !newUserPhone.trim()) return;
    setLoading(true);
    
    const { data, error } = await supabase
      .from('users')
      .insert([{ phone_number: newUserPhone }])
      .select()
      .single();

    if (error) {
      alert('Error creating user');
    } else {
      setNewUserPhone('');
      fetchUsers();
    }
    setLoading(false);
  };

  const handleUpdateCode = async (userId: string) => {
    if (!supabase) return;
    const code = editCode[userId];
    if (!code) return;

    setLoading(true);
    const { error } = await supabase
      .from('users')
      .update({ access_code: code })
      .eq('id', userId);

    if (error) {
      alert('Error updating code');
    } else {
      alert('Access code updated');
      fetchUsers();
    }
    setLoading(false);
  };

  const handleUpdatePartner = async (userId: string) => {
    if (!supabase) return;
    const partnerId = editPartner[userId];
    if (!partnerId) return;

    setLoading(true);
    const { error } = await supabase
      .from('users')
      .update({ partner_id: partnerId })
      .eq('id', userId);

    if (error) {
      alert('Error updating partner');
    } else {
      alert('Partner updated');
      fetchUsers();
    }
    setLoading(false);
  };

  const handleDeleteUser = async (userId: string) => {
    if (!confirm('Are you sure? This will delete all messages for this user too.')) return;
    if (!supabase) return;
    
    await supabase.from('messages').delete().or(`sender_id.eq.${userId},receiver_id.eq.${userId}`);
    await supabase.from('users').delete().eq('id', userId);
    fetchUsers();
  };

  return (
    <div className="w-full max-w-md bg-white h-screen md:h-[800px] md:rounded-3xl flex flex-col relative shadow-2xl overflow-hidden font-sans">
      <div className="bg-red-600 p-4 flex items-center text-white shadow-md">
        <ArrowLeft className="w-6 h-6 cursor-pointer mr-4" onClick={onBack} />
        <h1 className="text-xl font-bold">Admin Control</h1>
      </div>

      <div className="flex-1 overflow-y-auto p-4 bg-gray-50">
        <h2 className="text-lg font-bold mb-4 text-gray-700">User Management</h2>
        
        {/* Create New User */}
        <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200 mb-4">
          <div className="flex items-center space-x-2 mb-2">
            <UserPlus className="w-5 h-5 text-gray-500" />
            <h3 className="font-bold text-gray-800">Create New User</h3>
          </div>
          <div className="flex space-x-2">
            <input 
              type="tel" 
              placeholder="Phone Number" 
              className="flex-1 border-b border-gray-300 focus:border-red-500 outline-none py-1 text-sm"
              value={newUserPhone}
              onChange={(e) => setNewUserPhone(e.target.value)}
            />
            <button 
              onClick={handleCreateUser}
              className="bg-red-600 text-white px-4 py-1 rounded text-xs font-bold"
              disabled={loading}
            >
              CREATE
            </button>
          </div>
        </div>

        {/* User List */}
        <div className="space-y-4">
          {users.map(user => {
            const userAny = user as any;
            const partner = users.find(u => u.id === userAny.partner_id);
            
            return (
              <div key={user.id} className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
                <div className="flex justify-between items-center mb-3">
                  <div>
                     <div className="font-bold text-gray-800">{user.name || 'Unknown'}</div>
                     <div className="text-sm text-gray-500">{user.phone_number}</div>
                     {partner && (
                       <div className="text-xs text-green-600 mt-1">Partner: {partner.name || partner.phone_number}</div>
                     )}
                  </div>
                  <button onClick={() => handleDeleteUser(user.id)} className="text-red-500 hover:bg-red-50 p-2 rounded">
                     <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                
                {/* Access Code */}
                <div className="flex items-center space-x-2 mb-2">
                   <Key className="w-4 h-4 text-gray-400" />
                   <input 
                      type="text" 
                      placeholder="Access Code (e.g. 234)" 
                      className="flex-1 border-b border-gray-300 focus:border-red-500 outline-none py-1 text-sm"
                      value={editCode[user.id] !== undefined ? editCode[user.id] : (userAny.access_code || '')}
                      onChange={(e) => setEditCode({ ...editCode, [user.id]: e.target.value })}
                   />
                   <button 
                      onClick={() => handleUpdateCode(user.id)}
                      className="bg-red-600 text-white px-3 py-1 rounded text-xs font-bold"
                      disabled={loading}
                   >
                      SAVE
                   </button>
                </div>

                {/* Partner Selection */}
                <div className="flex items-center space-x-2">
                   <UserPlus className="w-4 h-4 text-gray-400" />
                   <select 
                      className="flex-1 border-b border-gray-300 focus:border-red-500 outline-none py-1 text-sm bg-transparent"
                      value={editPartner[user.id] !== undefined ? editPartner[user.id] : (userAny.partner_id || '')}
                      onChange={(e) => setEditPartner({ ...editPartner, [user.id]: e.target.value })}
                   >
                      <option value="">Select Partner</option>
                      {users.filter(u => u.id !== user.id).map(u => (
                        <option key={u.id} value={u.id}>{u.name || u.phone_number}</option>
                      ))}
                   </select>
                   <button 
                      onClick={() => handleUpdatePartner(user.id)}
                      className="bg-red-600 text-white px-3 py-1 rounded text-xs font-bold"
                      disabled={loading}
                   >
                      SAVE
                   </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default AdminPanel;
