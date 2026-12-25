/**
 * Shared Profile & Store Settings Section
 *
 * Lets signed-in users update their name, avatar, phone, and address, and lets
 * Store Managers update their store name, description, and banner image.
 */

import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Image as ImageIcon,
  Loader2,
  RotateCcw,
  Trash2,
  Upload,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { useToast } from '../../context/ToastContext.tsx';
import { readAndResizeImageFile } from '../../lib/imageUpload.ts';

const COVER_PRESETS = [
  {
    label: 'Morning Harvest',
    url: '/src/assets/images/hero_fresh_harvest_1797496521078.jpg',
  },
  {
    label: 'Dairy & Bakery',
    url: '/src/assets/images/hero_dairy_bakery_1797496520812.jpg',
  },
  {
    label: 'Pantry Express',
    url: '/src/assets/images/hero_pantry_express_1797496520263.jpg',
  },
];

function isPresetCover(url: string): boolean {
  return COVER_PRESETS.some((preset) => preset.url === url);
}

function getVisibleLinkValue(url: string, treatPresetAsHidden = false): string {
  if (!url) return '';
  if (url.startsWith('data:')) return '';
  if (treatPresetAsHidden && isPresetCover(url)) return '';
  return url;
}

export function ProfileSection() {
  const { user, updateProfile } = useAuth();
  const { showToast } = useToast();

  const modalAvatarFileRef = useRef<HTMLInputElement>(null);
  const modalCoverFileRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState(user?.name || '');
  const [photoUrl, setPhotoUrl] = useState(user?.photoUrl || '');
  const [coverPhotoUrl, setCoverPhotoUrl] = useState(
    user?.coverPhotoUrl || COVER_PRESETS[0].url
  );
  const [phone, setPhone] = useState(user?.phone || '');
  const [address, setAddress] = useState(user?.address || '');

  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [avatarError, setAvatarError] = useState(false);
  const [coverError, setCoverError] = useState(false);

  const [avatarModalOpen, setAvatarModalOpen] = useState(false);
  const [coverModalOpen, setCoverModalOpen] = useState(false);
  const [draftAvatar, setDraftAvatar] = useState('');
  const [draftCover, setDraftCover] = useState('');
  const [draftAvatarError, setDraftAvatarError] = useState(false);
  const [draftCoverError, setDraftCoverError] = useState(false);

  useEffect(() => {
    setAvatarError(false);
  }, [photoUrl]);

  useEffect(() => {
    if (!user) return;
    setName(user.name || '');
    setPhotoUrl(user.photoUrl || '');
    setCoverPhotoUrl(user.coverPhotoUrl || COVER_PRESETS[0].url);
    setPhone(user.phone || '');
    setAddress(user.address || '');
  }, [user?._id]);

  useEffect(() => {
    setCoverError(false);
  }, [coverPhotoUrl]);

  useEffect(() => {
    setDraftAvatarError(false);
  }, [draftAvatar]);

  useEffect(() => {
    setDraftCoverError(false);
  }, [draftCover]);

  if (!user) return null;

  const savedCover = user.coverPhotoUrl || COVER_PRESETS[0].url;
  const activeCover = coverPhotoUrl || COVER_PRESETS[0].url;

  const isDirty =
    name.trim() !== (user.name || '').trim() ||
    photoUrl.trim() !== (user.photoUrl || '').trim() ||
    coverPhotoUrl.trim() !== savedCover.trim() ||
    phone.trim() !== (user.phone || '').trim() ||
    address.trim() !== (user.address || '').trim();

  const initials = (name || user.name || 'GB')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');

  const handleAvatarFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      setUploadingAvatar(true);
      const dataUrl = await readAndResizeImageFile(file, 480, 480, 0.86);
      setDraftAvatar(dataUrl);
      showToast('Profile photo ready — preview updated.', 'success');
    } catch (err) {
      showToast((err as Error).message || 'Could not process image.', 'error');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleCoverFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      setUploadingCover(true);
      const dataUrl = await readAndResizeImageFile(file, 1440, 640, 0.84);
      setDraftCover(dataUrl);
      showToast('Cover photo ready — preview updated.', 'success');
    } catch (err) {
      showToast((err as Error).message || 'Could not process image.', 'error');
    } finally {
      setUploadingCover(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      const updated = await updateProfile({
        name: name.trim(),
        photoUrl: photoUrl.trim(),
        coverPhotoUrl: coverPhotoUrl.trim(),
        phone: phone.trim(),
        address: address.trim(),
      });
      setName(updated.name || '');
      setPhotoUrl(updated.photoUrl || '');
      setCoverPhotoUrl(updated.coverPhotoUrl || COVER_PRESETS[0].url);
      setPhone(updated.phone || '');
      setAddress(updated.address || '');
      showToast('Profile information updated.', 'success');
    } catch (err) {
      showToast((err as Error).message || 'Failed to update profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    setName(user.name || '');
    setPhotoUrl(user.photoUrl || '');
    setCoverPhotoUrl(savedCover);
    setPhone(user.phone || '');
    setAddress(user.address || '');
  };

  const handleSaveAvatarModal = async () => {
    try {
      setSaving(true);
      const nextAvatar = draftAvatar.trim();
      await updateProfile({
        name: user.name,
        photoUrl: nextAvatar,
        coverPhotoUrl: user.coverPhotoUrl || COVER_PRESETS[0].url,
        phone: user.phone || '',
        address: user.address || '',
      });
      setPhotoUrl(nextAvatar);
      setAvatarModalOpen(false);
      showToast(nextAvatar ? 'Profile photo updated.' : 'Profile photo removed.', 'success');
    } catch (err) {
      showToast((err as Error).message || 'Could not update profile photo.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveCoverModal = async () => {
    try {
      setSaving(true);
      const nextCover = draftCover.trim() || COVER_PRESETS[0].url;
      await updateProfile({
        name: user.name,
        photoUrl: user.photoUrl || '',
        coverPhotoUrl: nextCover,
        phone: user.phone || '',
        address: user.address || '',
      });
      setCoverPhotoUrl(nextCover);
      setCoverModalOpen(false);
      showToast('Cover photo updated.', 'success');
    } catch (err) {
      showToast((err as Error).message || 'Could not update cover photo.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const openAvatarModal = () => {
    setDraftAvatar(photoUrl);
    setAvatarModalOpen(true);
  };

  const openCoverModal = () => {
    setDraftCover(coverPhotoUrl);
    setCoverModalOpen(true);
  };

  return (
    <div className="rounded-2xl border border-zinc-200/90 bg-white overflow-hidden shadow-sm max-w-4xl">
      {/* Cover Photo Banner — Edit control appears cleanly on hover/focus */}
      <div className="group relative h-44 sm:h-56 w-full bg-gradient-to-br from-[#16422F] via-[#1C513A] to-[#0E2B1E] overflow-hidden">
        {activeCover && !coverError ? (
          <img
            src={activeCover}
            alt="Profile cover"
            referrerPolicy="no-referrer"
            onError={() => setCoverError(true)}
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.02]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-emerald-100/80 text-xs font-medium">
            {coverError ? 'Preview unavailable for this cover link' : 'Cover photo'}
          </div>
        )}

        {/* Subtle resting scrim + hover dim */}
        <div
          className="absolute inset-0 bg-gradient-to-t from-zinc-950/55 via-zinc-950/10 to-transparent transition-opacity duration-200 pointer-events-none"
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 bg-zinc-950/20 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none"
          aria-hidden="true"
        />

        {/* Hover-revealed Cover Edit Button */}
        <button
          type="button"
          onClick={openCoverModal}
          className="absolute bottom-3.5 right-3.5 sm:bottom-4 sm:right-4 inline-flex items-center gap-2 rounded-xl bg-white/95 hover:bg-white text-zinc-900 px-3.5 py-2 text-xs font-semibold shadow-lg backdrop-blur-sm opacity-0 translate-y-1 pointer-events-none group-hover:opacity-100 group-hover:translate-y-0 group-hover:pointer-events-auto focus-visible:opacity-100 focus-visible:translate-y-0 focus-visible:pointer-events-auto transition-all duration-200 cursor-pointer"
        >
          <Camera className="h-3.5 w-3.5 text-emerald-900" aria-hidden="true" />
          <span>Change Cover Photo</span>
        </button>
      </div>

      {/* Overlapping Profile Avatar (hover-revealed edit overlay) & Identity */}
      <div className="px-5 sm:px-7 pb-6 border-b border-zinc-100">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 relative z-10">
          <div className="flex flex-col sm:flex-row sm:items-end gap-4 min-w-0">
            <button
              type="button"
              onClick={openAvatarModal}
              aria-label="Change profile photo"
              className="group relative -mt-12 sm:-mt-14 h-24 w-24 sm:h-28 sm:w-28 rounded-2xl border-4 border-white bg-emerald-900 shadow-lg overflow-hidden shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800"
            >
              {photoUrl && !avatarError ? (
                <img
                  src={photoUrl}
                  alt={name || user.name}
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarError(true)}
                  className="h-full w-full object-cover bg-white transition-transform duration-300 group-hover:scale-105"
                />
              ) : (
                <span className="flex h-full w-full items-center justify-center bg-gradient-to-br from-emerald-800 to-emerald-950 text-white">
                  {initials ? (
                    <span className="font-display text-2xl sm:text-3xl font-semibold tracking-tight">
                      {initials}
                    </span>
                  ) : (
                    <User className="h-9 w-9" aria-hidden="true" />
                  )}
                </span>
              )}

              {/* Hover-revealed Edit Overlay */}
              <span className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-zinc-950/60 text-white opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-200">
                <Camera className="h-5 w-5" aria-hidden="true" />
                <span className="text-[11px] font-semibold tracking-wide">Edit Photo</span>
              </span>
            </button>

            <div className="min-w-0 sm:pt-3 sm:pb-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-2xl font-semibold text-zinc-900 truncate">
                  {name || user.name}
                </h2>
                <span className="inline-flex items-center rounded-md bg-emerald-50 border border-emerald-200/80 px-2 py-0.5 text-[11px] font-semibold text-emerald-900 capitalize">
                  {user.role}
                </span>
              </div>
              <p className="text-sm text-zinc-500 mt-0.5 break-all">
                {user.email}
                {user.storeName ? ` · ${user.storeName}` : ''}
              </p>
            </div>
          </div>

          {isDirty && (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 bg-amber-50 border border-amber-200/80 rounded-lg px-2.5 py-1 self-start sm:self-end shrink-0">
              Unsaved changes
            </span>
          )}
        </div>
      </div>

      {/* Main Profile Form */}
      <form onSubmit={handleSubmit} className="divide-y divide-zinc-100">
        {/* Personal Information Section */}
        <section className="p-5 sm:p-7 space-y-4">
          <div>
            <h3 className="text-sm font-semibold text-zinc-900">Personal Information</h3>
            <p className="text-xs text-zinc-500 mt-0.5">
              Used for order updates and faster doorstep delivery checkout.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="prof-name" className="block text-xs font-medium text-zinc-700 mb-1.5">
                Full Name
              </label>
              <input
                id="prof-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-900 focus:outline-none focus:border-emerald-800 focus:ring-2 focus:ring-emerald-800/10"
              />
            </div>
            <div>
              <label htmlFor="prof-phone" className="block text-xs font-medium text-zinc-700 mb-1.5">
                Contact Number
              </label>
              <input
                id="prof-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+1 (555) 000-0000"
                className="w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-emerald-800 focus:ring-2 focus:ring-emerald-800/10"
              />
            </div>
          </div>

          <div>
            <label htmlFor="prof-address" className="block text-xs font-medium text-zinc-700 mb-1.5">
              Default Delivery Address
            </label>
            <textarea
              id="prof-address"
              rows={2}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Street address, apartment, neighborhood"
              className="w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-emerald-800 focus:ring-2 focus:ring-emerald-800/10 resize-y"
            />
          </div>
        </section>

        {/* Footer Action Bar */}
        <div className="px-5 sm:px-7 py-4 bg-[#FAF9F6]/90 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs text-zinc-500">
            {isDirty
              ? 'You have unsaved profile changes ready to save.'
              : 'Your profile information is up to date.'}
          </p>
          <div className="flex items-center gap-2.5">
            {isDirty && (
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-zinc-300 bg-white text-xs font-semibold text-zinc-700 hover:bg-zinc-50 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reset</span>
              </button>
            )}
            <button
              type="submit"
              disabled={saving || uploadingAvatar || uploadingCover}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-900 text-white text-xs font-semibold hover:bg-emerald-800 disabled:opacity-60 shadow-sm cursor-pointer"
            >
              {saving ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Check className="h-3.5 w-3.5" />
              )}
              <span>Save Profile Changes</span>
            </button>
          </div>
        </div>
      </form>

      {/* Profile Photo Picker Modal */}
      {avatarModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Update profile photo"
          onClick={() => setAvatarModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 backdrop-blur-sm px-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-6 space-y-5 shadow-2xl"
          >
            <input
              ref={modalAvatarFileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              onChange={(e) => void handleAvatarFile(e)}
              className="sr-only"
              aria-label="Upload new profile photo"
            />

            <button
              type="button"
              onClick={() => setAvatarModalOpen(false)}
              aria-label="Close profile photo picker"
              className="absolute top-3.5 right-3.5 h-8 w-8 rounded-lg inline-flex items-center justify-center text-zinc-500 hover:bg-zinc-100 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-2 pr-8">
              <Camera className="h-4 w-4 text-emerald-900" aria-hidden="true" />
              <h3 className="text-base font-semibold text-zinc-900">Change Profile Photo</h3>
            </div>

            <div className="flex flex-col items-center gap-3 rounded-xl border border-zinc-100 bg-[#FAF9F6] p-5">
              <div className="h-24 w-24 rounded-2xl border-4 border-white bg-emerald-900 shadow-md overflow-hidden flex items-center justify-center">
                {draftAvatar && !draftAvatarError ? (
                  <img
                    src={draftAvatar}
                    alt="Draft profile preview"
                    referrerPolicy="no-referrer"
                    onError={() => setDraftAvatarError(true)}
                    className="h-full w-full object-cover bg-white"
                  />
                ) : (
                  <span className="font-display text-2xl font-semibold text-white">
                    {initials || <User className="h-8 w-8" />}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={uploadingAvatar}
                  onClick={() => modalAvatarFileRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-900 hover:bg-emerald-800 text-white px-3.5 py-2 text-xs font-semibold cursor-pointer disabled:opacity-60"
                >
                  {uploadingAvatar ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Upload className="h-3.5 w-3.5" />
                  )}
                  <span>Upload from Device</span>
                </button>
                {draftAvatar && (
                  <button
                    type="button"
                    onClick={() => setDraftAvatar('')}
                    className="inline-flex items-center gap-1 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs font-semibold text-zinc-700 hover:text-red-600 hover:border-red-200 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Remove</span>
                  </button>
                )}
              </div>
            </div>

            <div>
              <label
                htmlFor="modal-avatar-url"
                className="block text-xs font-medium text-zinc-700 mb-1.5"
              >
                Or paste an image link
              </label>
              <input
                id="modal-avatar-url"
                type="text"
                value={getVisibleLinkValue(draftAvatar)}
                onChange={(e) => setDraftAvatar(e.target.value)}
                placeholder="https://example.com/my-photo.jpg"
                className="w-full rounded-xl border border-zinc-300 px-3.5 py-2.5 text-sm focus:outline-none focus:border-emerald-800"
              />
              {draftAvatarError && draftAvatar && (
                <p className="mt-1 text-[11px] text-red-600">
                  Could not load preview from this link.
                </p>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setAvatarModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-zinc-300 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving || uploadingAvatar}
                onClick={() => void handleSaveAvatarModal()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-900 text-white text-xs font-semibold hover:bg-emerald-800 disabled:opacity-60 cursor-pointer"
              >
                {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>Save Photo</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cover Photo Picker Modal */}
      {coverModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Update profile cover photo"
          onClick={() => setCoverModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 backdrop-blur-sm px-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-lg rounded-2xl border border-zinc-200 bg-white p-6 space-y-5 shadow-2xl"
          >
            <input
              ref={modalCoverFileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              onChange={(e) => void handleCoverFile(e)}
              className="sr-only"
              aria-label="Upload new cover photo"
            />

            <button
              type="button"
              onClick={() => setCoverModalOpen(false)}
              aria-label="Close cover photo picker"
              className="absolute top-3.5 right-3.5 h-8 w-8 rounded-lg inline-flex items-center justify-center text-zinc-500 hover:bg-zinc-100 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-2 pr-8">
              <ImageIcon className="h-4 w-4 text-emerald-900" aria-hidden="true" />
              <h3 className="text-base font-semibold text-zinc-900">Change Cover Photo</h3>
            </div>

            {/* Live Draft Cover Preview */}
            <div className="relative h-32 w-full rounded-xl overflow-hidden border border-zinc-200 bg-emerald-950">
              {draftCover && !draftCoverError ? (
                <img
                  src={draftCover}
                  alt="Draft cover preview"
                  referrerPolicy="no-referrer"
                  onError={() => setDraftCoverError(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-xs text-emerald-100/80">
                  {draftCoverError ? 'Could not load preview from this link' : 'Cover preview'}
                </div>
              )}
              <button
                type="button"
                disabled={uploadingCover}
                onClick={() => modalCoverFileRef.current?.click()}
                className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1.5 rounded-lg bg-white/95 hover:bg-white text-zinc-900 px-3 py-1.5 text-xs font-semibold shadow-md cursor-pointer disabled:opacity-60"
              >
                {uploadingCover ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Upload className="h-3.5 w-3.5 text-emerald-900" />
                )}
                <span>Upload from Device</span>
              </button>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-medium text-zinc-700">Or pick a studio cover</p>
              <div className="grid grid-cols-3 gap-2.5">
                {COVER_PRESETS.map((preset) => (
                  <button
                    key={preset.url}
                    type="button"
                    onClick={() => setDraftCover(preset.url)}
                    className={`group relative rounded-lg overflow-hidden border-2 aspect-[16/10] cursor-pointer transition-all ${
                      draftCover === preset.url
                        ? 'border-emerald-800 ring-2 ring-emerald-200'
                        : 'border-zinc-200 hover:border-zinc-300'
                    }`}
                  >
                    <img
                      src={preset.url}
                      alt={preset.label}
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute inset-x-0 bottom-0 bg-zinc-950/65 text-[10px] font-medium text-white py-0.5 text-center truncate px-1">
                      {preset.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="modal-cover-url"
                className="block text-xs font-medium text-zinc-700 mb-1.5"
              >
                Or paste a custom cover image link
              </label>
              <input
                id="modal-cover-url"
                type="text"
                value={getVisibleLinkValue(draftCover, true)}
                onChange={(e) => setDraftCover(e.target.value)}
                placeholder="https://example.com/my-cover.jpg"
                className="w-full rounded-xl border border-zinc-300 px-3.5 py-2.5 text-sm focus:outline-none focus:border-emerald-800"
              />
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setCoverModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-zinc-300 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving || uploadingCover}
                onClick={() => void handleSaveCoverModal()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-900 text-white text-xs font-semibold hover:bg-emerald-800 disabled:opacity-60 cursor-pointer"
              >
                {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>Save Cover Photo</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
