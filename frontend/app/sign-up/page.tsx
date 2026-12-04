"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

export default function SignUpPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSignup = async (e?: React.FormEvent<HTMLFormElement>) => {
    if (e) e.preventDefault();
    setError(null);

    if (!email.trim() || password.length < 6) {
      setError("Enter a valid email and a password of at least 6 characters.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`${BASE_URL}/users`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });

      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as {
          message?: string | string[];
        } | null;
        const msg = Array.isArray(data?.message)
          ? data.message[0]
          : data?.message;
        setError(msg || "Sign up failed. Please try again.");
        return;
      }

      router.push("/login?registered=1");
    } catch {
      setError("Unable to reach server. Make sure the backend is running.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-dvh flex items-center justify-center bg-black text-white px-4 py-8">
      <form
        onSubmit={handleSignup}
        className="bg-zinc-900/80 p-6 sm:p-8 rounded-lg space-y-4 w-full max-w-md border border-zinc-800"
      >
        <h2 className="text-2xl font-bold">Sign Up</h2>

        {error && (
          <div className="rounded bg-red-950/70 border border-red-700 px-3 py-2 text-sm text-red-200">
            {error}
          </div>
        )}

        <input
          type="email"
          placeholder="Email"
          value={email}
          required
          className="p-3 bg-gray-700/80 rounded w-full text-white outline-none focus:ring-2 focus:ring-red-600"
          onChange={(e) => setEmail(e.target.value)}
        />

        <input
          type="password"
          placeholder="Password (min 6 characters)"
          value={password}
          required
          minLength={6}
          className="p-3 bg-gray-700/80 rounded w-full text-white outline-none focus:ring-2 focus:ring-red-600"
          onChange={(e) => setPassword(e.target.value)}
        />

        <button
          type="submit"
          disabled={submitting}
          className="bg-red-600 hover:bg-red-700 disabled:opacity-60 px-4 py-3 rounded font-semibold w-full transition-colors"
        >
          {submitting ? "Creating account..." : "Sign Up"}
        </button>

        <p className="text-sm text-gray-400">
          Already have an account?{" "}
          <Link href="/login" className="text-white hover:underline">
            Sign in
          </Link>
        </p>
      </form>
    </div>
  );
}
