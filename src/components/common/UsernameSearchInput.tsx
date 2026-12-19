import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { Role, UserAccount } from '../../types';
import { Search, CheckCircle2, X, UserCheck } from 'lucide-react';

interface UsernameSearchInputProps {
  targetRole: Role;
  value: string;
  onChange: (username: string) => void;
  label?: string;
  placeholder?: string;
  required?: boolean;
  readOnly?: boolean;
  className?: string;
}

export const UsernameSearchInput: React.FC<UsernameSearchInputProps> = ({
  targetRole,
  value,
  onChange,
  label,
  placeholder,
  required = false,
  readOnly = false,
  className = '',
}) => {
  const { accounts } = useApp();
  const [hasSearched, setHasSearched] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const roleLabel =
    targetRole === 'doctor' ? 'Doctor' : targetRole === 'laboratory' ? 'Laboratory' : 'Patient';

  const cleanQuery = value.trim().toLowerCase();

  // Strictly scoped to targetRole ONLY, and ONLY evaluated when user has typed a search query
  const matchingAccounts: UserAccount[] =
    cleanQuery.length > 0
      ? accounts.filter(
          (a) =>
            a.role === targetRole &&
            (a.username.toLowerCase().includes(cleanQuery) ||
              a.name.toLowerCase().includes(cleanQuery))
        )
      : [];

  const exactSelectedAccount =
    cleanQuery.length > 0
      ? accounts.find(
          (a) => a.role === targetRole && a.username.toLowerCase() === cleanQuery
        ) || null
      : null;

  const handleInputChange = (nextVal: string) => {
    const normalized = nextVal.replace(/\s+/g, '');
    onChange(normalized);
    if (normalized.trim().length > 0) {
      setHasSearched(true);
      setDropdownOpen(true);
    } else {
      setHasSearched(false);
      setDropdownOpen(false);
    }
  };

  const handleSelectAccount = (account: UserAccount) => {
    onChange(account.username);
    setDropdownOpen(false);
    setHasSearched(false);
  };

  const handleClear = () => {
    onChange('');
    setHasSearched(false);
    setDropdownOpen(false);
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      {label && (
        <label className="block text-xs font-semibold text-[#393646] mb-1">{label}</label>
      )}

      <div className="flex items-center gap-1.5">
        <div className="relative flex-1">
          <Search className="w-3.5 h-3.5 text-[#6D5D6E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            required={required}
            readOnly={readOnly}
            autoComplete="off"
            value={value}
            onChange={(e) => handleInputChange(e.target.value)}
            onFocus={() => {
              if (!readOnly && cleanQuery.length > 0 && !exactSelectedAccount) {
                setHasSearched(true);
                setDropdownOpen(true);
              }
            }}
            placeholder={placeholder || `Search ${roleLabel.toLowerCase()} username...`}
            className="w-full pl-8 pr-8 py-2.5 rounded-lg border border-[#6D5D6E]/35 bg-[#F4EEE0]/30 font-mono text-xs text-[#393646] focus:outline-none focus:ring-2 focus:ring-[#4F4557]"
          />
          {value && !readOnly && (
            <button
              type="button"
              onClick={handleClear}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6D5D6E] hover:text-[#393646]"
              aria-label="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {!readOnly && (
          <button
            type="button"
            onClick={() => {
              if (cleanQuery.length > 0) {
                setHasSearched(true);
                setDropdownOpen(true);
              }
            }}
            disabled={cleanQuery.length === 0}
            className="px-3 py-2.5 rounded-lg bg-[#4F4557] hover:bg-[#393646] disabled:opacity-40 text-[#F4EEE0] text-xs font-semibold shrink-0 transition-colors"
          >
            Find
          </button>
        )}
      </div>

      {/* Confirmation line ONLY after exact selection */}
      {exactSelectedAccount && !dropdownOpen && (
        <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-emerald-800 font-medium">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
          <span>
            {roleLabel} Found: <strong>{exactSelectedAccount.name}</strong> (@{exactSelectedAccount.username})
          </span>
        </div>
      )}

      {/* Search Results Dropdown — ONLY rendered after user searches */}
      {dropdownOpen && hasSearched && cleanQuery.length > 0 && !readOnly && (
        <div className="absolute z-30 left-0 right-0 mt-1 bg-white rounded-xl border border-[#6D5D6E]/40 shadow-lg max-h-52 overflow-y-auto">
          {matchingAccounts.length === 0 ? (
            <div className="p-3 text-xs text-[#6D5D6E]">
              No {roleLabel.toLowerCase()} found matching &ldquo;{value}&rdquo;. You can still enter the exact username
              manually.
            </div>
          ) : (
            <div className="divide-y divide-[#6D5D6E]/15">
              {matchingAccounts.map((acc) => (
                <button
                  key={acc.id}
                  type="button"
                  onClick={() => handleSelectAccount(acc)}
                  className="w-full px-3.5 py-2.5 text-left hover:bg-[#F4EEE0]/60 flex items-center justify-between gap-2 text-xs transition-colors"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <UserCheck className="w-3.5 h-3.5 text-[#4F4557] shrink-0" />
                    <div className="min-w-0">
                      <div className="font-semibold text-[#393646] truncate">{acc.name}</div>
                      <div className="text-[11px] font-mono text-[#6D5D6E]">@{acc.username}</div>
                    </div>
                  </div>
                  <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-[#F4EEE0] text-[#4F4557] shrink-0">
                    {acc.specialty || acc.location || acc.city || roleLabel}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
