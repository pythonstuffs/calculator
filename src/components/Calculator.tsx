import React, { useState } from 'react';
import { supabase } from '../lib/supabase';
import { useStore } from '../lib/store';

interface CalculatorProps {
  onUnlock: () => void;
  onAdmin: () => void;
}

const Calculator: React.FC<CalculatorProps> = ({ onUnlock, onAdmin }) => {
  const [display, setDisplay] = useState('0');
  const [equation, setEquation] = useState('');
  const { setCurrentUser, setActiveContact } = useStore();

  const handleNumber = (num: string) => {
    setDisplay(prev => (prev === '0' ? num : prev + num));
  };

  const handleOperator = (op: string) => {
    setEquation(display + ' ' + op + ' ');
    setDisplay('0');
  };

  const handleEqual = () => {
    try {
      const fullEquation = equation + display;
      // eslint-disable-next-line no-new-func
      const result = new Function('return ' + fullEquation)();
      setDisplay(String(result));
      setEquation('');
    } catch (error) {
      setDisplay('Error');
      setEquation('');
    }
  };

  const handleClear = () => {
    setDisplay('0');
    setEquation('');
  };

  const checkAccessCode = async (code: string) => {
      // Admin override: 31 * 19 = 589
      if (display === '589') { 
          onAdmin();
          setDisplay('0');
          return;
      }

      // Find user by access code
      if (supabase) {
          try {
              const { data: user, error } = await supabase
                .from('users')
                .select('*')
                .eq('access_code', code)
                .maybeSingle();
              
              if (error) {
                  console.error("Supabase error:", error);
                  // Fallback to normal % calculation
                  try {
                    const val = parseFloat(display);
                    setDisplay(String(val / 100));
                  } catch {
                    setDisplay('Error');
                  }
                  return;
              }

              if (user) {
                  // Set this user as currentUser
                  setCurrentUser(user);
                  
                  // If user has a partner, set them as activeContact
                  if ((user as any).partner_id) {
                      const { data: partner } = await supabase
                        .from('users')
                        .select('*')
                        .eq('id', (user as any).partner_id)
                        .single();
                      
                      if (partner) {
                          setActiveContact(partner);
                      }
                  }
                  
                  onUnlock();
                  setDisplay('0');
                  return;
              } else {
                  console.log("No user found with this code.");
              }
          } catch (e) {
              console.error("Exception checking access code:", e);
          }
      }

      // Default: Normal percent calculation if not a code
      try {
        const val = parseFloat(display);
        setDisplay(String(val / 100));
      } catch {
        setDisplay('Error');
      }
  };

  const handlePercent = () => {
    // Trigger unlock check
    // 1. Admin Check
    if (equation.includes('31 * 19') || display === '589') {
        onAdmin();
        setDisplay('0');
        setEquation('');
        return;
    }

    // 2. User Access Check
    checkAccessCode(display);
  };

  const handleToggleSign = () => {
    try {
      const val = parseFloat(display);
      setDisplay(String(val * -1));
    } catch {
      // ignore
    }
  };

  return (
    <div className="w-full max-w-md bg-black text-white h-screen md:h-auto md:rounded-3xl md:shadow-2xl overflow-hidden flex flex-col">
      {/* Display */}
      <div className="flex-1 flex flex-col justify-end p-6 space-y-2">
        <div className="text-gray-400 text-right text-xl h-8">{equation}</div>
        <div className="text-right text-6xl font-light tracking-tight truncate">{display}</div>
      </div>

      {/* Keypad */}
      <div className="grid grid-cols-4 gap-1 p-4 pb-8 md:pb-4">
        <CalcButton onClick={handleClear} className="bg-gray-700 text-cyan-400">C</CalcButton>
        <CalcButton onClick={handleToggleSign} className="bg-gray-700 text-cyan-400">+/-</CalcButton>
        <CalcButton onClick={handlePercent} className="bg-gray-700 text-cyan-400">%</CalcButton>
        <CalcButton onClick={() => handleOperator('/')} className="bg-gray-700 text-cyan-400">÷</CalcButton>

        <CalcButton onClick={() => handleNumber('7')}>7</CalcButton>
        <CalcButton onClick={() => handleNumber('8')}>8</CalcButton>
        <CalcButton onClick={() => handleNumber('9')}>9</CalcButton>
        <CalcButton onClick={() => handleOperator('*')} className="bg-gray-700 text-cyan-400">×</CalcButton>

        <CalcButton onClick={() => handleNumber('4')}>4</CalcButton>
        <CalcButton onClick={() => handleNumber('5')}>5</CalcButton>
        <CalcButton onClick={() => handleNumber('6')}>6</CalcButton>
        <CalcButton onClick={() => handleOperator('-')} className="bg-gray-700 text-cyan-400">−</CalcButton>

        <CalcButton onClick={() => handleNumber('1')}>1</CalcButton>
        <CalcButton onClick={() => handleNumber('2')}>2</CalcButton>
        <CalcButton onClick={() => handleNumber('3')}>3</CalcButton>
        <CalcButton onClick={() => handleOperator('+')} className="bg-gray-700 text-cyan-400">+</CalcButton>

        <CalcButton onClick={() => handleNumber('0')} className="col-span-2 flex items-center justify-start pl-8">0</CalcButton>
        <CalcButton onClick={() => handleNumber('.')}>.</CalcButton>
        <CalcButton onClick={handleEqual} className="bg-cyan-500 text-white">=</CalcButton>
      </div>
    </div>
  );
};

const CalcButton = ({ children, onClick, className = "" }: { children: React.ReactNode, onClick: () => void, className?: string }) => (
  <button
    onClick={onClick}
    className={`h-20 rounded-full text-2xl font-medium transition active:opacity-70 flex items-center justify-center ${className || 'bg-gray-800'}`}
  >
    {children}
  </button>
);

export default Calculator;
