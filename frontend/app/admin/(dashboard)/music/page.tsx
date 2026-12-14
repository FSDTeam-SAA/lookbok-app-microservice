"use client";

import { useEffect, useState } from "react";
import { adminApi } from "@/lib/admin-api";
import { audioUrl } from "@/lib/cloudinary";
import { MediaUpload } from "@/components/admin/MediaUpload";
import { ErrorPanel } from "@/components/admin/ErrorPanel";
import { SkeletonBlock } from "@/components/ui/Skeleton";
import { Spinner } from "@/components/ui/Spinner";
import { errorMessage } from "@/lib/api";
import { useConfirm, useToast } from "@/components/admin/AdminProviders";
import type { Profile } from "@/lib/types";

export default function MusicPage() {
  const toast = useToast();
  const confirm = useConfirm();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [uploaderKey, setUploaderKey] = useState(0);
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

  const toggle = async () => {
    if (!profile) return;
    setBusy(true);
    try {
      const p = await adminApi.setMusicEnabled(!profile.musicEnabled);
      setProfile(p);
      toast(p.musicEnabled ? "Music is on" : "Music is off");
    } catch (e) {
      toast(errorMessage(e), "error");
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    const result: { profile?: Profile } = {};
    const ok = await confirm({
      title: "Remove the music?",
      message: "Your lookbook will have no background music until you upload a new track.",
      confirmLabel: "Remove track",
      busyLabel: "Removing…",
      action: async () => {
        result.profile = await adminApi.deleteMusic();
      },
    });
    if (!ok || !result.profile) return;
    setProfile(result.profile);
    toast("Music removed");
  };

  return (
    <div className="max-w-3xl space-y-5">
      <h1 className="glow-title text-2xl">music</h1>
      <p className="adm-hint -mt-2">
        One song plays softly across your lookbook. Browsers don&rsquo;t allow sound before a visitor interacts, so it starts on their first tap or
        click. Visitors can always mute it with the ♪ button.
      </p>
      {error && <ErrorPanel message={error} onRetry={() => setAttempt((n) => n + 1)} />}
      {!profile && !error && (
        <div className="space-y-4">
          <SkeletonBlock className="h-36" />
          <SkeletonBlock className="h-44" />
        </div>
      )}

      {profile && (
        <>
          <section className="fade-in adm-panel space-y-4 p-4 sm:p-5">
            <h2 className="text-lg font-bold">Current track</h2>
            {profile.musicUrl ? (
              <>
                <audio src={audioUrl(profile.musicUrl)} controls className="w-full max-w-md" />
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={profile.musicEnabled}
                    onClick={toggle}
                    disabled={busy}
                    className={`adm-btn ${profile.musicEnabled ? "adm-btn-primary" : ""}`}
                  >
                    <span
                      aria-hidden="true"
                      className={`inline-block h-5 w-9 rounded-full border border-black/40 p-0.5 transition ${profile.musicEnabled ? "bg-white/30" : "bg-black/40"}`}
                    >
                      <span className={`block size-3.5 rounded-full bg-white transition duration-200 ${profile.musicEnabled ? "translate-x-4" : ""}`} />
                    </span>
                    {busy && <Spinner />}
                    {profile.musicEnabled ? "Music is ON" : "Music is OFF"}
                  </button>
                  <button type="button" className="adm-btn adm-btn-danger" onClick={remove} disabled={busy}>
                    Remove track
                  </button>
                </div>
              </>
            ) : (
              <p className="text-ash">No music yet. Upload a song below.</p>
            )}
          </section>

          <section className="adm-panel p-4 sm:p-5">
            <MediaUpload
              key={uploaderKey}
              label={profile.musicUrl ? "Replace with a new song" : "Upload a song"}
              purpose="music"
              kinds={["audio"]}
              announce={false}
              onBusyChange={setBusy}
              onChange={async (ref) => {
                if (!ref) return;
                try {
                  setProfile(await adminApi.replaceMusic(ref.publicId));
                  toast("Music updated and switched on");
                } catch (e) {
                  toast(errorMessage(e), "error");
                } finally {
                  setUploaderKey((k) => k + 1);
                }
              }}
              hint="MP3, M4A or WAV, up to 15 MB."
            />
          </section>
        </>
      )}
    </div>
  );
}
