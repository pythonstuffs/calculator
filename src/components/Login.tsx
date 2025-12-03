import React, { useState } from 'react';
import { supabase } from '../lib/supabase';
import { useStore } from '../lib/store';
import { Phone, ArrowRight } from 'lucide-react';

const Login = () => {
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const setCurrentUser = useStore((state) => state.setCurrentUser);

  const handleLogin = async () => {
    if (!phone.trim() || !supabase) return;
    setLoading(true);

    try {
      // Check if user exists
      let { data: user, error } = await supabase
        .from('users')
        .select('*')
        .eq('phone_number', phone)
        .maybeSingle(); // CHANGED: single() -> maybeSingle() to avoid 406 on 0 results

      if (error) throw error;

      if (!user) {
        // Create new user
        const { data: newUser, error: createError } = await supabase
            .from('users')
            .insert([{ phone_number: phone }])
            .select()
            .single();
            
        if (createError) throw createError;
        user = newUser;
      }

      setCurrentUser(user);
    } catch (err) {
      console.error('Login error:', err);
      alert('Error logging in: ' + (err as any).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md bg-white h-screen md:h-[600px] md:rounded-3xl shadow-xl flex flex-col items-center justify-center p-8">
      <div className="w-20 h-20 bg-[#00a884] rounded-full flex items-center justify-center mb-6">
        <Phone className="w-10 h-10 text-white" />
      </div>
      <h2 className="text-2xl font-bold text-gray-800 mb-2">Welcome to Chat</h2>
      <p className="text-gray-500 mb-8 text-center">Enter your phone number to get started</p>
      
      <div className="w-full space-y-4">
        <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Phone Number"
            className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:border-[#00a884]"
        />
        <button
            onClick={handleLogin}
            disabled={loading}
            className="w-full bg-[#00a884] text-white p-3 rounded-lg font-bold hover:bg-[#008f6f] transition flex items-center justify-center"
        >
            {loading ? 'Connecting...' : 'Continue'}
            {!loading && <ArrowRight className="w-5 h-5 ml-2" />}
        </button>
      </div>
    </div>
  );
};

export default Login;
