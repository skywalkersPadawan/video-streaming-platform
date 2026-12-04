"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  createProfile,
  deleteProfile,
  getProfiles,
  updateProfile,
  type ProfileItem,
} from "@/lib/api";
import {
  AVATAR_COLORS,
  getActiveProfile,
  setActiveProfile,
  type AvatarColor,
  type MaturityRating,
} from "@/lib/profile";
import PinModal from "@/components/PinModal";
import Toast, { type ToastState } from "@/components/Toast";

export default function ProfilesPage() {
  const router = useRouter();
  const [profiles, setProfiles] = useState<ProfileItem[]>([]);
  const [hasParentalPin, setHasParentalPin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [needsAuth, setNeedsAuth] = useState(false);
  const [managing, setManaging] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingProfile, setEditingProfile] = useState<ProfileItem | null>(
    null,
  );
  const [pendingSwitch, setPendingSwitch] = useState<ProfileItem | null>(null);
  const [toast, setToast] = useState<ToastState>(null);

  const [formName, setFormName] = useState("");
  const [formColor, setFormColor] = useState<AvatarColor>("blue");
  const [formIsKids, setFormIsKids] = useState(false);
  const [formMaturity, setFormMaturity] = useState<MaturityRating>("all");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const token =
      typeof window !== "undefined"
        ? localStorage.getItem("access_token")
        : null;
    if (!token) {
      Promise.resolve().then(() => {
        setNeedsAuth(true);
        setLoading(false);
      });
      return;
    }

    getProfiles()
      .then((data) => {
        setProfiles(data.profiles);
        setHasParentalPin(data.hasParentalPin);
      })
      .catch(() => {
        setNeedsAuth(true);
      })
      .finally(() => setLoading(false));
  }, []);

  const activateProfile = (profile: ProfileItem) => {
    setActiveProfile({
      id: profile.id,
      name: profile.name,
      avatarColor: profile.avatarColor,
      isKids: profile.isKids,
      maturityRating: profile.maturityRating,
    });
    router.push(profile.isKids ? "/kids" : "/");
  };

  const handleSelectProfile = (profile: ProfileItem) => {
    if (managing) {
      setEditingProfile(profile);
      setFormName(profile.name);
      setFormColor(profile.avatarColor);
      setFormIsKids(profile.isKids);
      setFormMaturity(profile.maturityRating);
      return;
    }

    const current = getActiveProfile();
    if (current?.isKids && !profile.isKids && hasParentalPin) {
      setPendingSwitch(profile);
      return;
    }

    activateProfile(profile);
  };

  const openAddForm = () => {
    setFormName("");
    setFormColor("blue");
    setFormIsKids(false);
    setFormMaturity("all");
    setShowAddForm(true);
  };

  const handleCreate = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!formName.trim()) return;

    setSubmitting(true);
    try {
      const created = await createProfile({
        name: formName.trim(),
        avatarColor: formIsKids ? "kids" : formColor,
        isKids: formIsKids,
        maturityRating: formIsKids ? "kids" : formMaturity,
      });
      setProfiles((prev) => [...prev, created]);
      setShowAddForm(false);
      setToast({ message: "Profile created", type: "success" });
    } catch (err) {
      setToast({
        message:
          err instanceof Error ? err.message : "Failed to create profile",
        type: "error",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdate = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editingProfile || !formName.trim()) return;

    setSubmitting(true);
    try {
      const updated = await updateProfile(editingProfile.id, {
        name: formName.trim(),
        avatarColor: formColor,
        isKids: formIsKids,
        maturityRating: formIsKids ? "kids" : formMaturity,
      });
      setProfiles((prev) =>
        prev.map((p) => (p.id === updated.id ? updated : p)),
      );
      const current = getActiveProfile();
      if (current?.id === updated.id) {
        setActiveProfile({
          id: updated.id,
          name: updated.name,
          avatarColor: updated.avatarColor,
          isKids: updated.isKids,
          maturityRating: updated.maturityRating,
        });
      }
      setEditingProfile(null);
      setToast({ message: "Profile updated", type: "success" });
    } catch (err) {
      setToast({
        message:
          err instanceof Error ? err.message : "Failed to update profile",
        type: "error",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteProfile(id);
      setProfiles((prev) => prev.filter((p) => p.id !== id));
      setEditingProfile(null);
      setToast({ message: "Profile deleted", type: "success" });
    } catch (err) {
      setToast({
        message:
          err instanceof Error ? err.message : "Failed to delete profile",
        type: "error",
      });
    }
  };

  if (loading) {
    return (
      <div className="min-h-dvh bg-black text-white flex items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-zinc-700 border-t-red-600" />
      </div>
    );
  }

  if (needsAuth) {
    return (
      <div className="min-h-dvh bg-black text-white flex flex-col items-center justify-center px-4 text-center space-y-4">
        <h1 className="text-3xl font-bold text-red-600">NETSTREAM</h1>
        <p className="text-zinc-300">Please sign in to choose a profile.</p>
        <Link
          href="/login"
          className="bg-red-600 hover:bg-red-700 text-white font-semibold px-6 py-2.5 rounded transition-colors"
        >
          Sign In
        </Link>
      </div>
    );
  }

  return (
    <main className="min-h-dvh bg-black text-white flex flex-col items-center justify-center px-4 py-12">
      <Link
        href="/"
        className="absolute top-6 left-6 sm:left-10 text-red-600 text-2xl sm:text-3xl font-bold"
      >
        NETSTREAM
      </Link>

      <div className="w-full max-w-4xl text-center space-y-10">
        <h1 className="text-3xl sm:text-5xl font-semibold">
          {managing ? "Manage Profiles" : "Who's watching?"}
        </h1>

        <div className="flex flex-wrap items-center justify-center gap-6 sm:gap-8">
          {profiles.map((profile) => {
            const bg =
              AVATAR_COLORS[profile.avatarColor]?.bg ?? "bg-[#E50914]";
            return (
              <button
                key={profile.id}
                type="button"
                onClick={() => handleSelectProfile(profile)}
                className="group flex flex-col items-center gap-3 focus:outline-none"
              >
                <div
                  className={`relative h-28 w-28 sm:h-36 sm:w-36 rounded-lg ${bg} flex items-center justify-center text-4xl font-bold text-white shadow-lg transition-transform duration-200 group-hover:scale-105 group-hover:ring-4 group-hover:ring-white/80`}
                >
                  {profile.name.charAt(0).toUpperCase()}

                  {profile.isKids && (
                    <span className="absolute bottom-2 right-2 rounded bg-black/75 px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-sky-300">
                      KIDS
                    </span>
                  )}

                  {managing && (
                    <div className="absolute inset-0 rounded-lg bg-black/55 flex items-center justify-center text-sm font-semibold">
                      Edit
                    </div>
                  )}
                </div>
                <span className="text-sm sm:text-base text-zinc-400 group-hover:text-white transition-colors">
                  {profile.name}
                </span>
              </button>
            );
          })}

          {profiles.length < 5 && (
            <button
              type="button"
              onClick={openAddForm}
              className="group flex flex-col items-center gap-3 focus:outline-none"
            >
              <div className="h-28 w-28 sm:h-36 sm:w-36 rounded-lg border-2 border-dashed border-zinc-700 group-hover:border-white flex items-center justify-center text-4xl text-zinc-500 group-hover:text-white transition-colors">
                +
              </div>
              <span className="text-sm sm:text-base text-zinc-400 group-hover:text-white transition-colors">
                Add Profile
              </span>
            </button>
          )}
        </div>

        <div>
          <button
            type="button"
            onClick={() => setManaging((m) => !m)}
            className="border border-zinc-600 hover:border-white text-zinc-300 hover:text-white px-6 py-2 text-sm tracking-wide uppercase transition-colors"
          >
            {managing ? "Done" : "Manage Profiles"}
          </button>
        </div>
      </div>

      {(showAddForm || editingProfile) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            onClick={() => {
              setShowAddForm(false);
              setEditingProfile(null);
            }}
          />

          <form
            onSubmit={editingProfile ? handleUpdate : handleCreate}
            className="relative z-10 w-full max-w-md rounded-xl bg-zinc-900 border border-zinc-800 p-6 space-y-5 text-left shadow-2xl"
          >
            <h2 className="text-2xl font-bold">
              {editingProfile ? "Edit Profile" : "Add Profile"}
            </h2>

            <div>
              <label className="block text-xs text-zinc-400 mb-1.5">
                Profile Name
              </label>
              <input
                type="text"
                required
                maxLength={30}
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                placeholder="e.g. Alex, Kids"
                className="w-full p-3 rounded bg-zinc-800 border border-zinc-700 text-white focus:outline-none focus:ring-2 focus:ring-red-600"
              />
            </div>

            <div>
              <label className="block text-xs text-zinc-400 mb-2">
                Avatar Color
              </label>
              <div className="flex gap-3">
                {(Object.keys(AVATAR_COLORS) as AvatarColor[]).map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setFormColor(color)}
                    className={`h-10 w-10 rounded-md ${AVATAR_COLORS[color].bg} ${
                      formColor === color
                        ? "ring-2 ring-white ring-offset-2 ring-offset-zinc-900"
                        : "opacity-70 hover:opacity-100"
                    }`}
                    aria-label={AVATAR_COLORS[color].label}
                  />
                ))}
              </div>
            </div>

            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={formIsKids}
                onChange={(e) => {
                  const checked = e.target.checked;
                  setFormIsKids(checked);
                  if (checked) {
                    setFormColor("kids");
                    setFormMaturity("kids");
                  }
                }}
                className="h-4 w-4 accent-sky-500"
              />
              <div>
                <span className="text-sm font-medium block">Kids Profile</span>
                <span className="text-xs text-zinc-400">
                  Restricts browsing and search to family-friendly titles
                </span>
              </div>
            </label>

            {!formIsKids && (
              <div>
                <label className="block text-xs text-zinc-400 mb-1.5">
                  Maturity Rating
                </label>
                <select
                  value={formMaturity}
                  onChange={(e) =>
                    setFormMaturity(e.target.value as MaturityRating)
                  }
                  className="w-full p-2.5 rounded bg-zinc-800 border border-zinc-700 text-white text-sm"
                >
                  <option value="all">All Maturity Ratings</option>
                  <option value="teen">PG-13 &amp; Below</option>
                  <option value="kids">Kids (PG &amp; Below)</option>
                </select>
              </div>
            )}

            <div className="flex items-center gap-3 pt-2">
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 bg-white text-black hover:bg-gray-200 font-semibold py-2.5 rounded text-sm transition-colors"
              >
                {submitting ? "Saving..." : "Save"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowAddForm(false);
                  setEditingProfile(null);
                }}
                className="flex-1 bg-zinc-800 hover:bg-zinc-700 text-white font-medium py-2.5 rounded text-sm transition-colors"
              >
                Cancel
              </button>
              {editingProfile && profiles.length > 1 && (
                <button
                  type="button"
                  onClick={() => handleDelete(editingProfile.id)}
                  className="px-4 py-2.5 rounded bg-red-900/60 hover:bg-red-700 text-red-200 text-sm font-medium transition-colors"
                >
                  Delete
                </button>
              )}
            </div>
          </form>
        </div>
      )}

      {pendingSwitch && (
        <PinModal
          title="Exit Kids Profile"
          description={`Enter your 4-digit Parental Control PIN to switch to ${pendingSwitch.name}.`}
          onSuccess={() => {
            const target = pendingSwitch;
            setPendingSwitch(null);
            activateProfile(target);
          }}
          onCancel={() => setPendingSwitch(null)}
        />
      )}

      <Toast toast={toast} onClose={() => setToast(null)} />
    </main>
  );
}
