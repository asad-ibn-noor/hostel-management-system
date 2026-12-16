import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { loginUser } from "../services/authService";

const ROLE_REDIRECTS = {
  admin: "/dashboard",
  warden: "/students",
  student: "/student/dashboard",
};

const Login = () => {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validateField = (name, value) => {
    const trimmed = typeof value === "string" ? value.trim() : "";

    if (name === "email") {
      if (!trimmed) return "Email address is required.";
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
        return "Enter a valid email address.";
      }
      return "";
    }

    if (name === "password") {
      if (!value) return "Password is required.";
      return "";
    }

    return "";
  };

  const handleBlur = (e) => {
    const { name, value } = e.target;
    setErrors((prev) => ({
      ...prev,
      [name]: validateField(name, value),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError("");

    const emailError = validateField("email", email);
    const passwordError = validateField("password", password);
    const nextErrors = {
      ...(emailError ? { email: emailError } : {}),
      ...(passwordError ? { password: passwordError } : {}),
    };

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    try {
      setIsSubmitting(true);
      const data = await loginUser({
        email: email.trim(),
        password,
      });

      const token = data?.token || data?.accessToken;
      const user = data?.user || {};
      const userRole = String(user?.role || data?.role || "").toLowerCase();

      if (!userRole || !ROLE_REDIRECTS[userRole]) {
        setServerError("Account role is missing or unrecognized.");
        return;
      }

      if (token) {
        const storage = rememberMe ? localStorage : sessionStorage;
        storage.setItem("hms_token", token);
        storage.setItem("hms_user", JSON.stringify({ ...user, role: userRole }));
      }

      navigate(ROLE_REDIRECTS[userRole], { replace: true });
    } catch (err) {
      const apiMsg =
        err?.response?.data?.error ||
        err?.response?.data?.message ||
        "Invalid credentials. Please try again.";
      setServerError(apiMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputClass = (field) =>
    `w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 transition focus:outline-none focus:ring-2 ${
      errors[field]
        ? "border-[#E74C3C] focus:border-[#E74C3C] focus:ring-[#E74C3C]/15"
        : "border-slate-300 focus:border-[#2E75B6] focus:ring-[#2E75B6]/20"
    }`;

  return (
    <div className="min-h-screen bg-[#F5F7FA] text-slate-800 font-['Inter',sans-serif] flex flex-col">
      {/* Top Bar */}
      <header className="bg-white border-b border-slate-200 px-4 sm:px-8 py-3.5">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-[#1F4E79] text-white font-['Poppins',sans-serif] font-bold text-sm flex items-center justify-center shrink-0">
              IUB
            </div>
            <div>
              <h1 className="font-['Poppins',sans-serif] text-sm sm:text-base font-bold text-[#1F4E79] leading-tight">
                The Islamia University of Bahawalpur
              </h1>
              <p className="text-xs text-slate-500">
                Hostel Management System (HMS)
              </p>
            </div>
          </div>

          <Link
            to="/register"
            className="text-xs sm:text-sm font-semibold text-[#2E75B6] hover:text-[#1F4E79]"
          >
            Apply / Register &rarr;
          </Link>
        </div>
      </header>

      {/* Split Layout */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-5xl bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden grid grid-cols-1 lg:grid-cols-12">
          {/* Left Panel */}
          <aside className="hidden lg:flex lg:col-span-5 bg-linear-to-b from-[#1F4E79] to-[#2E75B6] text-white p-8 flex-col justify-between">
            <div>
              <span className="inline-block rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-blue-100">
                IUB Hostel Portal
              </span>
              <h2 className="mt-4 font-['Poppins',sans-serif] text-2xl font-bold leading-snug">
                Hostel Management System
              </h2>
              <p className="mt-2.5 text-sm text-blue-100 leading-relaxed">
                Sign in with your university or registered account to access your
                role-assigned hostel workspace.
              </p>
            </div>

            <p className="text-xs text-blue-100/90">
              Access permissions are automatically verified by the server upon login.
            </p>
          </aside>

          {/* Right Form Panel */}
          <section className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-center">
            <div className="max-w-md w-full mx-auto">
              <h2 className="font-['Poppins',sans-serif] text-2xl font-bold text-[#1F4E79]">
                Welcome Back
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Sign in to access your Hostel Management account
              </p>

              {serverError && (
                <div
                  role="alert"
                  className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs sm:text-sm text-[#E74C3C] font-medium"
                >
                  {serverError}
                </div>
              )}

              <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
                <div>
                  <label
                    htmlFor="email"
                    className="block text-sm font-semibold text-slate-700 mb-1.5"
                  >
                    Email Address <span className="text-[#E74C3C]">*</span>
                  </label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder="Enter your email address"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (errors.email) {
                        setErrors((prev) => ({
                          ...prev,
                          email: validateField("email", e.target.value),
                        }));
                      }
                    }}
                    onBlur={handleBlur}
                    className={inputClass("email")}
                  />
                  {errors.email && (
                    <p className="mt-1 text-xs font-medium text-[#E74C3C]">
                      {errors.email}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="password"
                    className="block text-sm font-semibold text-slate-700 mb-1.5"
                  >
                    Password <span className="text-[#E74C3C]">*</span>
                  </label>
                  <div className="relative">
                    <input
                      id="password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (errors.password) {
                          setErrors((prev) => ({
                            ...prev,
                            password: validateField("password", e.target.value),
                          }));
                        }
                      }}
                      onBlur={handleBlur}
                      className={`${inputClass("password")} pr-14`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-[#2E75B6] hover:text-[#1F4E79]"
                    >
                      {showPassword ? "Hide" : "Show"}
                    </button>
                  </div>
                  {errors.password && (
                    <p className="mt-1 text-xs font-medium text-[#E74C3C]">
                      {errors.password}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2 text-xs sm:text-sm pt-0.5">
                  <label className="inline-flex items-center gap-2 text-slate-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 text-[#1F4E79] focus:ring-[#2E75B6]"
                    />
                    <span>Remember me</span>
                  </label>

                  <Link
                    to="/password-reset"
                    className="font-semibold text-[#2E75B6] hover:text-[#1F4E79]"
                  >
                    Forgot Password?
                  </Link>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="mt-2 w-full rounded-lg bg-[#1F4E79] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#2E75B6] disabled:opacity-60 transition cursor-pointer"
                >
                  {isSubmitting ? "Signing In..." : "Sign In ->"}
                </button>
              </form>

              <p className="mt-6 text-center text-xs sm:text-sm text-slate-500">
                New resident student?{" "}
                <Link
                  to="/register"
                  className="font-semibold text-[#2E75B6] hover:text-[#1F4E79]"
                >
                  Apply / Register Now &rarr;
                </Link>
              </p>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
};

export default Login;