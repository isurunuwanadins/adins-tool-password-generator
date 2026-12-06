"use client";

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import {
  ChevronLeft,
  KeyRound,
  Copy,
  Check,
  RefreshCw,
  ShieldCheck,
  ShieldAlert,
  Sun,
  Moon,
  Download,
  Trash2,
  Sliders,
  Layers,
  Lock,
  CheckCircle2,
  PanelLeftClose,
  PanelLeftOpen,
  Shield,
  Eye,
  EyeOff,
  AlertTriangle,
} from 'lucide-react';

type GenMode = 'password' | 'passphrase' | 'pin' | 'token' | 'checker';
type TokenKind = 'uuid' | 'hex256' | 'base64url' | 'secret512';

const WORD_LIST = [
  'amber', 'anchor', 'apollo', 'atlas', 'aurora', 'bamboo', 'beacon', 'breeze',
  'canyon', 'cedar', 'cipher', 'cobalt', 'comet', 'coral', 'cosmos', 'crystal',
  'delta', 'drift', 'eclipse', 'emerald', 'falcon', 'fjord', 'flint', 'forest',
  'galaxy', 'glacier', 'granite', 'harbor', 'horizon', 'indigo', 'island', 'ivory',
  'jasper', 'juniper', 'kestrel', 'lagoon', 'lantern', 'lotus', 'lunar', 'magnet',
  'mango', 'marble', 'matrix', 'meadow', 'meteor', 'mirage', 'monarch', 'nebula',
  'nectar', 'nimbus', 'obsidian', 'ocean', 'onyx', 'opal', 'orbit', 'orchid',
  'paradox', 'pebble', 'phoenix', 'pioneer', 'pixel', 'planet', 'prism', 'pulse',
  'quartz', 'radar', 'raven', 'redwood', 'ripple', 'river', 'rocket', 'saffron',
  'sapphire', 'saturn', 'scarlet', 'shadow', 'sierra', 'silver', 'solar', 'solstice',
  'spark', 'spectrum', 'sphinx', 'spiral', 'spruce', 'summit', 'sunrise', 'thunder',
  'timber', 'topaz', 'tornado', 'tundra', 'vector', 'velvet', 'vertex', 'vortex',
  'voyager', 'willow', 'zenith', 'zephyr',
];

function secureRandomInt(max: number): number {
  if (max <= 0) return 0;
  const limit = Math.floor(0xffffffff / max) * max;
  const buf = new Uint32Array(1);
  let val = 0;
  do {
    window.crypto.getRandomValues(buf);
    val = buf[0];
  } while (val >= limit);
  return val % max;
}

function estimateCrackTime(bits: number): string {
  if (bits <= 0) return 'Instant';
  // Assume 10^10 guesses/sec (fast offline GPU cluster)
  const seconds = Math.pow(2, bits) / 1e10;
  if (seconds < 1) return 'Instant';
  if (seconds < 60) return `${Math.round(seconds)} seconds`;
  if (seconds < 3600) return `${Math.round(seconds / 60)} minutes`;
  if (seconds < 86400) return `${Math.round(seconds / 3600)} hours`;
  const days = seconds / 86400;
  if (days < 365) return `${Math.round(days)} days`;
  const years = days / 365.25;
  if (years < 1000) return `${Math.round(years)} years`;
  if (years < 1e6) return `${Math.round(years / 1000)}k years`;
  if (years < 1e9) return `${Math.round(years / 1e6)}M years`;
  return 'Centuries+ (Uncrackable)';
}

export default function PasswordGeneratorPage() {
  const [genMode, setGenMode] = useState<GenMode>('password');
  const [password, setPassword] = useState('');

  // Random Password Options
  const [length, setLength] = useState(18);
  const [includeUpper, setIncludeUpper] = useState(true);
  const [includeLower, setIncludeLower] = useState(true);
  const [includeNumbers, setIncludeNumbers] = useState(true);
  const [includeSymbols, setIncludeSymbols] = useState(true);
  const [customSymbols, setCustomSymbols] = useState('!@#$%^&*()-_=+[]{}|;:,.<>?');
  const [excludeAmbiguous, setExcludeAmbiguous] = useState(false);
  const [excludeChars, setExcludeChars] = useState('');
  const [guaranteeEach, setGuaranteeEach] = useState(true);
  const [noConsecutive, setNoConsecutive] = useState(false);

  // Passphrase Options
  const [wordCount, setWordCount] = useState(4);
  const [separator, setSeparator] = useState('-');
  const [capitalizeWords, setCapitalizeWords] = useState(true);
  const [appendNumber, setAppendNumber] = useState(true);

  // PIN & Token Options
  const [pinLength, setPinLength] = useState(6);
  const [tokenKind, setTokenKind] = useState<TokenKind>('hex256');

  // Bulk & History
  const [bulkCount, setBulkCount] = useState(5);
  const [bulkList, setBulkList] = useState<string[]>([]);
  const [history, setHistory] = useState<string[]>([]);

  const [copied, setCopied] = useState(false);
  const [showCustomPwd, setShowCustomPwd] = useState(true);
  const [customCheckPwd, setCustomCheckPwd] = useState('');
  const [railCollapsed, setRailCollapsed] = useState(false);
  const [isDark, setIsDark] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  useEffect(() => {
    setIsDark(document.documentElement.classList.contains('dark'));
  }, []);

  const toggleTheme = () => {
    const next = !isDark;
    setIsDark(next);
    document.documentElement.classList.toggle('dark', next);
    try {
      localStorage.setItem('theme', next ? 'dark' : 'light');
    } catch {}
  };

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2200);
  };

  const generateSingle = (): string => {
    if (typeof window === 'undefined' || !window.crypto) return '';

    if (genMode === 'passphrase') {
      const picked: string[] = [];
      for (let i = 0; i < wordCount; i++) {
        let w = WORD_LIST[secureRandomInt(WORD_LIST.length)];
        if (capitalizeWords) w = w.charAt(0).toUpperCase() + w.slice(1);
        picked.push(w);
      }
      let out = picked.join(separator);
      if (appendNumber) out += `${separator}${secureRandomInt(90) + 10}`;
      return out;
    }

    if (genMode === 'pin') {
      let pin = '';
      for (let i = 0; i < pinLength; i++) {
        let digit = String(secureRandomInt(10));
        if (noConsecutive && pin.endsWith(digit)) {
          digit = String((Number(digit) + 1 + secureRandomInt(8)) % 10);
        }
        pin += digit;
      }
      return pin;
    }

    if (genMode === 'token') {
      if (tokenKind === 'uuid') {
        return typeof window.crypto.randomUUID === 'function'
          ? window.crypto.randomUUID()
          : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
              const r = secureRandomInt(16);
              const v = c === 'x' ? r : (r & 0x3) | 0x8;
              return v.toString(16);
            });
      }
      const byteLen = tokenKind === 'secret512' ? 64 : 32;
      const bytes = new Uint8Array(byteLen);
      window.crypto.getRandomValues(bytes);
      if (tokenKind === 'base64url') {
        return btoa(String.fromCharCode(...bytes))
          .replace(/\+/g, '-')
          .replace(/\//g, '_')
          .replace(/=+$/, '');
      }
      return Array.from(bytes)
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }

    // Random Password
    const ambiguous = new Set(['0', 'O', 'o', '1', 'l', 'I']);
    const excluded = new Set(excludeChars.split(''));
    const filterSet = (str: string) =>
      str
        .split('')
        .filter((ch) => (!excludeAmbiguous || !ambiguous.has(ch)) && !excluded.has(ch))
        .join('');

    const sets: string[] = [];
    if (includeUpper) sets.push(filterSet('ABCDEFGHIJKLMNOPQRSTUVWXYZ'));
    if (includeLower) sets.push(filterSet('abcdefghijklmnopqrstuvwxyz'));
    if (includeNumbers) sets.push(filterSet('0123456789'));
    if (includeSymbols) sets.push(filterSet(customSymbols || '!@#$%^&*'));

    const validSets = sets.filter((s) => s.length > 0);
    const pool = validSets.join('');
    if (!pool) return '';

    const chars: string[] = [];
    if (guaranteeEach) {
      for (const s of validSets) {
        if (chars.length < length) {
          chars.push(s[secureRandomInt(s.length)]);
        }
      }
    }

    while (chars.length < length) {
      const ch = pool[secureRandomInt(pool.length)];
      if (noConsecutive && chars.length > 0 && chars[chars.length - 1] === ch && pool.length > 1) {
        continue;
      }
      chars.push(ch);
    }

    // Fisher-Yates shuffle
    for (let i = chars.length - 1; i > 0; i--) {
      const j = secureRandomInt(i + 1);
      [chars[i], chars[j]] = [chars[j], chars[i]];
    }
    return chars.join('');
  };

  const regenerate = () => {
    if (genMode === 'checker') return;
    const val = generateSingle();
    if (!val) {
      setPassword('Select at least 1 character set');
      return;
    }
    setPassword(val);
    setHistory((prev) => [val, ...prev.filter((p) => p !== val)].slice(0, 12));
  };

  useEffect(() => {
    regenerate();
  }, [
    genMode,
    length,
    includeUpper,
    includeLower,
    includeNumbers,
    includeSymbols,
    customSymbols,
    excludeAmbiguous,
    excludeChars,
    guaranteeEach,
    noConsecutive,
    wordCount,
    separator,
    capitalizeWords,
    appendNumber,
    pinLength,
    tokenKind,
  ]);

  const handleGenerateBulk = () => {
    const list: string[] = [];
    for (let i = 0; i < bulkCount; i++) {
      const item = generateSingle();
      if (item) list.push(item);
    }
    setBulkList(list);
    showToast(`Generated ${list.length} passwords`);
  };

  const handleExportBulk = () => {
    if (bulkList.length === 0) return;
    const blob = new Blob([bulkList.join('\n')], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `passwords-${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Downloaded passwords .TXT');
  };

  const activeAuditInput = genMode === 'checker' ? customCheckPwd : password;

  const audit = useMemo(() => {
    const pwd = activeAuditInput;
    let poolSize = 0;
    const hasLower = /[a-z]/.test(pwd);
    const hasUpper = /[A-Z]/.test(pwd);
    const hasNum = /[0-9]/.test(pwd);
    const hasSym = /[^A-Za-z0-9]/.test(pwd);
    if (hasLower) poolSize += 26;
    if (hasUpper) poolSize += 26;
    if (hasNum) poolSize += 10;
    if (hasSym) poolSize += 32;

    const commonWeak = ['password', '123456', '12345678', 'qwerty', 'admin', 'letmein', 'welcome', 'iloveyou', '111111', 'abc123', 'pass123'];
    const lowerPwd = pwd.toLowerCase();
    const warnings: string[] = [];
    if (pwd.length > 0 && pwd.length < 12) warnings.push('Shorter than 12 characters — easy to brute-force');
    if (commonWeak.some((w) => lowerPwd.includes(w))) warnings.push('Contains a commonly leaked password pattern');
    if (/(012|123|234|345|456|567|678|789|abc|bcd|cde|qwerty|asdf)/i.test(pwd)) warnings.push('Contains sequential keyboard or number patterns');
    if (/(.)\1{2,}/.test(pwd)) warnings.push('Contains 3+ repeated identical characters');
    if (pwd.length > 0 && !hasSym) warnings.push('Missing special symbols (!@#$%)');
    if (pwd.length > 0 && !hasNum) warnings.push('Missing numbers (0-9)');
    if (pwd.length > 0 && (!hasUpper || !hasLower)) warnings.push('Mix both uppercase and lowercase letters');

    let bits = poolSize > 0 ? Math.round(pwd.length * Math.log2(poolSize)) : 0;
    if (warnings.length >= 2) bits = Math.max(0, bits - warnings.length * 10);
    const pct = pwd.length === 0 ? 0 : Math.min(100, Math.round((bits / 100) * 100));
    const crackTime = pwd.length === 0 ? '—' : estimateCrackTime(bits);
    let label = pwd.length === 0 ? 'Enter a password to check' : 'Weak';
    let barColor = 'bg-rose-500';
    let textColor = 'text-rose-500';
    if (bits >= 80) {
      label = 'Ultra Strong';
      barColor = 'bg-emerald-500';
      textColor = 'text-emerald-500';
    } else if (bits >= 60) {
      label = 'Strong';
      barColor = 'bg-blue-500';
      textColor = 'text-blue-500';
    } else if (bits >= 40) {
      label = 'Moderate';
      barColor = 'bg-amber-500';
      textColor = 'text-amber-500';
    }
    return { bits, pct, crackTime, label, barColor, textColor, hasLower, hasUpper, hasNum, hasSym, warnings, length: pwd.length };
  }, [activeAuditInput]);

  return (
    <div className="fixed inset-0 z-[90] w-full h-[100dvh] overflow-hidden flex flex-col bg-[#F3F5F8] dark:bg-[#0B0F17] text-[#0F172A] dark:text-slate-100 transition-colors">
      {/* TOP BAR */}
      <header className="h-[52px] shrink-0 bg-white dark:bg-[#111827] border-b border-[#E5E7EB] dark:border-slate-800 px-3 sm:px-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <Link
            href="/tools"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#F8FAFC] dark:bg-slate-800 border border-[#CBD5E1] dark:border-slate-700 hover:bg-[#EFF6FF] dark:hover:bg-slate-700 text-[12px] font-semibold shrink-0"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Back to Tools</span>
            <span className="sm:hidden">Tools</span>
          </Link>
          <div className="min-w-0">
            <div className="text-[14px] font-bold truncate flex items-center gap-1.5">
              <KeyRound className="w-4 h-4 text-[#2563EB] shrink-0" />
              Password Generator &amp; Security Meter
            </div>
            <div className="text-[11px] text-[#94A3B8] truncate">Web Crypto API • 100% Offline • Zero Storage</div>
          </div>
        </div>

        {/* Mode Switcher */}
        <div className="hidden md:flex items-center gap-1 bg-[#F8FAFC] dark:bg-slate-800/80 p-1 rounded-xl border border-[#E5E7EB] dark:border-slate-700">
          {(
            [
              { id: 'password', label: 'Password' },
              { id: 'passphrase', label: 'Passphrase' },
              { id: 'pin', label: 'PIN Code' },
              { id: 'token', label: 'API / Hex / UUID' },
              { id: 'checker', label: 'Strength Checker' },
            ] as const
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setGenMode(m.id)}
              className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
                genMode === m.id
                  ? 'bg-[#EFF6FF] dark:bg-blue-600/20 text-[#2563EB] dark:text-blue-400 shadow-2xs'
                  : 'text-[#475569] dark:text-slate-300'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={toggleTheme}
            title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className="p-2 rounded-lg bg-[#F8FAFC] dark:bg-slate-800 border border-[#CBD5E1] dark:border-slate-700 cursor-pointer"
          >
            {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-600" />}
          </button>

          <button
            type="button"
            onClick={regenerate}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer shadow-sm"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Generate
          </button>
        </div>
      </header>

      {/* MAIN WORKSPACE (Full-Page Studio + Left Rail) */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* LEFT RAIL */}
        <aside className={`hidden md:flex shrink-0 bg-white dark:bg-[#111827] border-r border-[#E5E7EB] dark:border-slate-800 hidden md:flex flex-col transition-all duration-200 ${railCollapsed ? 'w-[44px]' : 'w-[240px]'}`}>
          {railCollapsed ? (
            <div className="flex flex-col items-center py-3">
              <button type="button" onClick={() => setRailCollapsed(false)} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">
                <PanelLeftOpen className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <>
              <div className="p-3 border-b border-[#E5E7EB] dark:border-slate-800 space-y-1.5">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Generator Mode</span>
                  <button type="button" onClick={() => setRailCollapsed(true)} className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">
                    <PanelLeftClose className="w-4 h-4" />
                  </button>
                </div>
                {(
                  [
                    { id: 'password', label: 'Random Password' },
                    { id: 'passphrase', label: 'Word Passphrase' },
                    { id: 'pin', label: 'Numeric PIN' },
                    { id: 'token', label: 'API / Hex / UUID' },
                    { id: 'checker', label: 'Strength Checker' },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setGenMode(m.id)}
                    className={`w-full px-3 py-2 rounded-xl text-xs font-semibold text-left flex items-center gap-2 cursor-pointer transition-all ${
                      genMode === m.id
                        ? 'bg-[#EFF6FF] dark:bg-blue-600/20 text-[#2563EB] dark:text-blue-400'
                        : 'text-[#475569] dark:text-slate-300 hover:bg-[#F8FAFC] dark:hover:bg-slate-800'
                    }`}
                  >
                    <Shield className="w-3.5 h-3.5 shrink-0" />
                    {m.label}
                  </button>
                ))}
              </div>

              <div className="p-3 border-b border-[#E5E7EB] dark:border-slate-800 space-y-1.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Quick Presets</div>
                {[
                  { label: 'Strict 24-Char', apply: () => { setGenMode('password'); setLength(24); setIncludeUpper(true); setIncludeLower(true); setIncludeNumbers(true); setIncludeSymbols(true); setExcludeAmbiguous(true); } },
                  { label: 'Wi-Fi Key (16)', apply: () => { setGenMode('password'); setLength(16); setIncludeUpper(true); setIncludeLower(true); setIncludeNumbers(true); setIncludeSymbols(false); } },
                  { label: '4-Word Memorable', apply: () => { setGenMode('passphrase'); setWordCount(4); setCapitalizeWords(true); setAppendNumber(true); } },
                  { label: '6-Digit Banking PIN', apply: () => { setGenMode('pin'); setPinLength(6); setNoConsecutive(true); } },
                ].map((pr) => (
                  <button
                    key={pr.label}
                    type="button"
                    onClick={pr.apply}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-[#F8FAFC] dark:bg-slate-800/70 hover:border-[#2563EB] border border-transparent text-left text-xs font-medium cursor-pointer"
                  >
                    {pr.label}
                  </button>
                ))}
              </div>

              <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">History ({history.length})</span>
                  {history.length > 0 && (
                    <button type="button" onClick={() => setHistory([])} className="text-[10px] text-rose-500 hover:underline cursor-pointer">Clear</button>
                  )}
                </div>
                {history.map((h, i) => (
                  <div key={i} className="px-2 py-1.5 rounded-lg bg-[#F8FAFC] dark:bg-slate-800/60 flex items-center justify-between gap-1.5 text-[11px] font-mono">
                    <span className="truncate">{h}</span>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(h).catch(() => {});
                        showToast('Copied from history');
                      }}
                      className="text-[#2563EB] shrink-0 cursor-pointer"
                    >
                      <Copy className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            </>
          )}
        </aside>

        {/* FULL-WIDTH STUDIO CONTENT */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 min-w-0">
          {toastMsg && (
            <div className="fixed top-20 right-6 z-50 px-4 py-2 rounded-xl bg-slate-900 dark:bg-slate-800 text-white text-xs font-semibold shadow-xl flex items-center gap-2 border border-slate-700">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              {toastMsg}
            </div>
          )}

          <div className="w-full space-y-5">
          {/* Mobile Mode Switcher */}
          <div className="flex md:hidden gap-1.5 overflow-x-auto pb-1">
            {(['password', 'passphrase', 'pin', 'token', 'checker'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setGenMode(m)}
                className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-semibold border capitalize ${
                  genMode === m ? 'bg-[#2563EB] text-white border-[#2563EB]' : 'bg-white dark:bg-slate-800 border-[#E5E7EB] dark:border-slate-700'
                }`}
              >
                {m}
              </button>
            ))}
          </div>

          {/* Password Output / Custom Strength Checker Card */}
          <div className="p-5 sm:p-7 rounded-2xl bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold uppercase tracking-wider text-slate-500">
                {genMode === 'checker' ? 'Type or Paste Any Password to Audit Offline' : 'Generated Secret (Editable to Audit)'}
              </span>
              <span className="font-mono font-bold text-[#2563EB]">{audit.length} chars • {audit.bits} bits</span>
            </div>

            <div className="relative flex items-center gap-2">
              <input
                type={genMode === 'checker' && !showCustomPwd ? 'password' : 'text'}
                value={activeAuditInput}
                onChange={(e) => (genMode === 'checker' ? setCustomCheckPwd(e.target.value) : setPassword(e.target.value))}
                placeholder={genMode === 'checker' ? 'Type your password here to check strength...' : ''}
                className="w-full py-4 px-5 pr-32 rounded-xl bg-[#F8FAFC] dark:bg-slate-900 border border-[#CBD5E1] dark:border-slate-700 text-lg sm:text-2xl font-mono font-bold tracking-wide outline-none focus:border-[#2563EB]"
              />
              <div className="absolute right-2 flex items-center gap-1.5">
                {genMode === 'checker' ? (
                  <button type="button" onClick={() => setShowCustomPwd((v) => !v)} title="Show / Hide Password" className="p-2.5 rounded-lg bg-white dark:bg-slate-800 border border-[#CBD5E1] dark:border-slate-700 cursor-pointer">
                    {showCustomPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                ) : (
                  <button type="button" onClick={regenerate} title="Regenerate" className="p-2.5 rounded-lg bg-white dark:bg-slate-800 border border-[#CBD5E1] dark:border-slate-700 hover:border-[#2563EB] cursor-pointer">
                    <RefreshCw className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(activeAuditInput).catch(() => {});
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1800);
                    showToast('Copied to clipboard');
                  }}
                  className="px-3 py-2.5 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
                >
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>
            </div>

            {audit.warnings.length > 0 && (
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 space-y-1">
                <div className="text-xs font-bold text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5" /> Security Findings &amp; Recommendations
                </div>
                <ul className="text-[11px] text-amber-700 dark:text-amber-200 list-disc ml-5 space-y-0.5">
                  {audit.warnings.map((w) => (
                    <li key={w}>{w}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Strength Bar & Crack Time */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className={`font-bold flex items-center gap-1.5 ${audit.textColor}`}>
                  {audit.bits >= 60 ? <ShieldCheck className="w-4 h-4" /> : <ShieldAlert className="w-4 h-4" />}
                  {audit.label} ({audit.bits} bits entropy)
                </span>
                <span className="text-slate-500 dark:text-slate-400">
                  Est. Brute-Force Time: <strong className="text-[#0F172A] dark:text-white">{audit.crackTime}</strong>
                </span>
              </div>
              <div className="w-full h-2.5 bg-[#E5E7EB] dark:bg-slate-800 rounded-full overflow-hidden">
                <div className={`h-full rounded-full transition-all duration-300 ${audit.barColor}`} style={{ width: `${audit.pct}%` }} />
              </div>
              <div className="flex flex-wrap gap-2 pt-1 text-[11px] font-semibold">
                {[
                  { label: 'Uppercase', ok: audit.hasUpper },
                  { label: 'Lowercase', ok: audit.hasLower },
                  { label: 'Numbers', ok: audit.hasNum },
                  { label: 'Symbols', ok: audit.hasSym },
                ].map((c) => (
                  <span key={c.label} className={`px-2 py-0.5 rounded-full border ${c.ok ? 'bg-emerald-50 dark:bg-emerald-500/15 border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300' : 'bg-[#F8FAFC] dark:bg-slate-800 border-[#E5E7EB] dark:border-slate-700 text-slate-400'}`}>
                    {c.ok ? '✓' : '·'} {c.label}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Options Column */}
            <div className="lg:col-span-7 p-5 sm:p-6 rounded-2xl bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-slate-800 shadow-sm space-y-5">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5 text-[#2563EB]" /> Generator &amp; Advanced Options
              </h2>

              {genMode === 'password' && (
                <div className="space-y-4 text-xs">
                  <div>
                    <div className="flex justify-between font-semibold mb-1.5">
                      <span>Length</span>
                      <span className="text-[#2563EB] font-mono font-bold">{length} characters</span>
                    </div>
                    <input type="range" min={6} max={128} value={length} onChange={(e) => setLength(Number(e.target.value))} className="w-full accent-[#2563EB]" />
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    {[
                      { label: 'Uppercase (A-Z)', state: includeUpper, setter: setIncludeUpper },
                      { label: 'Lowercase (a-z)', state: includeLower, setter: setIncludeLower },
                      { label: 'Numbers (0-9)', state: includeNumbers, setter: setIncludeNumbers },
                      { label: 'Symbols (!@#$%)', state: includeSymbols, setter: setIncludeSymbols },
                    ].map((opt) => (
                      <label key={opt.label} className={`p-3 rounded-xl border flex items-center justify-between cursor-pointer font-semibold ${opt.state ? 'bg-[#EFF6FF] dark:bg-blue-600/15 border-[#2563EB]/40' : 'bg-[#F8FAFC] dark:bg-slate-800 border-[#E5E7EB] dark:border-slate-700 text-slate-400'}`}>
                        <span>{opt.label}</span>
                        <input type="checkbox" checked={opt.state} onChange={(e) => opt.setter(e.target.checked)} className="accent-[#2563EB]" />
                      </label>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                    <label className="p-2.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-800 border border-[#E5E7EB] dark:border-slate-700 flex items-center gap-2 cursor-pointer font-medium">
                      <input type="checkbox" checked={excludeAmbiguous} onChange={(e) => setExcludeAmbiguous(e.target.checked)} className="accent-[#2563EB]" />
                      <span>No 0/O/1/l/I</span>
                    </label>
                    <label className="p-2.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-800 border border-[#E5E7EB] dark:border-slate-700 flex items-center gap-2 cursor-pointer font-medium">
                      <input type="checkbox" checked={guaranteeEach} onChange={(e) => setGuaranteeEach(e.target.checked)} className="accent-[#2563EB]" />
                      <span>Require All Types</span>
                    </label>
                    <label className="p-2.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-800 border border-[#E5E7EB] dark:border-slate-700 flex items-center gap-2 cursor-pointer font-medium">
                      <input type="checkbox" checked={noConsecutive} onChange={(e) => setNoConsecutive(e.target.checked)} className="accent-[#2563EB]" />
                      <span>No Repeat Chars</span>
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-500 mb-1">Custom Symbols Pool</label>
                      <input type="text" value={customSymbols} onChange={(e) => setCustomSymbols(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[#F8FAFC] dark:bg-slate-800 border border-[#CBD5E1] dark:border-slate-700 font-mono outline-none" />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-500 mb-1">Exclude Specific Characters</label>
                      <input type="text" value={excludeChars} onChange={(e) => setExcludeChars(e.target.value)} placeholder={`e.g. "'\\/`} className="w-full px-3 py-2 rounded-xl bg-[#F8FAFC] dark:bg-slate-800 border border-[#CBD5E1] dark:border-slate-700 font-mono outline-none" />
                    </div>
                  </div>
                </div>
              )}

              {genMode === 'passphrase' && (
                <div className="space-y-4 text-xs">
                  <div>
                    <div className="flex justify-between font-semibold mb-1.5">
                      <span>Word Count</span>
                      <span className="text-[#2563EB] font-mono font-bold">{wordCount} words</span>
                    </div>
                    <input type="range" min={3} max={10} value={wordCount} onChange={(e) => setWordCount(Number(e.target.value))} className="w-full accent-[#2563EB]" />
                  </div>
                  <div className="grid grid-cols-3 gap-2.5">
                    <div>
                      <label className="block font-semibold text-slate-500 mb-1">Separator</label>
                      <select value={separator} onChange={(e) => setSeparator(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[#F8FAFC] dark:bg-slate-800 border border-[#CBD5E1] dark:border-slate-700 outline-none">
                        <option value="-">Hyphen (-)</option>
                        <option value="_">Underscore (_)</option>
                        <option value=".">Dot (.)</option>
                        <option value=" ">Space</option>
                      </select>
                    </div>
                    <label className="p-3 rounded-xl bg-[#F8FAFC] dark:bg-slate-800 border border-[#E5E7EB] dark:border-slate-700 flex items-center gap-2 cursor-pointer font-semibold self-end">
                      <input type="checkbox" checked={capitalizeWords} onChange={(e) => setCapitalizeWords(e.target.checked)} className="accent-[#2563EB]" />
                      <span>Capitalize</span>
                    </label>
                    <label className="p-3 rounded-xl bg-[#F8FAFC] dark:bg-slate-800 border border-[#E5E7EB] dark:border-slate-700 flex items-center gap-2 cursor-pointer font-semibold self-end">
                      <input type="checkbox" checked={appendNumber} onChange={(e) => setAppendNumber(e.target.checked)} className="accent-[#2563EB]" />
                      <span>Add Number</span>
                    </label>
                  </div>
                </div>
              )}

              {genMode === 'pin' && (
                <div className="space-y-4 text-xs">
                  <div>
                    <div className="flex justify-between font-semibold mb-1.5">
                      <span>PIN Digits</span>
                      <span className="text-[#2563EB] font-mono font-bold">{pinLength} digits</span>
                    </div>
                    <input type="range" min={4} max={12} value={pinLength} onChange={(e) => setPinLength(Number(e.target.value))} className="w-full accent-[#2563EB]" />
                  </div>
                  <label className="p-3 rounded-xl bg-[#F8FAFC] dark:bg-slate-800 border border-[#E5E7EB] dark:border-slate-700 flex items-center gap-2 cursor-pointer font-semibold">
                    <input type="checkbox" checked={noConsecutive} onChange={(e) => setNoConsecutive(e.target.checked)} className="accent-[#2563EB]" />
                    <span>Avoid repeating consecutive digits</span>
                  </label>
                </div>
              )}

              {genMode === 'token' && (
                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  {(
                    [
                      { id: 'uuid', label: 'UUID v4' },
                      { id: 'hex256', label: '256-bit Hex Key' },
                      { id: 'base64url', label: 'Base64URL Token' },
                      { id: 'secret512', label: '512-bit JWT Secret' },
                    ] as const
                  ).map((tk) => (
                    <button
                      key={tk.id}
                      type="button"
                      onClick={() => setTokenKind(tk.id)}
                      className={`p-3 rounded-xl border font-semibold cursor-pointer text-left ${
                        tokenKind === tk.id
                          ? 'bg-[#EFF6FF] dark:bg-blue-600/20 border-[#2563EB] text-[#2563EB]'
                          : 'bg-[#F8FAFC] dark:bg-slate-800 border-[#E5E7EB] dark:border-slate-700'
                      }`}
                    >
                      {tk.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Bulk Generator & Session History Column */}
            <div className="lg:col-span-5 space-y-5">
              <div className="p-5 rounded-2xl bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-slate-800 shadow-sm space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-[#2563EB]" /> Bulk Generator
                  </h2>
                  <div className="flex items-center gap-1.5 text-xs">
                    <select value={bulkCount} onChange={(e) => setBulkCount(Number(e.target.value))} className="px-2 py-1 rounded-lg bg-[#F8FAFC] dark:bg-slate-800 border border-[#CBD5E1] dark:border-slate-700 outline-none">
                      <option value={5}>5</option>
                      <option value={10}>10</option>
                      <option value={20}>20</option>
                    </select>
                    <button type="button" onClick={handleGenerateBulk} className="px-3 py-1 rounded-lg bg-[#2563EB] text-white font-semibold cursor-pointer">
                      Generate
                    </button>
                  </div>
                </div>

                {bulkList.length > 0 && (
                  <div className="space-y-2">
                    <div className="max-h-40 overflow-y-auto p-2.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-900 border border-[#E5E7EB] dark:border-slate-800 font-mono text-[11px] space-y-1">
                      {bulkList.map((item, idx) => (
                        <div key={idx} className="truncate select-all">{item}</div>
                      ))}
                    </div>
                    <div className="flex gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(bulkList.join('\n')).catch(() => {});
                          showToast('Copied all bulk passwords');
                        }}
                        className="flex-1 py-1.5 rounded-lg bg-[#F8FAFC] dark:bg-slate-800 border border-[#CBD5E1] dark:border-slate-700 font-semibold cursor-pointer"
                      >
                        Copy All
                      </button>
                      <button type="button" onClick={handleExportBulk} className="flex-1 py-1.5 rounded-lg bg-[#10B981] text-white font-semibold flex items-center justify-center gap-1 cursor-pointer">
                        <Download className="w-3.5 h-3.5" /> .TXT
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div className="p-5 rounded-2xl bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-slate-800 shadow-sm space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-emerald-500" /> Session History ({history.length})
                  </h2>
                  {history.length > 0 && (
                    <button type="button" onClick={() => setHistory([])} className="text-[11px] text-rose-500 hover:underline flex items-center gap-1 cursor-pointer">
                      <Trash2 className="w-3 h-3" /> Clear
                    </button>
                  )}
                </div>
                <div className="max-h-44 overflow-y-auto space-y-1.5">
                  {history.map((h, i) => (
                    <div key={i} className="px-2.5 py-1.5 rounded-lg bg-[#F8FAFC] dark:bg-slate-800/60 flex items-center justify-between gap-2 text-xs font-mono">
                      <span className="truncate">{h}</span>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(h).catch(() => {});
                          showToast('Copied from history');
                        }}
                        className="text-[#2563EB] shrink-0 cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
          </div>
        </main>
      </div>
    </div>
  );
}

// Copyright (c) 2026 Isuru Sameera (https://adins.lk)
