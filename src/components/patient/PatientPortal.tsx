import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { PatientNotifications } from './PatientNotifications';
import { PatientDetails } from './PatientDetails';
import { PatientDocuments } from './PatientDocuments';
import { DocumentUploadScanner } from './DocumentUploadScanner';
import { PatientHealthSummary } from './PatientHealthSummary';
import { PatientCurrentPrescription } from './PatientCurrentPrescription';
import { PatientPrescriptionHistory } from './PatientPrescriptionHistory';
import { PatientAppointments } from './PatientAppointments';
import { PatientLabSchedule } from './PatientLabSchedule';
import { AuditSecurityView } from '../common/AuditSecurityView';
import {
  Bell,
  User,
  FileText,
  UploadCloud,
  Activity,
  Pill,
  History,
  ShieldCheck,
  Calendar,
  FlaskConical,
  Menu,
  X,
} from 'lucide-react';

export const PatientPortal: React.FC = () => {
  const { currentUser, activePatientTab, setActivePatientTab, notifications } = useApp();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  if (!currentUser) return null;

  const unreadNotifs = notifications.filter(
    (n) =>
      n.role === 'patient' &&
      n.recipientUsername.toLowerCase() === currentUser.username.toLowerCase() &&
      !n.read
  ).length;

  const navItems = [
    { id: 'notifications', label: 'Notifications', icon: Bell, badge: unreadNotifs },
    { id: 'upload_doc', label: 'Upload Rx / Report', icon: UploadCloud },
    { id: 'appointments', label: 'Book Appointment', icon: Calendar },
    { id: 'lab_schedule', label: 'Lab Test Schedule', icon: FlaskConical },
    { id: 'documents', label: 'Documents & Reports', icon: FileText },
    { id: 'health_summary', label: 'Health Summary', icon: Activity },
    { id: 'current_rx', label: 'Current Prescription', icon: Pill },
    { id: 'rx_history', label: 'Prescription History', icon: History },
    { id: 'details', label: 'My Details', icon: User },
    { id: 'audit_security', label: 'Activity & Audit Log', icon: ShieldCheck },
  ];

  const handleSelectTab = (id: string) => {
    setActivePatientTab(id);
    setMobileNavOpen(false);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 lg:px-6 py-6">
      <div className="flex flex-col lg:flex-row gap-6">
        {/* Mobile Nav Toggle */}
        <div className="lg:hidden flex items-center justify-between bg-[#393646] text-[#F4EEE0] p-3.5 rounded-xl border border-[#4F4557]">
          <div className="flex items-center gap-2 font-semibold text-sm">
            <User className="w-4 h-4 text-amber-400" />
            <span>Patient Portal · {navItems.find((i) => i.id === activePatientTab)?.label}</span>
          </div>
          <button
            onClick={() => setMobileNavOpen(!mobileNavOpen)}
            className="p-1.5 rounded-lg bg-[#4F4557] text-[#F4EEE0]"
          >
            {mobileNavOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>

        {/* Left Sidebar */}
        <aside
          className={`${
            mobileNavOpen ? 'block' : 'hidden'
          } lg:block w-full lg:w-64 shrink-0 space-y-2`}
        >
          <div className="bg-[#393646] rounded-xl p-3 border border-[#4F4557] shadow-sm">
            <div className="px-3 py-2 mb-2 border-b border-[#4F4557] flex items-center justify-between">
              <span className="text-[11px] font-mono uppercase tracking-widest text-[#F4EEE0]/60">
                Patient Services
              </span>
              <span className="text-[11px] font-mono text-amber-300">@{currentUser.username}</span>
            </div>

            <nav className="space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activePatientTab === item.id;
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
          </div>
        </aside>

        {/* Main Workspace */}
        <main className="flex-1 min-w-0">
          <div className="bg-[#F4EEE0]/40 rounded-2xl border border-[#6D5D6E]/25 p-4 sm:p-6 min-h-[600px]">
            {activePatientTab === 'notifications' && <PatientNotifications />}
            {activePatientTab === 'upload_doc' && <DocumentUploadScanner />}
            {activePatientTab === 'appointments' && <PatientAppointments />}
            {activePatientTab === 'lab_schedule' && <PatientLabSchedule />}
            {activePatientTab === 'documents' && <PatientDocuments />}
            {activePatientTab === 'health_summary' && <PatientHealthSummary />}
            {activePatientTab === 'current_rx' && <PatientCurrentPrescription />}
            {activePatientTab === 'rx_history' && <PatientPrescriptionHistory />}
            {activePatientTab === 'details' && <PatientDetails />}
            {activePatientTab === 'audit_security' && <AuditSecurityView />}
          </div>
        </main>
      </div>
    </div>
  );
};
