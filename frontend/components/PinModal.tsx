"use client";

import { useEffect, useState } from "react";
import { verifyParentalPin } from "@/lib/api";

type Props = {
  title?: string;
  description?: string;
  onSuccess: () => void;
  onCancel: () => void;
};

export default function PinModal({
  title = "Parental Control PIN",
  description = "Enter your 4-digit PIN to continue.",
  onSuccess,
  onCancel,
}: Props) {
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onCancel]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    if (!/^\d{4}$/.test(pin)) {
      setError("Please enter a 4-digit numeric PIN.");
      return;
    }

    setSubmitting(true);
    try {
      await verifyParentalPin(pin);
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Incorrect PIN");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="absolute inset-0 bg-black/80 backdrop-blur-sm"
        onClick={onCancel}
      />

      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="relative z-10 w-full max-w-sm rounded-xl bg-zinc-900 border border-zinc-800 p-6 space-y-4 shadow-2xl text-white"
      >
        <h2 className="text-xl font-bold">{title}</h2>
        <p className="text-sm text-zinc-400">{description}</p>

        {error && (
          <div className="rounded bg-red-950/70 border border-red-700 px-3 py-2 text-sm text-red-200">
            {error}
          </div>
        )}

        <input
          type="password"
          inputMode="numeric"
          maxLength={4}
          autoFocus
          placeholder="••••"
          value={pin}
          onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
          className="w-full text-center tracking-[0.6em] text-2xl p-3 rounded bg-zinc-800 border border-zinc-700 text-white focus:outline-none focus:ring-2 focus:ring-red-600"
        />

        <div className="flex gap-3 pt-1">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 py-2.5 rounded bg-zinc-800 hover:bg-zinc-700 text-sm font-medium transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="flex-1 py-2.5 rounded bg-red-600 hover:bg-red-700 disabled:opacity-60 text-sm font-semibold transition-colors"
          >
            {submitting ? "Verifying..." : "Unlock"}
          </button>
        </div>
      </form>
    </div>
  );
}
