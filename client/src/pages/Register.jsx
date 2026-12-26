import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  FiMail,
  FiLock,
  FiEye,
  FiEyeOff,
  FiUser,
  FiCode,
} from "react-icons/fi";

import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import backgroundImage from "../assets/bg.png";

function Register() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleRegister = async (e) => {
    e.preventDefault();
    setError("");

    if (!name.trim() || !email.trim() || !password) {
      setError("Please fill in all fields.");
      return;
    }

    const trimmedEmail = email.trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(trimmedEmail)) {
      setError("Please enter a valid email address.");
      return;
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }

    try {
      setLoading(true);

      const res = await api.post("/auth/signup", {
        name: name.trim(),
        email: trimmedEmail,
        password,
      });

      const { user } = res.data;

      if (!user) {
        setError("Registration response was invalid. Please try again.");
        return;
      }

      login(user);
      navigate("/dashboard", { replace: true });
    } catch (err) {
      console.error("Registration error:", err);

      setError(
        err.response?.data?.message ||
          err.response?.data?.error ||
          "Signup failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#080808] text-white lg:grid lg:grid-cols-2">
      <section className="flex min-h-screen items-center justify-center px-6 py-10 sm:px-12 lg:px-16 xl:px-20">
        <div className="w-full max-w-[440px]">
          <Link to="/" className="mb-12 inline-flex items-center gap-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-md border-2 border-white">
              <FiCode size={20} strokeWidth={2.3} />
            </span>

            <span className="text-xl font-semibold">Bugbase</span>
          </Link>

          <div className="mb-8">
            <h1 className="text-[28px] font-semibold tracking-tight">
              Create your account
            </h1>

            <p className="mt-2 text-sm text-gray-400">
              Get started with Bugbase today.
            </p>
          </div>

          <form onSubmit={handleRegister} noValidate className="space-y-6">
            <div>
              <label
                htmlFor="name"
                className="mb-2 block text-sm font-medium text-gray-300"
              >
                Full name
              </label>

              <div className="relative">
                <FiUser
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
                  size={18}
                />

                <input
                  id="name"
                  type="text"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (error) setError("");
                  }}
                  placeholder="Enter your full name"
                  autoComplete="name"
                  spellCheck={false}
                  className="h-[44px] w-full rounded-lg border border-[#303030] bg-[#111111] pl-11 pr-4 text-sm text-white outline-none transition placeholder:text-gray-600 hover:border-[#404040] focus:border-gray-500 focus:ring-1 focus:ring-gray-500"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="email"
                className="mb-2 block text-sm font-medium text-gray-300"
              >
                Email address
              </label>

              <div className="relative">
                <FiMail
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
                  size={18}
                />

                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (error) setError("");
                  }}
                  placeholder="you@company.com"
                  autoComplete="email"
                  spellCheck={false}
                  className="h-[44px] w-full rounded-lg border border-[#303030] bg-[#111111] pl-11 pr-4 text-sm text-white outline-none transition placeholder:text-gray-600 hover:border-[#404040] focus:border-gray-500 focus:ring-1 focus:ring-gray-500"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="password"
                className="mb-2 block text-sm font-medium text-gray-300"
              >
                Password
              </label>

              <div className="relative">
                <FiLock
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
                  size={18}
                />

                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError("");
                  }}
                  placeholder="Enter your password"
                  autoComplete="new-password"
                  spellCheck={false}
                  className="h-[44px] w-full rounded-lg border border-[#303030] bg-[#111111] pl-11 pr-12 text-sm text-white outline-none transition placeholder:text-gray-600 hover:border-[#404040] focus:border-gray-500 focus:ring-1 focus:ring-gray-500"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-gray-500 transition hover:text-gray-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#111111]"
                  aria-label={
                    showPassword ? "Hide password" : "Show password"
                  }
                  aria-pressed={showPassword}
                >
                  {showPassword ? (
                    <FiEyeOff size={18} />
                  ) : (
                    <FiEye size={18} />
                  )}
                </button>
              </div>

              <p className="mt-2 text-xs text-gray-500">
                Must be at least 6 characters.
              </p>
            </div>

            {error && (
              <p
                className="text-sm leading-relaxed text-red-400"
                role="alert"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="h-[47px] w-full rounded-lg bg-[#E8E8E8] text-sm font-semibold text-black transition hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#080808] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Creating account..." : "Create account"}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-gray-400">
            Already have an account?{" "}
            <Link
              to="/login"
              className="font-medium text-white transition hover:text-gray-300 focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-400"
            >
              Sign in
            </Link>
          </p>
        </div>
      </section>

      <section
        className="relative hidden min-h-screen bg-cover bg-center bg-no-repeat lg:flex"
        style={{ backgroundImage: `url(${backgroundImage})` }}
        aria-label="Background image"
      >
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
      </section>
    </main>
  );
}

export default Register;