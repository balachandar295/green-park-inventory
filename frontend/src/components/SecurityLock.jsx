import React, { useState, useEffect, useCallback } from 'react';
import { ShieldCheck, Lock, Delete, AlertTriangle, CheckCircle2 } from 'lucide-react';
import GreenParkLogo from './GreenParkLogo';

const SECURITY_CONFIG_KEY = 'gpr_security_config';
const SECURITY_LOGS_KEY = 'gpr_security_logs';

/**
 * Deterministic frontend PIN hash so raw PINs are not stored in plain text.
 */
export const hashPin = (pin) => {
  const str = `GPR_SALT_2026_${String(pin)}_SEC`;
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
};

export const DEFAULT_SECURITY_CONFIG = {
  pinEnabled: true,
  pinHash: hashPin('1234'),
  isDefaultPin: true,
  autoLockMinutes: 15,
  lastUpdated: new Date().toISOString()
};

export const getSecurityConfig = () => {
  try {
    const saved = localStorage.getItem(SECURITY_CONFIG_KEY);
    if (!saved) return DEFAULT_SECURITY_CONFIG;
    return { ...DEFAULT_SECURITY_CONFIG, ...JSON.parse(saved) };
  } catch {
    return DEFAULT_SECURITY_CONFIG;
  }
};

export const saveSecurityConfig = (nextConfig) => {
  const updated = { ...nextConfig, lastUpdated: new Date().toISOString() };
  localStorage.setItem(SECURITY_CONFIG_KEY, JSON.stringify(updated));
  window.dispatchEvent(new Event('gpr_security_updated'));
  return updated;
};

export const getSecurityLogs = () => {
  try {
    const saved = localStorage.getItem(SECURITY_LOGS_KEY);
    return saved ? JSON.parse(saved) : [];
  } catch {
    return [];
  }
};

export const logSecurityEvent = (action, status = 'info') => {
  try {
    const logs = getSecurityLogs();
    const entry = {
      id: Date.now(),
      action,
      status,
      time: new Date().toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit'
      })
    };
    const next = [entry, ...logs].slice(0, 15);
    localStorage.setItem(SECURITY_LOGS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
};

const SecurityLock = ({ onUnlock }) => {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);
  const config = getSecurityConfig();

  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const timer = setInterval(() => {
      setCooldownSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldownSeconds]);

  const verifyPin = useCallback(
    (enteredPin) => {
      if (cooldownSeconds > 0) return;
      if (!enteredPin || enteredPin.length < 4) {
        setError('Enter your 4–6 digit security PIN');
        return;
      }

      if (hashPin(enteredPin) === config.pinHash) {
        logSecurityEvent('App unlocked with Security PIN', 'success');
        setError('');
        setFailedAttempts(0);
        setPin('');
        onUnlock();
      } else {
        const nextAttempts = failedAttempts + 1;
        setFailedAttempts(nextAttempts);
        setPin('');
        logSecurityEvent(`Failed unlock attempt (${nextAttempts})`, 'warning');

        if (nextAttempts >= 5) {
          setCooldownSeconds(30);
          setFailedAttempts(0);
          setError('Too many wrong attempts. Wait 30 seconds.');
        } else {
          setError(`Incorrect PIN (${5 - nextAttempts} attempts left)`);
        }
      }
    },
    [config.pinHash, cooldownSeconds, failedAttempts, onUnlock]
  );

  const handleDigit = useCallback(
    (digit) => {
      if (cooldownSeconds > 0) return;
      setError('');
      setPin((prev) => {
        if (prev.length >= 6) return prev;
        const next = prev + digit;
        if (next.length === 4 && config.isDefaultPin && hashPin(next) === config.pinHash) {
          setTimeout(() => verifyPin(next), 80);
        }
        return next;
      });
    },
    [cooldownSeconds, config.isDefaultPin, config.pinHash, verifyPin]
  );

  const handleBackspace = useCallback(() => {
    setError('');
    setPin((prev) => prev.slice(0, -1));
  }, []);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key >= '0' && e.key <= '9') {
        handleDigit(e.key);
      } else if (e.key === 'Backspace') {
        handleBackspace();
      } else if (e.key === 'Enter') {
        verifyPin(pin);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleDigit, handleBackspace, pin, verifyPin]);

  return (
    <div className="fixed inset-0 z-[100] bg-gradient-to-br from-[#DCFCE7] via-[#F1FBF4] to-[#D1FAE5] flex items-center justify-center p-4">
      <div className="bg-white/95 backdrop-blur-md rounded-3xl max-w-sm w-full p-6 sm:p-8 shadow-2xl border border-emerald-200/80 text-center space-y-5">
        <div className="flex flex-col items-center">
          <div className="w-16 h-16 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center shadow-sm mb-3">
            <GreenParkLogo className="w-11 h-11" />
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-[#1E824C] text-[11px] font-bold mb-2">
            <ShieldCheck size={13} />
            <span>Protected Store & Attendance</span>
          </div>
          <h2 className="text-xl font-black text-[#14532D]">Green Park Restaurant</h2>
          <p className="text-xs text-gray-500 mt-0.5">Enter your Security PIN to continue</p>
        </div>

        {/* PIN Dots Display */}
        <div className="flex items-center justify-center gap-3 py-2">
          {[0, 1, 2, 3, 4, 5].map((idx) => {
            const filled = idx < pin.length;
            const visibleSlot = idx < 4 || pin.length > 4;
            if (!visibleSlot) return null;
            return (
              <div
                key={idx}
                className={`w-4 h-4 rounded-full transition-all duration-150 border-2 ${
                  filled
                    ? 'bg-[#1E824C] border-[#1E824C] scale-110 shadow-sm'
                    : 'bg-emerald-50 border-emerald-200'
                }`}
              />
            );
          })}
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 text-xs font-bold px-3 py-2 rounded-xl flex items-center justify-center gap-1.5">
            <AlertTriangle size={14} />
            <span>{cooldownSeconds > 0 ? `Locked for ${cooldownSeconds}s` : error}</span>
          </div>
        )}

        {/* Numeric Keypad */}
        <div className="grid grid-cols-3 gap-2.5 max-w-[240px] mx-auto">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
            <button
              key={digit}
              type="button"
              disabled={cooldownSeconds > 0}
              onClick={() => handleDigit(digit)}
              className="h-12 rounded-2xl bg-[#F8FAF9] hover:bg-emerald-50 active:scale-95 border border-gray-200 hover:border-emerald-300 text-lg font-black text-[#14532D] transition-all disabled:opacity-40"
            >
              {digit}
            </button>
          ))}
          <button
            type="button"
            onClick={handleBackspace}
            className="h-12 rounded-2xl bg-gray-50 hover:bg-red-50 border border-gray-200 text-gray-600 hover:text-red-600 flex items-center justify-center transition-all"
            title="Backspace"
          >
            <Delete size={18} />
          </button>
          <button
            type="button"
            disabled={cooldownSeconds > 0}
            onClick={() => handleDigit('0')}
            className="h-12 rounded-2xl bg-[#F8FAF9] hover:bg-emerald-50 active:scale-95 border border-gray-200 hover:border-emerald-300 text-lg font-black text-[#14532D] transition-all disabled:opacity-40"
          >
            0
          </button>
          <button
            type="button"
            disabled={cooldownSeconds > 0 || pin.length < 4}
            onClick={() => verifyPin(pin)}
            className="h-12 rounded-2xl bg-gradient-to-r from-[#1E824C] to-[#16A34A] hover:from-[#166534] hover:to-[#15803D] text-white font-black text-xs flex items-center justify-center gap-1 shadow-md disabled:opacity-40 transition-all"
          >
            <CheckCircle2 size={16} />
            <span>OK</span>
          </button>
        </div>

        {config.isDefaultPin && (
          <p className="text-[11px] text-emerald-700 bg-emerald-50 border border-emerald-200/70 rounded-xl px-3 py-1.5 font-semibold">
            Default PIN: <span className="font-mono font-black">1234</span> • Change anytime in Settings → Security
          </p>
        )}

        <div className="flex items-center justify-center gap-1.5 text-[10px] text-gray-400">
          <Lock size={11} />
          <span>Frontend Session Lock • Data stays safe on this device</span>
        </div>
      </div>
    </div>
  );
};

export default SecurityLock;
