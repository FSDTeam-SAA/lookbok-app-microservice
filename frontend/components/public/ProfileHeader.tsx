/* eslint-disable @next/next/no-img-element -- Cloudinary URLs, plain <img> by design */
import { squareUrl } from "@/lib/cloudinary";
import type { Profile } from "@/lib/types";

export function ProfileHeader({ profile }: { profile: Profile | null }) {
  if (!profile) {
    return (
      <div className="mt-6 px-1">
        <div className="flex items-center gap-4">
          <div className="skeleton size-[88px] shrink-0 rounded-[1.1rem] sm:size-28" />
          <div className="skeleton h-8 w-48 rounded-lg" />
        </div>
        <div className="skeleton mt-5 h-4 w-11/12 rounded" />
        <div className="skeleton mt-2 h-4 w-2/3 rounded" />
      </div>
    );
  }

  // "my lookbook" → "L" (skip a leading "my")
  const initial = (profile.name.trim().replace(/^my\s+/i, "")[0] || "L").toUpperCase();
  return (
    <section className="rise mt-6 px-1" style={{ animationDelay: "90ms" }}>
      <div className="flex items-center gap-4 sm:gap-6">
        <div className="avatar grid size-[88px] shrink-0 place-items-center overflow-hidden transition-shadow duration-300 hover:shadow-[0_0_0_1px_#8a1d22,0_0_34px_#e0454a66] sm:size-28">
          {profile.avatarUrl ? (
            <img src={squareUrl(profile.avatarUrl, 240)} alt="" className="fade-in size-full object-cover" />
          ) : (
            <span className="font-display text-5xl text-ink sm:text-6xl">{initial}</span>
          )}
        </div>
        <h1 className="glow-title min-w-0 break-words text-[clamp(1.25rem,6vw,2.4rem)] leading-tight">{profile.name}</h1>
      </div>
      {profile.bio && (
        <p className="rise mt-5 max-w-[60ch] whitespace-pre-line text-[15px] leading-relaxed text-ash sm:text-base" style={{ animationDelay: "160ms" }}>
          {profile.bio}
        </p>
      )}
    </section>
  );
}
