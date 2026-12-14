import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  Bell,
  Camera,
  Eye,
  EyeOff,
  KeyRound,
  Moon,
  Save,
  Sun,
  Tag,
  Trash2,
  User,
} from 'lucide-react';
import { api, getErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { formatDateShort } from '../components/tasks/TaskConstants';

function resizeImageToDataUrl(file, maxSize = 256) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read selected file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export default function SettingsPage() {
  const { user, updateUserProfile } = useAuth();
  const { theme, setTheme } = useTheme();
  const toast = useToast();
  const { openCategoryModal, categories } = useOutletContext();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [notifyDeadlines, setNotifyDeadlines] = useState(true);
  const [notifyActivity, setNotifyActivity] = useState(true);
  const [notifyDigest, setNotifyDigest] = useState(false);
  const [accountStats, setAccountStats] = useState({ total_tasks: 0, completed_tasks: 0 });
  const [savingProfile, setSavingProfile] = useState(false);

  // Password form
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    if (user) {
      setFullName(user.full_name || '');
      setEmail(user.email || '');
      setRole(user.role || 'Productive Architect');
      setAvatarUrl(user.avatar_url || '');
      setNotifyDeadlines(Boolean(user.notify_deadlines));
      setNotifyActivity(Boolean(user.notify_activity));
      setNotifyDigest(Boolean(user.notify_digest));
    }
  }, [user]);

  useEffect(() => {
    api
      .get('/users/profile')
      .then(({ data }) => {
        if (data.account_stats) setAccountStats(data.account_stats);
      })
      .catch(() => {});
  }, []);

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Please select a valid image file.');
      return;
    }
    try {
      const dataUrl = await resizeImageToDataUrl(file);
      setAvatarUrl(dataUrl);
      toast.info('Avatar ready — click Save Profile to persist.');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleThemeSelect = async (nextTheme) => {
    setTheme(nextTheme);
    try {
      await updateUserProfile({ theme_preference: nextTheme });
      toast.success(`Switched to ${nextTheme} mode.`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await updateUserProfile({
        full_name: fullName.trim(),
        email: email.trim(),
        role: role.trim(),
        avatar_url: avatarUrl || null,
        theme_preference: theme,
        notify_deadlines: notifyDeadlines,
        notify_activity: notifyActivity,
        notify_digest: notifyDigest,
      });
      toast.success('Profile & preferences persisted to database.');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (!currentPassword || newPassword.length < 6) {
      toast.error('Enter your current password and a new password (min 6 chars).');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('New passwords do not match.');
      return;
    }
    setSavingPassword(true);
    try {
      await api.put('/users/change-password', {
        current_password: currentPassword,
        new_password: newPassword,
        confirm_password: confirmPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      toast.success('Password updated successfully.');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSavingPassword(false);
    }
  };

  const initials = (fullName || user?.full_name || 'NB')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="space-y-6">
      <div
        className="flex flex-wrap items-end justify-between gap-4 border-b pb-5"
        style={{ borderColor: 'var(--border-hairline)' }}
      >
        <div>
          <p className="font-mono-tech text-[11px] tracking-[0.22em] uppercase text-[#A78BFA]">
            05 // SYSTEM PREFERENCES
          </p>
          <h1 className="font-display mt-1 text-3xl font-bold tracking-tight sm:text-4xl">
            Profile & Settings
          </h1>
        </div>

        <button
          type="button"
          onClick={openCategoryModal}
          className="inline-flex items-center gap-2 border px-4 py-2.5 text-xs font-semibold transition hover:border-[#C5FF4A]"
          style={{ borderColor: 'var(--border-strong)', backgroundColor: 'var(--bg-secondary)' }}
        >
          <Tag className="h-3.5 w-3.5 text-[#C5FF4A]" />
          Manage Categories ({categories.length})
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Profile & Preferences Column */}
        <form
          onSubmit={handleSaveProfile}
          className="space-y-6 border p-6 lg:col-span-7"
          style={{
            borderColor: 'var(--border-strong)',
            backgroundColor: 'var(--bg-secondary)',
          }}
        >
          <div className="flex items-center gap-2 border-b pb-3" style={{ borderColor: 'var(--border-hairline)' }}>
            <User className="h-4 w-4 text-[#C5FF4A]" />
            <h2 className="font-display text-lg font-bold">Identity & Preferences</h2>
          </div>

          {/* Avatar Upload */}
          <div className="flex flex-wrap items-center gap-5">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt="Profile avatar"
                className="h-20 w-20 border object-cover"
                style={{ borderColor: 'var(--border-strong)' }}
              />
            ) : (
              <div className="font-display flex h-20 w-20 items-center justify-center bg-[#C5FF4A] text-2xl font-bold text-[#101014]">
                {initials}
              </div>
            )}

            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2.5">
                <label className="inline-flex cursor-pointer items-center gap-2 border px-3.5 py-2 text-xs font-semibold transition hover:border-[#C5FF4A]">
                  <Camera className="h-3.5 w-3.5 text-[#C5FF4A]" />
                  Upload Photo
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarUpload}
                    className="hidden"
                  />
                </label>
                {avatarUrl && (
                  <button
                    type="button"
                    onClick={() => setAvatarUrl('')}
                    className="inline-flex items-center gap-1.5 border border-[#FF796C]/45 px-3 py-2 text-xs text-[#FF796C]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove
                  </button>
                )}
              </div>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                PNG or JPG compressed automatically and saved to your user record.
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="settings-name"
                className="font-mono-tech mb-1.5 block text-[11px] uppercase"
                style={{ color: 'var(--text-muted)' }}
              >
                Full Name
              </label>
              <input
                id="settings-name"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full border px-3.5 py-2.5 text-sm outline-none focus:border-[#C5FF4A]"
                style={{ backgroundColor: 'var(--bg-primary)', borderColor: 'var(--border-strong)' }}
              />
            </div>

            <div>
              <label
                htmlFor="settings-role"
                className="font-mono-tech mb-1.5 block text-[11px] uppercase"
                style={{ color: 'var(--text-muted)' }}
              >
                Workspace Role
              </label>
              <input
                id="settings-role"
                type="text"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full border px-3.5 py-2.5 text-sm outline-none focus:border-[#C5FF4A]"
                style={{ backgroundColor: 'var(--bg-primary)', borderColor: 'var(--border-strong)' }}
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="settings-email"
              className="font-mono-tech mb-1.5 block text-[11px] uppercase"
              style={{ color: 'var(--text-muted)' }}
            >
              Email Address
            </label>
            <input
              id="settings-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border px-3.5 py-2.5 text-sm outline-none focus:border-[#C5FF4A]"
              style={{ backgroundColor: 'var(--bg-primary)', borderColor: 'var(--border-strong)' }}
            />
          </div>

          {/* Theme Switcher */}
          <div className="border-t pt-5" style={{ borderColor: 'var(--border-hairline)' }}>
            <span className="font-mono-tech mb-3 block text-[11px] uppercase" style={{ color: 'var(--text-muted)' }}>
              Interface Polarity (Persisted)
            </span>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleThemeSelect('dark')}
                className={`flex items-center justify-center gap-2 border py-3 text-sm font-semibold transition ${
                  theme === 'dark' ? 'border-[#C5FF4A] bg-[#C5FF4A]/12 text-[#C5FF4A]' : ''
                }`}
                style={{ borderColor: theme === 'dark' ? '#C5FF4A' : 'var(--border-strong)' }}
              >
                <Moon className="h-4 w-4" />
                Experimental Dark
              </button>
              <button
                type="button"
                onClick={() => handleThemeSelect('light')}
                className={`flex items-center justify-center gap-2 border py-3 text-sm font-semibold transition ${
                  theme === 'light' ? 'border-[#3B6000] bg-[#C5FF4A]/45 text-[#101014]' : ''
                }`}
                style={{ borderColor: theme === 'light' ? '#3B6000' : 'var(--border-strong)' }}
              >
                <Sun className="h-4 w-4" />
                Editorial Light
              </button>
            </div>
          </div>

          {/* Notification Toggles */}
          <div className="space-y-3 border-t pt-5" style={{ borderColor: 'var(--border-hairline)' }}>
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-[#A78BFA]" />
              <span className="font-mono-tech text-[11px] uppercase" style={{ color: 'var(--text-muted)' }}>
                Notification Telemetry
              </span>
            </div>

            {[
              {
                label: 'Deadline & Overdue Alerts',
                desc: 'Highlight approaching and overdue task deadlines.',
                val: notifyDeadlines,
                set: setNotifyDeadlines,
              },
              {
                label: 'Activity Stream Recording',
                desc: 'Keep detailed activity log notifications active.',
                val: notifyActivity,
                set: setNotifyActivity,
              },
              {
                label: 'Daily Velocity Digest',
                desc: 'Include completion summary highlights in briefing.',
                val: notifyDigest,
                set: setNotifyDigest,
              },
            ].map((item) => (
              <div
                key={item.label}
                className="flex items-center justify-between gap-4 border px-4 py-3"
                style={{ borderColor: 'var(--border-hairline)', backgroundColor: 'var(--bg-primary)' }}
              >
                <div>
                  <p className="text-sm font-medium">{item.label}</p>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    {item.desc}
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={item.val}
                  onClick={() => item.set((v) => !v)}
                  className="relative h-6 w-11 shrink-0 border transition-colors"
                  style={{
                    borderColor: item.val ? '#C5FF4A' : 'var(--border-strong)',
                    backgroundColor: item.val ? 'rgba(197,255,74,0.22)' : 'transparent',
                  }}
                >
                  <motion.span
                    layout
                    transition={{ type: 'spring', stiffness: 450, damping: 28 }}
                    className="block h-4 w-4"
                    style={{
                      marginLeft: item.val ? '22px' : '3px',
                      backgroundColor: item.val ? '#C5FF4A' : 'var(--text-muted)',
                    }}
                  />
                </button>
              </div>
            ))}
          </div>

          <button
            type="submit"
            disabled={savingProfile}
            className="inline-flex items-center gap-2 bg-[#C5FF4A] px-6 py-3 text-sm font-bold text-[#101014] transition hover:brightness-105 disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {savingProfile ? 'Saving...' : 'Save Profile Changes'}
          </button>
        </form>

        {/* Right Column: Security + Account Info */}
        <div className="space-y-6 lg:col-span-5">
          {/* Password Change */}
          <form
            onSubmit={handleChangePassword}
            className="space-y-4 border p-6"
            style={{
              borderColor: 'var(--border-strong)',
              backgroundColor: 'var(--bg-secondary)',
            }}
          >
            <div className="flex items-center justify-between border-b pb-3" style={{ borderColor: 'var(--border-hairline)' }}>
              <div className="flex items-center gap-2">
                <KeyRound className="h-4 w-4 text-[#FF796C]" />
                <h2 className="font-display text-lg font-bold">Security & Password</h2>
              </div>
              <button
                type="button"
                onClick={() => setShowPasswords((v) => !v)}
                className="p-1 opacity-65 hover:opacity-100"
                aria-label={showPasswords ? 'Hide passwords' : 'Show passwords'}
              >
                {showPasswords ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>

            <div>
              <label
                htmlFor="pw-current"
                className="font-mono-tech mb-1.5 block text-[11px] uppercase"
                style={{ color: 'var(--text-muted)' }}
              >
                Current Password
              </label>
              <input
                id="pw-current"
                type={showPasswords ? 'text' : 'password'}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full border px-3.5 py-2.5 text-sm outline-none focus:border-[#C5FF4A]"
                style={{ backgroundColor: 'var(--bg-primary)', borderColor: 'var(--border-strong)' }}
              />
            </div>

            <div>
              <label
                htmlFor="pw-new"
                className="font-mono-tech mb-1.5 block text-[11px] uppercase"
                style={{ color: 'var(--text-muted)' }}
              >
                New Password
              </label>
              <input
                id="pw-new"
                type={showPasswords ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full border px-3.5 py-2.5 text-sm outline-none focus:border-[#C5FF4A]"
                style={{ backgroundColor: 'var(--bg-primary)', borderColor: 'var(--border-strong)' }}
              />
            </div>

            <div>
              <label
                htmlFor="pw-confirm"
                className="font-mono-tech mb-1.5 block text-[11px] uppercase"
                style={{ color: 'var(--text-muted)' }}
              >
                Confirm New Password
              </label>
              <input
                id="pw-confirm"
                type={showPasswords ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full border px-3.5 py-2.5 text-sm outline-none focus:border-[#C5FF4A]"
                style={{ backgroundColor: 'var(--bg-primary)', borderColor: 'var(--border-strong)' }}
              />
            </div>

            <button
              type="submit"
              disabled={savingPassword}
              className="w-full border border-[#FF796C] bg-[#FF796C]/15 py-2.5 text-sm font-semibold text-[#FF796C] transition hover:bg-[#FF796C] hover:text-[#101014] disabled:opacity-50"
            >
              {savingPassword ? 'Updating...' : 'Rotate Password'}
            </button>
          </form>

          {/* Account Telemetry Card */}
          <div
            className="border p-6"
            style={{
              borderColor: 'var(--border-strong)',
              backgroundColor: 'var(--bg-secondary)',
            }}
          >
            <p className="font-mono-tech text-[10px] tracking-[0.2em] uppercase text-[#C5FF4A]">
              ACCOUNT INFORMATION
            </p>
            <h3 className="font-display mt-1 text-lg font-bold">Workspace Metadata</h3>

            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between border-b pb-2" style={{ borderColor: 'var(--border-hairline)' }}>
                <dt style={{ color: 'var(--text-muted)' }}>Account ID</dt>
                <dd className="font-mono-tech font-semibold">NB-{String(user?.id || 0).padStart(4, '0')}</dd>
              </div>
              <div className="flex justify-between border-b pb-2" style={{ borderColor: 'var(--border-hairline)' }}>
                <dt style={{ color: 'var(--text-muted)' }}>Member Since</dt>
                <dd className="font-mono-tech">{formatDateShort(user?.created_at)}</dd>
              </div>
              <div className="flex justify-between border-b pb-2" style={{ borderColor: 'var(--border-hairline)' }}>
                <dt style={{ color: 'var(--text-muted)' }}>Total Directives</dt>
                <dd className="font-mono-tech font-semibold">{accountStats.total_tasks}</dd>
              </div>
              <div className="flex justify-between">
                <dt style={{ color: 'var(--text-muted)' }}>Completed Deliverables</dt>
                <dd className="font-mono-tech font-semibold text-[#C5FF4A]">
                  {accountStats.completed_tasks}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </div>
  );
}
