import React from 'react';
import { useApp } from '../../context/AppContext';
import { ShieldCheck, Bell, LogOut, User, Stethoscope, FlaskConical } from 'lucide-react';

interface HeaderProps {
  onOpenMobileMenu?: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onOpenMobileMenu }) => {
  const {
    currentUser,
    notifications,
    logout,
    setActivePatientTab,
    setActiveDoctorTab,
    setActiveLabTab,
  } = useApp();

  if (!currentUser) return null;

  const unreadCount = notifications.filter(
    (n) =>
      n.role === currentUser.role &&
      n.recipientUsername.toLowerCase() === currentUser.username.toLowerCase() &&
      !n.read
  ).length;

  const handleNotificationsClick = () => {
    if (currentUser.role === 'patient') setActivePatientTab('notifications');
    if (currentUser.role === 'doctor') setActiveDoctorTab('notifications');
    if (currentUser.role === 'laboratory') setActiveLabTab('notifications');
  };

  const getRoleBadge = () => {
    switch (currentUser.role) {
      case 'patient':
        return (
          <div className="flex items-center gap-2 text-xs">
            <span className="p-1 rounded bg-[#4F4557] text-[#F4EEE0]">
              <User className="w-3.5 h-3.5" />
            </span>
            <div className="hidden sm:block text-left">
              <span className="font-semibold text-white">{currentUser.name}</span>
              <span className="text-[#F4EEE0]/70 ml-1.5 font-mono text-[11px]">
                @{currentUser.username}
                {currentUser.bloodGroup ? ` · ${currentUser.bloodGroup}` : ''}
                {currentUser.city ? ` · ${currentUser.city}` : ''}
              </span>
            </div>
          </div>
        );
      case 'doctor':
        return (
          <div className="flex items-center gap-2 text-xs">
            <span className="p-1 rounded bg-[#4F4557] text-[#F4EEE0]">
              <Stethoscope className="w-3.5 h-3.5" />
            </span>
            <div className="hidden sm:block text-left">
              <span className="font-semibold text-white">{currentUser.name}</span>
              <span className="text-[#F4EEE0]/70 ml-1.5 font-mono text-[11px]">
                @{currentUser.username}
                {currentUser.specialty ? ` · ${currentUser.specialty}` : ''}
              </span>
            </div>
          </div>
        );
      case 'laboratory':
        return (
          <div className="flex items-center gap-2 text-xs">
            <span className="p-1 rounded bg-[#4F4557] text-[#F4EEE0]">
              <FlaskConical className="w-3.5 h-3.5" />
            </span>
            <div className="hidden sm:block text-left">
              <span className="font-semibold text-white">{currentUser.name}</span>
              <span className="text-[#F4EEE0]/70 ml-1.5 font-mono text-[11px]">
                @{currentUser.username}
                {currentUser.location ? ` · ${currentUser.location}` : ''}
              </span>
            </div>
          </div>
        );
    }
  };

  return (
    <header className="sticky top-0 z-30 bg-[#393646] text-[#F4EEE0] border-b border-[#4F4557] px-4 lg:px-6 py-3 select-none">
      <div className="flex items-center justify-between gap-4 max-w-7xl mx-auto">
        {/* Zone 1: Brand Wordmark */}
        <div className="flex items-center gap-3">
          {onOpenMobileMenu && (
            <button
              onClick={onOpenMobileMenu}
              className="lg:hidden p-1.5 text-[#F4EEE0]/80 hover:text-white hover:bg-[#4F4557] rounded-md transition-colors"
              aria-label="Toggle navigation menu"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
          )}

          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#4F4557] flex items-center justify-center border border-[#6D5D6E]/50 shadow-sm">
              <ShieldCheck className="w-4 h-4 text-[#F4EEE0]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold tracking-wider text-sm sm:text-base text-white">INTELLIMED</span>
                <span className="hidden md:inline-block text-[11px] font-mono uppercase tracking-widest text-[#F4EEE0]/60 border-l border-[#6D5D6E]/50 pl-2">
                  Digital Healthcare Ecosystem
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Zone 2: Active Role Context */}
        <div className="flex items-center gap-2">{getRoleBadge()}</div>

        {/* Zone 3: Notifications & Sign Out */}
        <div className="flex items-center gap-2 sm:gap-3">
          <button
            onClick={handleNotificationsClick}
            className="relative p-2 rounded-md bg-[#4F4557]/80 hover:bg-[#4F4557] text-[#F4EEE0] transition-colors"
            title="Notifications"
            aria-label="View notifications"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-amber-500 text-stone-900 font-mono text-[10px] font-bold rounded-full flex items-center justify-center shadow">
                {unreadCount}
              </span>
            )}
          </button>

          <button
            onClick={logout}
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md text-[#F4EEE0]/80 hover:text-white hover:bg-[#4F4557] transition-colors border border-transparent hover:border-[#6D5D6E]/50"
            title="Sign out"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Sign Out</span>
          </button>
        </div>
      </div>
    </header>
  );
};
