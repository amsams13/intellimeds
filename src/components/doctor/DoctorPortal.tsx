import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { DoctorNotifications } from './DoctorNotifications';
import { DoctorBookingsSchedule } from './DoctorBookingsSchedule';
import { DoctorAppointmentsPatients } from './DoctorAppointmentsPatients';
import { DoctorPatientRecord } from './DoctorPatientRecord';
import { DoctorCreatePrescription } from './DoctorCreatePrescription';
import { AuditSecurityView } from '../common/AuditSecurityView';
import {
  Bell,
  Calendar,
  Search,
  FileText,
  FilePlus,
  ShieldCheck,
  Stethoscope,
  Menu,
  X,
} from 'lucide-react';

export const DoctorPortal: React.FC = () => {
  const {
    currentUser,
    activeDoctorTab,
    setActiveDoctorTab,
    notifications,
    appointments,
    selectedPatientUsername,
  } = useApp();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  if (!currentUser) return null;

  const unreadNotifs = notifications.filter(
    (n) =>
      n.role === 'doctor' &&
      n.recipientUsername.toLowerCase() === currentUser.username.toLowerCase() &&
      !n.read
  ).length;

  const pendingBookingsCount = appointments.filter(
    (a) =>
      a.doctorUsername.toLowerCase() === currentUser.username.toLowerCase() &&
      a.status === 'Requested'
  ).length;

  const navItems = [
    { id: 'notifications', label: 'Notifications', icon: Bell, badge: unreadNotifs },
    { id: 'bookings', label: 'Bookings from People', icon: Calendar, badge: pendingBookingsCount },
    { id: 'appointments_patients', label: 'Search Patient & Lab', icon: Search },
    { id: 'patient_record', label: 'Patient Clinical Record', icon: FileText },
    { id: 'create_rx', label: 'Create Prescription', icon: FilePlus },
    { id: 'audit_security', label: 'Activity & Audit Log', icon: ShieldCheck },
  ];

  const handleSelectTab = (id: string) => {
    setActiveDoctorTab(id);
    setMobileNavOpen(false);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 lg:px-6 py-6">
      <div className="flex flex-col lg:flex-row gap-6">
        {/* Mobile Toggle */}
        <div className="lg:hidden flex items-center justify-between bg-[#393646] text-[#F4EEE0] p-3.5 rounded-xl border border-[#4F4557]">
          <div className="flex items-center gap-2 font-semibold text-sm">
            <Stethoscope className="w-4 h-4 text-emerald-400" />
            <span>Doctor Portal · {navItems.find((i) => i.id === activeDoctorTab)?.label}</span>
          </div>
          <button
            onClick={() => setMobileNavOpen(!mobileNavOpen)}
            className="p-1.5 rounded-lg bg-[#4F4557] text-[#F4EEE0]"
          >
            {mobileNavOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>

        {/* Sidebar */}
        <aside
          className={`${
            mobileNavOpen ? 'block' : 'hidden'
          } lg:block w-full lg:w-64 shrink-0 space-y-2`}
        >
          <div className="bg-[#393646] rounded-xl p-3 border border-[#4F4557] shadow-sm">
            <div className="px-3 py-2 mb-2 border-b border-[#4F4557] flex items-center justify-between">
              <span className="text-[11px] font-mono uppercase tracking-widest text-[#F4EEE0]/60">
                Clinical Desk
              </span>
              <span className="text-[11px] font-mono text-emerald-300">@{currentUser.username}</span>
            </div>

            <nav className="space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeDoctorTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleSelectTab(item.id)}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-medium transition-all ${
                      isActive
                        ? 'bg-[#4F4557] text-white shadow-xs font-semibold border border-[#6D5D6E]/40'
                        : 'text-[#F4EEE0]/80 hover:bg-[#4F4557]/50 hover:text-white'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <Icon className="w-4 h-4 opacity-80" />
                      <span>{item.label}</span>
                    </div>
                    {item.badge !== undefined && item.badge > 0 && (
                      <span className="px-1.5 py-0.5 text-[10px] font-mono font-bold bg-amber-500 text-stone-900 rounded-full">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            {selectedPatientUsername && (
              <div className="mt-4 pt-3 border-t border-[#4F4557] px-2">
                <div className="p-2.5 rounded-lg bg-[#4F4557]/40 border border-[#6D5D6E]/30 text-[11px] text-[#F4EEE0]/80">
                  <div className="font-semibold text-white">Active Patient</div>
                  <div className="font-mono text-emerald-300 mt-0.5">@{selectedPatientUsername}</div>
                </div>
              </div>
            )}
          </div>
        </aside>

        {/* Main Workspace */}
        <main className="flex-1 min-w-0">
          <div className="bg-[#F4EEE0]/40 rounded-2xl border border-[#6D5D6E]/25 p-4 sm:p-6 min-h-[600px]">
            {activeDoctorTab === 'notifications' && <DoctorNotifications />}
            {activeDoctorTab === 'bookings' && <DoctorBookingsSchedule />}
            {activeDoctorTab === 'appointments_patients' && <DoctorAppointmentsPatients />}
            {activeDoctorTab === 'patient_record' && <DoctorPatientRecord />}
            {activeDoctorTab === 'create_rx' && <DoctorCreatePrescription />}
            {activeDoctorTab === 'audit_security' && <AuditSecurityView />}
          </div>
        </main>
      </div>
    </div>
  );
};
