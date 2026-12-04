"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const router = useRouter();

  const handleLogin = async (e?: React.FormEvent<HTMLFormElement>) => {
    if (e) e.preventDefault();
    setError(null);

    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }

    setSubmitting(true);
    try {
      const loginRes = await fetch(`${BASE_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });

      if (!loginRes.ok) {
        const data = (await loginRes.json().catch(() => null)) as {
          message?: string;
        } | null;
        setError(data?.message || "Invalid email or password.");
        return;
      }

      const { access_token } = (await loginRes.json()) as {
        access_token: string;
      };

      const meRes = await fetch(`${BASE_URL}/auth/me`, {
        headers: { Authorization: `Bearer ${access_token}` },
      });

      if (!meRes.ok) {
        setError("Failed to load user profile.");
        return;
      }

      const profile = (await meRes.json()) as {
        userId: string;
        email: string;
      };

      localStorage.setItem("access_token", access_token);
      localStorage.setItem("session", profile.userId);
      localStorage.setItem(
        "user",
        JSON.stringify({ id: profile.userId, email: profile.email }),
      );

      router.push("/profiles");
    } catch {
      setError("Unable to reach server. Make sure the backend is running.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="relative h-screen w-full flex items-center justify-center text-white"
      style={{
        backgroundImage: "url(/hero-background.jpg)",
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      <div className="absolute top-4 left-4 sm:top-6 sm:left-10 z-20 text-red-600 text-2xl sm:text-3xl font-bold">
        NETSTREAM
      </div>

      {/* Dark overlay */}
      <div className="absolute inset-0 bg-black/70"></div>

      {/* Content */}
      <div className="relative z-10 w-full h-full max-w-6xl mx-auto flex flex-col items-center justify-center px-4 sm:px-6 text-center pt-16 sm:pt-0">
        <div className="max-w-2xl mb-6 sm:mb-10 mx-auto">
          <h1 className="text-3xl sm:text-4xl md:text-6xl font-bold leading-tight">
            Unlimited movies, TV shows and more
          </h1>

          <p className="text-lg text-gray-300 mt-4">
            Watch anywhere. Cancel anytime.
          </p>
        </div>

        <form
          onSubmit={handleLogin}
          className="bg-black/80 p-6 sm:p-8 rounded-md w-full max-w-[350px] space-y-5 shadow-lg mx-auto"
        >
          <h2 className="text-2xl font-bold">Sign In</h2>

          {error && (
            <div className="rounded bg-red-950/70 border border-red-700 px-3 py-2 text-sm text-red-200 text-left">
              {error}
            </div>
          )}

          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full p-3 bg-gray-700/80 rounded text-white outline-none focus:ring-2 focus:ring-red-600"
          />

          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full p-3 bg-gray-700/80 rounded text-white outline-none focus:ring-2 focus:ring-red-600"
          />

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-red-600 py-3 rounded-md font-semibold hover:bg-red-700 disabled:opacity-60"
          >
            {submitting ? "Signing In..." : "Sign In"}
          </button>

          <div className="flex items-center justify-between text-sm text-gray-400 mt-2">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                className="accent-red-600"
              />
              Remember me
            </label>
            <span className="hover:underline cursor-pointer">Need help?</span>
          </div>

          <div className="text-sm text-gray-400 mt-4">
            New to Netstream?{" "}
            <span
              onClick={() => router.push("/sign-up")}
              className="text-white hover:underline cursor-pointer"
            >
              Sign up now
            </span>
          </div>

          <div className="text-xs text-gray-500 mt-2">
            This page is protected by Google reCAPTCHA to ensure you&apos;re not
            a bot.
          </div>
        </form>
      </div>
    </div>
  );
}
