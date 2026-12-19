import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { User, Phone, Mail, MapPin, Edit3, Save, X, HeartPulse } from 'lucide-react';

export const PatientDetails: React.FC = () => {
  const { currentUser, updateCurrentUserProfile } = useApp();
  const [isEditing, setIsEditing] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    dob: '',
    gender: '',
    bloodGroup: '',
    city: '',
    address: '',
    emergencyContactName: '',
    emergencyContactPhone: '',
    allergiesText: '',
  });

  useEffect(() => {
    if (currentUser) {
      setFormData({
        name: currentUser.name || '',
        email: currentUser.email || '',
        phone: currentUser.phone || '',
        dob: currentUser.dob || '',
        gender: currentUser.gender || '',
        bloodGroup: currentUser.bloodGroup || '',
        city: currentUser.city || '',
        address: currentUser.address || '',
        emergencyContactName: currentUser.emergencyContactName || '',
        emergencyContactPhone: currentUser.emergencyContactPhone || '',
        allergiesText: (currentUser.allergies || []).join(', '),
      });
    }
  }, [currentUser]);

  if (!currentUser) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const allergies = formData.allergiesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    updateCurrentUserProfile({
      name: formData.name.trim(),
      email: formData.email.trim(),
      phone: formData.phone.trim(),
      dob: formData.dob.trim(),
      gender: formData.gender.trim(),
      bloodGroup: formData.bloodGroup.trim(),
      city: formData.city.trim(),
      address: formData.address.trim(),
      emergencyContactName: formData.emergencyContactName.trim(),
      emergencyContactPhone: formData.emergencyContactPhone.trim(),
      allergies,
    });
    setIsEditing(false);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#6D5D6E]/30 pb-4">
        <div>
          <h2 className="text-xl font-bold text-[#393646]">Patient Profile & Demographics</h2>
          <p className="text-xs text-[#6D5D6E] mt-1">
            Manage your personal contact information, blood group, allergies, and emergency contacts.
          </p>
        </div>

        {!isEditing ? (
          <button
            onClick={() => setIsEditing(true)}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[#4F4557] hover:bg-[#393646] text-[#F4EEE0] transition-colors self-start"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>Edit Profile</span>
          </button>
        ) : (
          <div className="flex items-center gap-2 self-start">
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="flex items-center gap-1 px-3 py-2 text-xs font-medium rounded-lg border border-[#6D5D6E]/40 text-[#6D5D6E] hover:bg-[#6D5D6E]/10"
            >
              <X className="w-3.5 h-3.5" />
              <span>Cancel</span>
            </button>
            <button
              onClick={handleSave}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[#393646] hover:bg-[#4F4557] text-[#F4EEE0] transition-colors"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save Changes</span>
            </button>
          </div>
        )}
      </div>

      {/* Patient Identity Banner */}
      <div className="bg-[#393646] text-[#F4EEE0] rounded-xl p-6 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-[#4F4557] border-2 border-[#6D5D6E] flex items-center justify-center text-2xl font-bold text-white shadow-inner">
            {currentUser.name.charAt(0).toUpperCase()}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h3 className="text-xl font-bold text-white">{currentUser.name}</h3>
              <span className="px-2 py-0.5 rounded bg-[#4F4557] font-mono text-[11px] text-[#F4EEE0]/90">
                @{currentUser.username}
              </span>
            </div>
            <p className="text-xs text-[#F4EEE0]/70 font-mono mt-1">
              {currentUser.dob || 'DOB not set'} · {currentUser.gender || 'Gender not set'} · Blood Group:{' '}
              <strong className="text-white">{currentUser.bloodGroup || 'Not set'}</strong>
            </p>
          </div>
        </div>
      </div>

      {/* Two Column Details */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-[#6D5D6E]/25 p-5 shadow-xs space-y-4">
          <div className="flex items-center gap-2 border-b border-[#6D5D6E]/15 pb-3">
            <User className="w-4 h-4 text-[#4F4557]" />
            <h4 className="font-bold text-sm text-[#393646]">Personal & Contact Information</h4>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <label className="block text-[#6D5D6E] font-medium mb-1">Full Name</label>
              {isEditing ? (
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-[#6D5D6E]/30 bg-[#F4EEE0]/30"
                />
              ) : (
                <div className="font-semibold text-[#393646]">{currentUser.name}</div>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-[#6D5D6E] font-medium mb-1">DOB</label>
                {isEditing ? (
                  <input
                    type="text"
                    placeholder="e.g., 14 Mar 1998"
                    value={formData.dob}
                    onChange={(e) => setFormData({ ...formData, dob: e.target.value })}
                    className="w-full px-2.5 py-2 rounded-lg border border-[#6D5D6E]/30 bg-[#F4EEE0]/30"
                  />
                ) : (
                  <div className="text-[#393646]">{currentUser.dob || 'Not provided'}</div>
                )}
              </div>
              <div>
                <label className="block text-[#6D5D6E] font-medium mb-1">Gender</label>
                {isEditing ? (
                  <input
                    type="text"
                    placeholder="e.g., Female"
                    value={formData.gender}
                    onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                    className="w-full px-2.5 py-2 rounded-lg border border-[#6D5D6E]/30 bg-[#F4EEE0]/30"
                  />
                ) : (
                  <div className="text-[#393646]">{currentUser.gender || 'Not provided'}</div>
                )}
              </div>
              <div>
                <label className="block text-[#6D5D6E] font-medium mb-1">Blood Group</label>
                {isEditing ? (
                  <input
                    type="text"
                    placeholder="e.g., O+"
                    value={formData.bloodGroup}
                    onChange={(e) => setFormData({ ...formData, bloodGroup: e.target.value })}
                    className="w-full px-2.5 py-2 rounded-lg border border-[#6D5D6E]/30 bg-[#F4EEE0]/30"
                  />
                ) : (
                  <div className="font-mono font-semibold text-[#393646]">
                    {currentUser.bloodGroup || 'Not provided'}
                  </div>
                )}
              </div>
            </div>

            <div>
              <label className="block text-[#6D5D6E] font-medium mb-1">Phone Number</label>
              {isEditing ? (
                <input
                  type="text"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-[#6D5D6E]/30 bg-[#F4EEE0]/30"
                />
              ) : (
                <div className="font-mono text-[#393646] flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-[#6D5D6E]" />
                  <span>{currentUser.phone || 'Not provided'}</span>
                </div>
              )}
            </div>

            <div>
              <label className="block text-[#6D5D6E] font-medium mb-1">Email Address</label>
              {isEditing ? (
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-[#6D5D6E]/30 bg-[#F4EEE0]/30"
                />
              ) : (
                <div className="text-[#393646] flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-[#6D5D6E]" />
                  <span>{currentUser.email || 'Not provided'}</span>
                </div>
              )}
            </div>

            <div>
              <label className="block text-[#6D5D6E] font-medium mb-1">City & Address</label>
              {isEditing ? (
                <div className="space-y-2">
                  <input
                    type="text"
                    placeholder="City"
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-[#6D5D6E]/30 bg-[#F4EEE0]/30"
                  />
                  <input
                    type="text"
                    placeholder="Residential address"
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-[#6D5D6E]/30 bg-[#F4EEE0]/30"
                  />
                </div>
              ) : (
                <div className="text-[#393646] flex items-start gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#6D5D6E] shrink-0 mt-0.5" />
                  <span>
                    {currentUser.address || currentUser.city
                      ? [currentUser.address, currentUser.city].filter(Boolean).join(', ')
                      : 'Not provided'}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-[#6D5D6E]/25 p-5 shadow-xs space-y-4">
          <div className="flex items-center gap-2 border-b border-[#6D5D6E]/15 pb-3">
            <HeartPulse className="w-4 h-4 text-[#4F4557]" />
            <h4 className="font-bold text-sm text-[#393646]">Emergency Contact & Allergies</h4>
          </div>

          <div className="space-y-3 text-xs">
            <div className="bg-[#F4EEE0]/40 p-3.5 rounded-xl border border-[#6D5D6E]/15 space-y-2.5">
              <div>
                <label className="block text-[#6D5D6E] font-medium mb-1">Emergency Contact Name</label>
                {isEditing ? (
                  <input
                    type="text"
                    value={formData.emergencyContactName}
                    onChange={(e) => setFormData({ ...formData, emergencyContactName: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-[#6D5D6E]/30 bg-white"
                  />
                ) : (
                  <div className="font-semibold text-[#393646]">
                    {currentUser.emergencyContactName || 'Not provided'}
                  </div>
                )}
              </div>
              <div>
                <label className="block text-[#6D5D6E] font-medium mb-1">Emergency Contact Phone</label>
                {isEditing ? (
                  <input
                    type="text"
                    value={formData.emergencyContactPhone}
                    onChange={(e) => setFormData({ ...formData, emergencyContactPhone: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-[#6D5D6E]/30 bg-white"
                  />
                ) : (
                  <div className="font-mono text-[#393646]">
                    {currentUser.emergencyContactPhone || 'Not provided'}
                  </div>
                )}
              </div>
            </div>

            <div>
              <label className="block text-[#6D5D6E] font-medium mb-1">Known Allergies (comma-separated)</label>
              {isEditing ? (
                <input
                  type="text"
                  placeholder="e.g., Penicillin, Sulfa drugs"
                  value={formData.allergiesText}
                  onChange={(e) => setFormData({ ...formData, allergiesText: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-[#6D5D6E]/30 bg-[#F4EEE0]/30"
                />
              ) : currentUser.allergies && currentUser.allergies.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {currentUser.allergies.map((allergy, idx) => (
                    <span
                      key={idx}
                      className="px-2.5 py-1 rounded bg-rose-50 text-rose-800 border border-rose-200 text-[11px] font-medium"
                    >
                      {allergy}
                    </span>
                  ))}
                </div>
              ) : (
                <div className="text-[#6D5D6E]">None recorded</div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
