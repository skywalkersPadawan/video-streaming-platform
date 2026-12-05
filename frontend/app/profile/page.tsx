"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import PinModal from "@/components/PinModal";
import Toast from "@/components/Toast";
import type { ToastState } from "@/components/Toast";
import {
  clearParentalPin,
  getAccountActivity,
  getProfiles,
  setParentalPin,
  updateProfile,
  type AccountActivity,
} from "@/lib/api";
import {
  AVATAR_COLORS,
  clearActiveProfile,
  getActiveProfile,
  getAutoplayTrailers,
  getAvatar,
  getMaturityRating,
  getUserEmail,
  setActiveProfile,
  setAutoplayTrailers,
  setAvatar,
  setMaturityRating,
  type ActiveProfile,
  type AvatarColor,
  type MaturityRating,
} from "@/lib/profile";

function UserIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="28"
      height="28"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden
    >
      <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
    </svg>
  );
}

export default function ProfilePage() {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [avatar, setAvatarState] = useState<AvatarColor>("red");
  const [autoplay, setAutoplay] = useState(true);
  const [maturity, setMaturity] = useState<MaturityRating>("all");
  const [email, setEmail] = useState<string | null>(null);
  const [activeProfile, setActiveProfileState] = useState<ActiveProfile | null>(
    null,
  );
  const [hasParentalPin, setHasParentalPin] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [removePinInput, setRemovePinInput] = useState("");
  const [pendingMaturity, setPendingMaturity] = useState<MaturityRating | null>(
    null,
  );
  const [activity, setActivity] = useState<AccountActivity | null>(null);
  const [toast, setToast] = useState<ToastState>(null);

  useEffect(() => {
    Promise.resolve().then(() => {
      setAvatarState(getAvatar());
      setAutoplay(getAutoplayTrailers());
      setMaturity(getMaturityRating());
      setEmail(getUserEmail());
      setActiveProfileState(getActiveProfile());
      setMounted(true);
    });

    const token =
      typeof window !== "undefined"
        ? localStorage.getItem("access_token")
        : null;
    if (token) {
      getProfiles()
        .then((res) => {
          setHasParentalPin(res.hasParentalPin);
          if (!getActiveProfile() && res.profiles[0]) {
            const first = res.profiles[0];
            const synced: ActiveProfile = {
              id: first.id,
              name: first.name,
              avatarColor: first.avatarColor,
              isKids: first.isKids,
              maturityRating: first.maturityRating,
            };
            setActiveProfile(synced);
            setActiveProfileState(synced);
            setAvatarState(first.avatarColor);
            setMaturity(first.maturityRating);
          }
        })
        .catch(() => {
          // Ignore if offline
        });

      getAccountActivity()
        .then((data) => {
          if (data) setActivity(data);
        })
        .catch(() => {});
    }
  }, []);

  const handleAvatarChange = async (color: AvatarColor) => {
    setAvatar(color);
    setAvatarState(color);
    if (activeProfile) {
      const updated = { ...activeProfile, avatarColor: color };
      setActiveProfile(updated);
      setActiveProfileState(updated);
      updateProfile(activeProfile.id, { avatarColor: color }).catch(() => {});
    }
    setToast({ message: "Profile updated", type: "success" });
    window.dispatchEvent(new Event("profile-updated"));
  };

  const handleAutoplayChange = (enabled: boolean) => {
    setAutoplayTrailers(enabled);
    setAutoplay(enabled);
    setToast({
      message: enabled ? "Trailer autoplay enabled" : "Trailer autoplay disabled",
      type: "success",
    });
  };

  const applyMaturityChange = (rating: MaturityRating) => {
    setMaturityRating(rating);
    setMaturity(rating);
    if (activeProfile) {
      const updated = {
        ...activeProfile,
        maturityRating: rating,
        isKids: rating === "kids" ? activeProfile.isKids : false,
      };
      setActiveProfile(updated);
      setActiveProfileState(updated);
      updateProfile(activeProfile.id, {
        maturityRating: rating,
        isKids: updated.isKids,
      }).catch(() => {});
    }
    setToast({ message: "Viewing preferences updated", type: "success" });
    window.dispatchEvent(new Event("profile-updated"));
  };

  const handleMaturityChange = (rating: MaturityRating) => {
    if (hasParentalPin && (maturity === "kids" || activeProfile?.isKids) && rating !== "kids") {
      setPendingMaturity(rating);
      return;
    }
    applyMaturityChange(rating);
  };

  const handleSavePin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!/^\d{4}$/.test(pinInput)) {
      setToast({ message: "PIN must be 4 digits", type: "error" });
      return;
    }

    try {
      const res = await setParentalPin(pinInput);
      setHasParentalPin(res.hasParentalPin);
      setPinInput("");
      setToast({ message: "Parental PIN saved", type: "success" });
    } catch (err) {
      setToast({
        message: err instanceof Error ? err.message : "Failed to save PIN",
        type: "error",
      });
    }
  };

  const handleRemovePin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!/^\d{4}$/.test(removePinInput)) {
      setToast({ message: "Enter your current 4-digit PIN", type: "error" });
      return;
    }

    try {
      const res = await clearParentalPin(removePinInput);
      setHasParentalPin(res.hasParentalPin);
      setRemovePinInput("");
      setToast({ message: "Parental PIN removed", type: "success" });
    } catch (err) {
      setToast({
        message: err instanceof Error ? err.message : "Failed to remove PIN",
        type: "error",
      });
    }
  };

  const handleSignOut = () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("session");
    localStorage.removeItem("user");
    clearActiveProfile();
    router.push("/login");
  };

  if (!mounted) return null;

  return (
    <main className="bg-black text-white min-h-screen">
      <Navbar />
      <div className="pt-24 px-4 sm:px-6 lg:px-10 pb-10 max-w-3xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold">
            Account &amp; Parental Controls
          </h1>
          <Link
            href="/profiles"
            className="text-sm bg-zinc-800 hover:bg-zinc-700 px-4 py-2 rounded transition-colors"
          >
            Switch Profiles
          </Link>
        </div>

        {email && (
          <section className="mb-10">
            <h2 className="text-lg font-semibold mb-2 text-zinc-300">
              Email
            </h2>
            <p className="text-zinc-400">
              {email}
              {activeProfile ? ` · Active profile: ${activeProfile.name}` : ""}
            </p>
          </section>
        )}

        <section className="mb-10">
          <h2 className="text-lg font-semibold mb-4">Profile Avatar</h2>
          <div className="flex flex-wrap gap-4">
            {(Object.keys(AVATAR_COLORS) as AvatarColor[]).map((color) => (
              <button
                key={color}
                type="button"
                onClick={() => handleAvatarChange(color)}
                className="flex flex-col items-center gap-2 group"
              >
                <span
                  className={`flex h-16 w-16 items-center justify-center rounded-md text-white transition-all ${
                    AVATAR_COLORS[color].bg
                  } ${
                    avatar === color
                      ? "ring-2 ring-white ring-offset-2 ring-offset-black scale-105"
                      : "opacity-70 group-hover:opacity-100"
                  }`}
                >
                  <UserIcon />
                </span>
                <span className="text-xs text-zinc-400">
                  {AVATAR_COLORS[color].label}
                </span>
              </button>
            ))}
          </div>
        </section>

        <section className="mb-10">
          <h2 className="text-lg font-semibold mb-4">Kids Experience</h2>
          <Link
            href="/kids"
            className="flex items-center gap-4 p-4 rounded-lg border border-zinc-800 hover:border-zinc-600 hover:bg-zinc-900/50 transition-colors"
          >
            <span className="flex h-14 w-14 items-center justify-center rounded-md bg-sky-500 text-white text-xl font-bold">
              KIDS
            </span>
            <div>
              <p className="font-medium">Kids Mode</p>
              <p className="text-sm text-zinc-400">
                Family-friendly movies and shows only
              </p>
            </div>
          </Link>
        </section>

        <section className="mb-10">
          <h2 className="text-lg font-semibold mb-4">Playback Settings</h2>
          <label className="flex items-center justify-between py-3 border-b border-zinc-800">
            <div>
              <p className="font-medium">Autoplay trailers</p>
              <p className="text-sm text-zinc-400">
                Play previews automatically on the home screen
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={autoplay}
              onClick={() => handleAutoplayChange(!autoplay)}
              className={`relative w-12 h-7 rounded-full transition-colors ${
                autoplay ? "bg-[#E50914]" : "bg-zinc-600"
              }`}
            >
              <span
                className={`absolute top-0.5 left-0.5 h-6 w-6 rounded-full bg-white transition-transform ${
                  autoplay ? "translate-x-5" : "translate-x-0"
                }`}
              />
            </button>
          </label>
        </section>

        <section className="mb-10">
          <h2 className="text-lg font-semibold mb-4">Viewing Restrictions</h2>
          <div className="space-y-2">
            {(
              [
                { value: "all", label: "All Maturity Ratings" },
                { value: "teen", label: "Teen and Below (PG-13)" },
                { value: "kids", label: "Kids Only (G / PG)" },
              ] as const
            ).map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => handleMaturityChange(option.value)}
                className={`w-full text-left px-4 py-3 rounded border transition-colors ${
                  maturity === option.value
                    ? "border-white bg-zinc-900"
                    : "border-zinc-800 hover:border-zinc-600"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </section>

        <section className="mb-10 rounded-lg border border-zinc-800 bg-zinc-900/40 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold">Parental Control PIN</h2>
              <p className="text-sm text-zinc-400">
                {hasParentalPin
                  ? "PIN is active. Required to exit Kids Mode or relax viewing restrictions."
                  : "Set a 4-digit PIN to lock Kids Mode and viewing restrictions."}
              </p>
            </div>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                hasParentalPin
                  ? "bg-emerald-950 text-emerald-300 border border-emerald-700"
                  : "bg-zinc-800 text-zinc-400"
              }`}
            >
              {hasParentalPin ? "Enabled" : "Not Set"}
            </span>
          </div>

          <form onSubmit={handleSavePin} className="flex flex-wrap gap-3">
            <input
              type="password"
              inputMode="numeric"
              maxLength={4}
              value={pinInput}
              onChange={(e) =>
                setPinInput(e.target.value.replace(/\D/g, "").slice(0, 4))
              }
              placeholder={hasParentalPin ? "New 4-digit PIN" : "Enter 4-digit PIN"}
              className="px-3.5 py-2 rounded bg-zinc-800 border border-zinc-700 text-white text-sm w-44 focus:outline-none focus:ring-2 focus:ring-red-600"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition-colors"
            >
              {hasParentalPin ? "Update PIN" : "Set PIN"}
            </button>
          </form>

          {hasParentalPin && (
            <form
              onSubmit={handleRemovePin}
              className="flex flex-wrap gap-3 pt-2 border-t border-zinc-800"
            >
              <input
                type="password"
                inputMode="numeric"
                maxLength={4}
                value={removePinInput}
                onChange={(e) =>
                  setRemovePinInput(
                    e.target.value.replace(/\D/g, "").slice(0, 4),
                  )
                }
                placeholder="Current PIN to remove"
                className="px-3.5 py-2 rounded bg-zinc-800 border border-zinc-700 text-white text-sm w-44 focus:outline-none focus:ring-2 focus:ring-zinc-500"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-sm font-medium transition-colors"
              >
                Remove PIN
              </button>
            </form>
          )}
        </section>

        {activity && (
          <section className="p-6 bg-zinc-900 rounded-lg border border-zinc-800 space-y-4">
            <h2 className="text-lg font-semibold">Account &amp; Activity</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded bg-zinc-800/70 p-3">
                <p className="text-xs text-zinc-400">Profiles</p>
                <p className="text-xl font-bold text-white mt-0.5">
                  {activity.profileCount}
                </p>
              </div>
              <div className="rounded bg-zinc-800/70 p-3">
                <p className="text-xs text-zinc-400">My List</p>
                <p className="text-xl font-bold text-white mt-0.5">
                  {activity.myListCount}
                </p>
              </div>
              <div className="rounded bg-zinc-800/70 p-3">
                <p className="text-xs text-zinc-400">Watched</p>
                <p className="text-xl font-bold text-white mt-0.5">
                  {activity.watchHistoryCount}
                </p>
              </div>
              <div className="rounded bg-zinc-800/70 p-3">
                <p className="text-xs text-zinc-400">Originals</p>
                <p className="text-xl font-bold text-white mt-0.5">
                  {activity.uploadedVideosCount}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs text-zinc-400 pt-1">
              <span>
                Member since{" "}
                <strong className="text-zinc-200">
                  {new Date(activity.createdAt).toLocaleDateString()}
                </strong>
              </span>
              <span>
                Last sign-in{" "}
                <strong className="text-zinc-200">
                  {activity.lastLoginAt
                    ? new Date(activity.lastLoginAt).toLocaleString()
                    : "Current session"}
                </strong>
              </span>
            </div>
          </section>
        )}

        <button
          type="button"
          onClick={handleSignOut}
          className="w-full sm:w-auto px-6 py-3 bg-zinc-800 hover:bg-zinc-700 rounded font-medium transition-colors"
        >
          Sign out of NetStream
        </button>
      </div>

      {pendingMaturity && (
        <PinModal
          title="Unlock Viewing Restrictions"
          description="Enter your 4-digit Parental Control PIN to change viewing restrictions."
          onSuccess={() => {
            const target = pendingMaturity;
            setPendingMaturity(null);
            applyMaturityChange(target);
          }}
          onCancel={() => setPendingMaturity(null)}
        />
      )}

      <Footer />
      <Toast toast={toast} onClose={() => setToast(null)} />
    </main>
  );
}
