import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import {
  ShieldCheck,
  User,
  Stethoscope,
  FlaskConical,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  UserPlus,
  LogIn,
} from 'lucide-react';
import { Role } from '../../types';

export const LoginView: React.FC = () => {
  const { loginAccount, registerAccount, accounts } = useApp();
  const [selectedRole, setSelectedRole] = useState<Role>('patient');
  const [authMode, setAuthMode] = useState<'login' | 'register'>(
    accounts.length === 0 ? 'register' : 'login'
  );
  const [error, setError] = useState('');

  // Login fields
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');

  // Registration fields
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');

  // Role-specific registration fields
  const [dob, setDob] = useState('');
  const [gender, setGender] = useState('Female');
  const [bloodGroup, setBloodGroup] = useState('O+');
  const [city, setCity] = useState('');
  const [specialty, setSpecialty] = useState('');
  const [doctorId, setDoctorId] = useState('');
  const [hospital, setHospital] = useState('');
  const [labId, setLabId] = useState('');
  const [location, setLocation] = useState('');

  const handleRoleTabChange = (role: Role) => {
    setSelectedRole(role);
    setError('');
  };

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!identifier.trim() || !password.trim()) {
      setError('Please enter your username/email and password.');
      return;
    }
    const res = loginAccount(selectedRole, identifier, password);
    if (!res.ok && res.error) {
      setError(res.error);
    }
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const res = registerAccount({
      role: selectedRole,
      name,
      username,
      email,
      phone,
      password: regPassword,
      dob: selectedRole === 'patient' ? dob : undefined,
      gender: selectedRole === 'patient' ? gender : undefined,
      bloodGroup: selectedRole === 'patient' ? bloodGroup : undefined,
      city: selectedRole === 'patient' ? city : undefined,
      specialty: selectedRole === 'doctor' ? specialty : undefined,
      doctorId: selectedRole === 'doctor' ? doctorId : undefined,
      hospital: selectedRole === 'doctor' ? hospital : undefined,
      labId: selectedRole === 'laboratory' ? labId : undefined,
      location: selectedRole === 'laboratory' ? location : undefined,
    });
    if (!res.ok && res.error) {
      setError(res.error);
    }
  };

  return (
    <div className="min-h-screen w-full flex flex-col md:flex-row bg-[#F4EEE0] selection:bg-[#4F4557] selection:text-[#F4EEE0]">
      {/* LEFT SIDE: Brand & Ecosystem Architecture (#393646) */}
      <div className="md:w-5/12 lg:w-1/2 bg-[#393646] text-[#F4EEE0] p-8 md:p-12 lg:p-16 flex flex-col justify-between border-b md:border-b-0 md:border-r border-[#4F4557] relative overflow-hidden">
        <div className="absolute inset-0 opacity-5 pointer-events-none bg-[radial-gradient(#F4EEE0_1px,transparent_1px)] [background-size:16px_16px]" />

        <div className="relative z-10 space-y-8">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#4F4557] flex items-center justify-center border border-[#6D5D6E]/50 shadow-md">
              <ShieldCheck className="w-6 h-6 text-[#F4EEE0]" />
            </div>
            <div>
              <h1 className="text-xl md:text-2xl font-bold tracking-tight text-white font-sans">
                INTELLIMED
              </h1>
              <p className="text-[11px] font-mono uppercase tracking-widest text-[#F4EEE0]/70">
                Secure Digital Healthcare Ecosystem
              </p>
            </div>
          </div>

          <div className="space-y-4 pt-4">
            <div className="inline-block font-mono text-xs uppercase tracking-wider px-2.5 py-1 rounded bg-[#4F4557] text-white border border-[#6D5D6E]/40">
              Unified Clinical Gateway
            </div>
            <h2 className="text-2xl lg:text-3xl font-bold text-white tracking-tight leading-snug">
              Connecting patients, physicians, and diagnostic laboratories through a unified clinical record workflow.
            </h2>
            <p className="text-sm text-[#F4EEE0]/80 leading-relaxed max-w-lg">
              Book doctor appointments by username, schedule laboratory diagnostics, scan uploaded prescriptions and lab reports automatically, and preserve original clinical documents.
            </p>
          </div>

          <div className="space-y-3 pt-2">
            <div className="flex items-start gap-3 p-3 rounded-lg bg-[#4F4557]/40 border border-[#6D5D6E]/30">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" />
              <div>
                <h4 className="text-xs font-semibold text-white">Role-Based Access Control (RBAC)</h4>
                <p className="text-[11px] text-[#F4EEE0]/70 mt-0.5">
                  Separate clinical consoles for Patients, Physicians, and Diagnostic Laboratories.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3 rounded-lg bg-[#4F4557]/40 border border-[#6D5D6E]/30">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" />
              <div>
                <h4 className="text-xs font-semibold text-white">Username-Based Coordination</h4>
                <p className="text-[11px] text-[#F4EEE0]/70 mt-0.5">
                  Book consultations and transmit diagnostic test schedules directly using doctor and lab usernames.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3 rounded-lg bg-[#4F4557]/40 border border-[#6D5D6E]/30">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" />
              <div>
                <h4 className="text-xs font-semibold text-white">Automatic Document Scanning & Archival</h4>
                <p className="text-[11px] text-[#F4EEE0]/70 mt-0.5">
                  Upload prescriptions or lab reports to extract structured clinical data while retaining original files.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="relative z-10 pt-8 mt-6 border-t border-[#4F4557]/60">
          <p className="text-xs text-[#F4EEE0]/60 leading-relaxed font-mono">
            INTELLIMED Clinical Workflow Platform • AI-assisted document parsing requires qualified healthcare professional oversight.
          </p>
        </div>
      </div>

      {/* RIGHT SIDE: Authentication & Registration Form (#F4EEE0) */}
      <div className="md:w-7/12 lg:w-1/2 p-8 md:p-12 lg:p-16 flex flex-col justify-center max-w-xl mx-auto w-full">
        <div className="space-y-6">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-2xl font-bold text-[#393646] tracking-tight">
                {authMode === 'login' ? 'Sign In to Portal' : 'Create Clinical Account'}
              </h2>
              <p className="text-xs text-[#6D5D6E] mt-1">
                Select your role and {authMode === 'login' ? 'enter your credentials' : 'register a unique username'}.
              </p>
            </div>
          </div>

          {/* Auth Mode Toggle */}
          <div className="grid grid-cols-2 gap-2 p-1 bg-white/70 rounded-xl border border-[#6D5D6E]/25">
            <button
              type="button"
              onClick={() => {
                setAuthMode('login');
                setError('');
              }}
              className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition-all ${
                authMode === 'login'
                  ? 'bg-[#4F4557] text-[#F4EEE0] shadow-xs'
                  : 'text-[#393646] hover:bg-white'
              }`}
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Sign In</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode('register');
                setError('');
              }}
              className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition-all ${
                authMode === 'register'
                  ? 'bg-[#4F4557] text-[#F4EEE0] shadow-xs'
                  : 'text-[#393646] hover:bg-white'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Create Account</span>
            </button>
          </div>

          {/* Role Selector Tabs */}
          <div className="grid grid-cols-3 gap-2 p-1.5 bg-[#6D5D6E]/15 rounded-xl border border-[#6D5D6E]/20">
            <button
              type="button"
              onClick={() => handleRoleTabChange('patient')}
              className={`flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-lg text-xs font-medium transition-all ${
                selectedRole === 'patient'
                  ? 'bg-[#393646] text-[#F4EEE0] shadow-sm font-semibold'
                  : 'text-[#393646] hover:bg-white/40'
              }`}
            >
              <User className="w-3.5 h-3.5" />
              <span>Patient</span>
            </button>

            <button
              type="button"
              onClick={() => handleRoleTabChange('doctor')}
              className={`flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-lg text-xs font-medium transition-all ${
                selectedRole === 'doctor'
                  ? 'bg-[#393646] text-[#F4EEE0] shadow-sm font-semibold'
                  : 'text-[#393646] hover:bg-white/40'
              }`}
            >
              <Stethoscope className="w-3.5 h-3.5" />
              <span>Doctor</span>
            </button>

            <button
              type="button"
              onClick={() => handleRoleTabChange('laboratory')}
              className={`flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-lg text-xs font-medium transition-all ${
                selectedRole === 'laboratory'
                  ? 'bg-[#393646] text-[#F4EEE0] shadow-sm font-semibold'
                  : 'text-[#393646] hover:bg-white/40'
              }`}
            >
              <FlaskConical className="w-3.5 h-3.5" />
              <span>Laboratory</span>
            </button>
          </div>

          {error && (
            <div className="flex items-center gap-2 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs animate-in fade-in">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          {authMode === 'login' ? (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#393646] mb-1.5">
                  Username or Email
                </label>
                <input
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  className="w-full bg-white border border-[#6D5D6E]/30 rounded-lg px-3.5 py-2.5 text-sm text-[#393646] focus:outline-hidden focus:ring-2 focus:ring-[#4F4557] font-mono"
                  placeholder={`Enter ${selectedRole} username`}
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#393646] mb-1.5">
                  Password
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-white border border-[#6D5D6E]/30 rounded-lg px-3.5 py-2.5 text-sm text-[#393646] focus:outline-hidden focus:ring-2 focus:ring-[#4F4557] font-mono"
                  placeholder="Enter password"
                  required
                />
              </div>

              <button
                type="submit"
                className="w-full mt-2 py-3 px-4 rounded-lg bg-[#4F4557] hover:bg-[#393646] text-[#F4EEE0] text-sm font-semibold flex items-center justify-center gap-2 shadow-md transition-all active:scale-[0.99]"
              >
                <span>Sign In to {selectedRole.toUpperCase()} Console</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegisterSubmit} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#393646] mb-1">
                    {selectedRole === 'laboratory' ? 'Laboratory Name *' : 'Full Name *'}
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={
                      selectedRole === 'doctor'
                        ? 'Dr. Full Name'
                        : selectedRole === 'laboratory'
                        ? 'City Diagnostic Lab'
                        : 'Full Name'
                    }
                    className="w-full bg-white border border-[#6D5D6E]/30 rounded-lg px-3 py-2 text-xs text-[#393646]"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#393646] mb-1">
                    Username * (used for booking/orders)
                  </label>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value.replace(/\s+/g, ''))}
                    placeholder={
                      selectedRole === 'doctor'
                        ? 'e.g. dr_mehta'
                        : selectedRole === 'laboratory'
                        ? 'e.g. metro_lab'
                        : 'e.g. priya_a'
                    }
                    className="w-full bg-white border border-[#6D5D6E]/30 rounded-lg px-3 py-2 text-xs text-[#393646] font-mono"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#393646] mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full bg-white border border-[#6D5D6E]/30 rounded-lg px-3 py-2 text-xs text-[#393646]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#393646] mb-1">
                    Phone
                  </label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 ..."
                    className="w-full bg-white border border-[#6D5D6E]/30 rounded-lg px-3 py-2 text-xs text-[#393646]"
                  />
                </div>

                {selectedRole === 'patient' && (
                  <>
                    <div>
                      <label className="block text-xs font-semibold text-[#393646] mb-1">
                        Date of Birth
                      </label>
                      <input
                        type="date"
                        value={dob}
                        onChange={(e) => setDob(e.target.value)}
                        className="w-full bg-white border border-[#6D5D6E]/30 rounded-lg px-3 py-2 text-xs text-[#393646]"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-xs font-semibold text-[#393646] mb-1">Gender</label>
                        <select
                          value={gender}
                          onChange={(e) => setGender(e.target.value)}
                          className="w-full bg-white border border-[#6D5D6E]/30 rounded-lg px-2 py-2 text-xs text-[#393646]"
                        >
                          <option value="Female">Female</option>
                          <option value="Male">Male</option>
                          <option value="Other">Other</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#393646] mb-1">Blood Group</label>
                        <select
                          value={bloodGroup}
                          onChange={(e) => setBloodGroup(e.target.value)}
                          className="w-full bg-white border border-[#6D5D6E]/30 rounded-lg px-2 py-2 text-xs text-[#393646]"
                        >
                          <option value="O+">O+</option>
                          <option value="O-">O-</option>
                          <option value="A+">A+</option>
                          <option value="A-">A-</option>
                          <option value="B+">B+</option>
                          <option value="B-">B-</option>
                          <option value="AB+">AB+</option>
                          <option value="AB-">AB-</option>
                        </select>
                      </div>
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-[#393646] mb-1">City</label>
                      <input
                        type="text"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="City"
                        className="w-full bg-white border border-[#6D5D6E]/30 rounded-lg px-3 py-2 text-xs text-[#393646]"
                      />
                    </div>
                  </>
                )}

                {selectedRole === 'doctor' && (
                  <>
                    <div>
                      <label className="block text-xs font-semibold text-[#393646] mb-1">Specialty</label>
                      <input
                        type="text"
                        value={specialty}
                        onChange={(e) => setSpecialty(e.target.value)}
                        placeholder="e.g. General Physician"
                        className="w-full bg-white border border-[#6D5D6E]/30 rounded-lg px-3 py-2 text-xs text-[#393646]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#393646] mb-1">Registration ID</label>
                      <input
                        type="text"
                        value={doctorId}
                        onChange={(e) => setDoctorId(e.target.value)}
                        placeholder="Medical Council ID"
                        className="w-full bg-white border border-[#6D5D6E]/30 rounded-lg px-3 py-2 text-xs text-[#393646] font-mono"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-[#393646] mb-1">Clinic / Hospital</label>
                      <input
                        type="text"
                        value={hospital}
                        onChange={(e) => setHospital(e.target.value)}
                        placeholder="Hospital or clinic name"
                        className="w-full bg-white border border-[#6D5D6E]/30 rounded-lg px-3 py-2 text-xs text-[#393646]"
                      />
                    </div>
                  </>
                )}

                {selectedRole === 'laboratory' && (
                  <>
                    <div>
                      <label className="block text-xs font-semibold text-[#393646] mb-1">Lab Registration ID</label>
                      <input
                        type="text"
                        value={labId}
                        onChange={(e) => setLabId(e.target.value)}
                        placeholder="Lab License / ID"
                        className="w-full bg-white border border-[#6D5D6E]/30 rounded-lg px-3 py-2 text-xs text-[#393646] font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#393646] mb-1">Location</label>
                      <input
                        type="text"
                        value={location}
                        onChange={(e) => setLocation(e.target.value)}
                        placeholder="City / Facility Address"
                        className="w-full bg-white border border-[#6D5D6E]/30 rounded-lg px-3 py-2 text-xs text-[#393646]"
                      />
                    </div>
                  </>
                )}

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#393646] mb-1">Password *</label>
                  <input
                    type="password"
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="Create password"
                    className="w-full bg-white border border-[#6D5D6E]/30 rounded-lg px-3 py-2 text-xs text-[#393646] font-mono"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full mt-2 py-3 px-4 rounded-lg bg-[#4F4557] hover:bg-[#393646] text-[#F4EEE0] text-sm font-semibold flex items-center justify-center gap-2 shadow-md transition-all"
              >
                <span>Register & Enter {selectedRole.toUpperCase()} Portal</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
