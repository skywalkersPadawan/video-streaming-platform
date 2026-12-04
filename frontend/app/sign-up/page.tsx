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
    <div
      className="relative min-h-screen w-full flex items-center justify-center text-white"
      style={{
        backgroundImage: "url(/hero-background.jpg)",
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      <Link
        href="/"
        className="absolute top-4 left-4 sm:top-6 sm:left-10 z-20 text-red-600 text-2xl sm:text-3xl font-bold"
      >
        NETSTREAM
      </Link>

      <div className="absolute inset-0 bg-black/70" />

      <div className="relative z-10 w-full max-w-6xl mx-auto flex flex-col items-center justify-center px-4 sm:px-6 text-center py-20">
        <div className="max-w-2xl mb-6 sm:mb-8 mx-auto">
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold leading-tight">
            Create your NetStream account
          </h1>
          <p className="text-base sm:text-lg text-gray-300 mt-3">
            Watch anywhere. Save your favorites to My List.
          </p>
        </div>

        <form
          onSubmit={handleSignup}
          className="bg-black/80 p-6 sm:p-8 rounded-md w-full max-w-[360px] space-y-4 shadow-lg mx-auto text-left border border-zinc-800/80"
        >
          <h2 className="text-2xl font-bold text-center">Sign Up</h2>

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
            className="w-full p-3 bg-gray-700/80 rounded text-white outline-none focus:ring-2 focus:ring-red-600"
            onChange={(e) => setEmail(e.target.value)}
          />

          <input
            type="password"
            placeholder="Password (min 6 characters)"
            value={password}
            required
            minLength={6}
            className="w-full p-3 bg-gray-700/80 rounded text-white outline-none focus:ring-2 focus:ring-red-600"
            onChange={(e) => setPassword(e.target.value)}
          />

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-red-600 py-3 rounded-md font-semibold hover:bg-red-700 disabled:opacity-60 transition-colors"
          >
            {submitting ? "Creating account..." : "Sign Up"}
          </button>

          <div className="text-sm text-gray-400 text-center pt-1">
            Already have an account?{" "}
            <Link href="/login" className="text-white hover:underline">
              Sign in
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
