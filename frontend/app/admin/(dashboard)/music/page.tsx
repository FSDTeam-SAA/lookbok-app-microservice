"use client";

import { useEffect, useState } from "react";
import { adminApi } from "@/lib/admin-api";
import { audioUrl } from "@/lib/cloudinary";
import { MediaUpload } from "@/components/admin/MediaUpload";
import { useConfirm, useToast } from "@/components/admin/AdminProviders";
import type { Profile } from "@/lib/types";

export default function MusicPage() {
  const toast = useToast();
  const confirm = useConfirm();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [uploaderKey, setUploaderKey] = useState(0);

  useEffect(() => {
    adminApi.profile().then(setProfile).catch((e) => setError(e.message));
  }, []);

  const toggle = async () => {
    if (!profile) return;
    setBusy(true);
    try {
      const p = await adminApi.setMusicEnabled(!profile.musicEnabled);
      setProfile(p);
      toast(p.musicEnabled ? "Music is on" : "Music is off");
    } catch (e) {
      toast((e as Error).message, "error");
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    const ok = await confirm({ title: "Remove the music?", message: "Your lookbook will have no background music until you upload a new track." });
    if (!ok) return;
    setBusy(true);
    try {
      setProfile(await adminApi.deleteMusic());
      toast("Music removed");
    } catch (e) {
      toast((e as Error).message, "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-5">
      <h1 className="glow-title text-2xl">music</h1>
      <p className="adm-hint -mt-2">
        One song plays softly across your lookbook. Browsers don&rsquo;t allow sound before a visitor interacts, so it starts on their first tap or
        click. Visitors can always mute it with the ♪ button.
      </p>
      {error && <p className="text-[#ff8a8e]">{error}</p>}
      {!profile && !error && <p className="text-ash">Loading…</p>}

      {profile && (
        <>
          <section className="adm-panel space-y-4 p-4 sm:p-5">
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
                      <span className={`block size-3.5 rounded-full bg-white transition ${profile.musicEnabled ? "translate-x-4" : ""}`} />
                    </span>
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
              onBusyChange={setBusy}
              onChange={async (ref) => {
                if (!ref) return;
                try {
                  setProfile(await adminApi.replaceMusic(ref.publicId));
                  toast("Music updated and switched on");
                } catch (e) {
                  toast((e as Error).message, "error");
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
