/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { LoginView } from './components/auth/LoginView';
import { PatientPortal } from './components/patient/PatientPortal';
import { DoctorPortal } from './components/doctor/DoctorPortal';
import { LaboratoryPortal } from './components/lab/LaboratoryPortal';
import { Header } from './components/common/Header';
import { ToastContainer } from './components/common/ToastContainer';

const MainAppContent: React.FC = () => {
  const { currentUser } = useApp();

  return (
    <div className="min-h-screen flex flex-col bg-[#F4EEE0] text-[#393646] font-sans">
      <ToastContainer />

      {!currentUser ? (
        <LoginView />
      ) : (
        <>
          <Header />

          <div className="flex-1">
            {currentUser.role === 'patient' && <PatientPortal />}
            {currentUser.role === 'doctor' && <DoctorPortal />}
            {currentUser.role === 'laboratory' && <LaboratoryPortal />}
          </div>

          <footer className="bg-[#393646] text-[#F4EEE0]/70 border-t border-[#4F4557] py-3 px-4 text-center text-[11px] leading-relaxed select-none">
            <div className="max-w-5xl mx-auto">
              INTELLIMED — Secure Digital Healthcare Ecosystem · Role-Based Clinical Records &amp; Diagnostic Workflow
            </div>
          </footer>
        </>
      )}
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <MainAppContent />
    </AppProvider>
  );
}
