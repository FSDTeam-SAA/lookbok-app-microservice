"use client";

import { useEffect, useState } from "react";
import { adminApi } from "@/lib/admin-api";
import { MediaUpload } from "@/components/admin/MediaUpload";
import { useToast } from "@/components/admin/AdminProviders";
import { ErrorPanel } from "@/components/admin/ErrorPanel";
import { PasswordInput } from "@/components/admin/PasswordInput";
import { SkeletonBlock } from "@/components/ui/Skeleton";
import { Spinner } from "@/components/ui/Spinner";
import { errorMessage } from "@/lib/api";
import type { Profile } from "@/lib/types";

function ProfileForm({ profile }: { profile: Profile }) {
  const toast = useToast();
  const [name, setName] = useState(profile.name);
  const [bio, setBio] = useState(profile.bio);
  const [avatar, setAvatar] = useState<{ publicId: string } | null | undefined>(undefined);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return setError("Name can't be empty.");
    setSaving(true);
    setError(null);
    try {
      await adminApi.updateProfile({ name: name.trim(), bio: bio.trim(), ...(avatar !== undefined ? { avatar } : {}) });
      setAvatar(undefined);
      toast("Profile saved");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save} className="fade-in adm-panel space-y-5 p-4 sm:p-5" noValidate>
      <h2 className="text-lg font-bold">Profile</h2>
      <MediaUpload
        label="Profile picture"
        purpose="avatar"
        kinds={["image"]}
        shape="square"
        currentUrl={profile.avatarUrl}
        currentKind={profile.avatarUrl ? "image" : undefined}
        allowRemove
        onBusyChange={setUploading}
        onChange={(ref) => setAvatar(ref ? { publicId: ref.publicId } : null)}
        hint="Shown as the square picture at the top. Without one, the first letter of your name is shown."
      />
      <div>
        <label htmlFor="name" className="adm-label">
          Name / title
        </label>
        <input id="name" className="adm-input" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} />
        <p className="adm-hint">{name.length}/40</p>
      </div>
      <div>
        <label htmlFor="bio" className="adm-label">
          Bio
        </label>
        <textarea id="bio" rows={3} className="adm-input" maxLength={300} value={bio} onChange={(e) => setBio(e.target.value)} />
        <p className="adm-hint">{bio.length}/300</p>
      </div>
      {error && (
        <p key={error} role="alert" className="shake rounded-lg border border-blood-500 bg-blood-850 px-3 py-2 text-[15px] text-white">
          {error}
        </p>
      )}
      <button type="submit" className="adm-btn adm-btn-primary" disabled={saving || uploading}>
        {(saving || uploading) && <Spinner />}
        {uploading ? "Wait for upload…" : saving ? "Saving…" : "Save profile"}
      </button>
    </form>
  );
}

function PasswordForm() {
  const toast = useToast();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [repeat, setRepeat] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!current) return setError("Enter your current password.");
    if (next.length < 8) return setError("New password must be at least 8 characters.");
    if (next !== repeat) return setError("The two new passwords don't match.");
    setSaving(true);
    try {
      await adminApi.changePassword(current, next);
      setCurrent("");
      setNext("");
      setRepeat("");
      toast("Password changed. Other devices have been logged out.");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save} className="fade-in adm-panel space-y-4 p-4 sm:p-5" noValidate>
      <h2 className="text-lg font-bold">Change password</h2>
      <div>
        <label htmlFor="pw-current" className="adm-label">
          Current password
        </label>
        <PasswordInput id="pw-current" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="pw-new" className="adm-label">
            New password
          </label>
          <PasswordInput id="pw-new" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} />
          <p className="adm-hint">At least 8 characters.</p>
        </div>
        <div>
          <label htmlFor="pw-repeat" className="adm-label">
            Repeat new password
          </label>
          <PasswordInput id="pw-repeat" autoComplete="new-password" value={repeat} onChange={(e) => setRepeat(e.target.value)} />
        </div>
      </div>
      {error && (
        <p key={error} role="alert" className="shake rounded-lg border border-blood-500 bg-blood-850 px-3 py-2 text-[15px] text-white">
          {error}
        </p>
      )}
      <button type="submit" className="adm-btn adm-btn-primary" disabled={saving}>
        {saving && <Spinner />}
        {saving ? "Saving…" : "Change password"}
      </button>
    </form>
  );
}

export default function ProfilePage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    adminApi
      .profile()
      .then((p) => {
        setProfile(p);
        setError(null);
      })
      .catch((e) => setError(errorMessage(e)));
  }, [attempt]);

  return (
    <div className="max-w-3xl space-y-5">
      <h1 className="glow-title text-2xl">profile</h1>
      {error && <ErrorPanel message={error} onRetry={() => setAttempt((n) => n + 1)} />}
      {!profile && !error && <SkeletonBlock className="h-96" />}
      {profile && <ProfileForm profile={profile} />}
      <PasswordForm />
    </div>
  );
}
