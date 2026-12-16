import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { registerStudent } from "../services/studentService.js";

const INITIAL_FORM_DATA = {
  email: "",
  password: "",
  full_name: "",
  student_id_no: "",
  gender: "",
  contact: "",
  emergency_contact_name: "",
  emergency_contact_phone: "",
};

const Register = () => {
  const navigate = useNavigate();

  const [formData, setFormData] = useState(INITIAL_FORM_DATA);
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [agreedToTerms, setAgreedToTerms] = useState(false);

  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validateField = (name, value, currentForm = formData) => {
    const trimmed = typeof value === "string" ? value.trim() : value;

    switch (name) {
      case "email": {
        if (!trimmed) return "Email address is required.";
        if (trimmed.length > 255) return "Email cannot exceed 255 characters.";
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
          return "Enter a valid email address.";
        }
        return "";
      }
      case "password": {
        if (!value) return "Password is required.";
        if (value.length < 8) return "Password must be at least 8 characters.";
        return "";
      }
      case "confirmPassword": {
        if (!value) return "Please confirm your password.";
        if (value !== currentForm.password) return "Passwords do not match.";
        return "";
      }
      case "full_name": {
        if (!trimmed) return "Full name is required.";
        if (trimmed.length < 2 || trimmed.length > 100) {
          return "Full name must be between 2 and 100 characters.";
        }
        if (!/^[A-Za-z\s]+$/.test(trimmed)) {
          return "Only alphabetic characters and spaces are allowed.";
        }
        return "";
      }
      case "student_id_no": {
        if (!trimmed) return "Student ID number is required.";
        if (trimmed.length > 50) return "Student ID cannot exceed 50 characters.";
        return "";
      }
      case "gender": {
        if (!["male", "female", "other"].includes(trimmed)) {
          return "Please select a valid gender.";
        }
        return "";
      }
      case "contact": {
        if (!trimmed) return "Contact phone number is required.";
        if (!/^\+?\d{10,15}$/.test(trimmed)) {
          return "Enter a valid phone number (10–15 digits).";
        }
        return "";
      }
      case "emergency_contact_name": {
        if (!trimmed) return "Emergency contact name is required.";
        if (trimmed.length > 150) {
          return "Cannot exceed 150 characters.";
        }
        if (!/^[A-Za-z\s]+$/.test(trimmed)) {
          return "Only alphabetic characters and spaces are allowed.";
        }
        return "";
      }
      case "emergency_contact_phone": {
        if (!trimmed) return "Emergency contact phone is required.";
        if (!/^\+?\d{10,15}$/.test(trimmed)) {
          return "Enter a valid phone number (10–15 digits).";
        }
        return "";
      }
      default:
        return "";
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    const updated = { ...formData, [name]: value };
    setFormData(updated);

    if (errors[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: validateField(name, value, updated),
      }));
    }

    if (name === "password" && errors.confirmPassword) {
      setErrors((prev) => ({
        ...prev,
        confirmPassword: validateField("confirmPassword", confirmPassword, updated),
      }));
    }
  };

  const handleConfirmPasswordChange = (e) => {
    const value = e.target.value;
    setConfirmPassword(value);

    if (errors.confirmPassword) {
      setErrors((prev) => ({
        ...prev,
        confirmPassword: validateField("confirmPassword", value, formData),
      }));
    }
  };

  const handleBlur = (e) => {
    const { name, value } = e.target;
    setErrors((prev) => ({
      ...prev,
      [name]: validateField(name, value, formData),
    }));
  };

  const validateAll = () => {
    const newErrors = {};
    Object.keys(INITIAL_FORM_DATA).forEach((key) => {
      const msg = validateField(key, formData[key], formData);
      if (msg) newErrors[key] = msg;
    });

    const confirmMsg = validateField("confirmPassword", confirmPassword, formData);
    if (confirmMsg) newErrors.confirmPassword = confirmMsg;

    if (!agreedToTerms) {
      newErrors.terms = "You must certify and agree to the hostel rules.";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError("");
    setSuccessMessage("");

    if (!validateAll()) return;

    const payload = {
      email: formData.email.trim(),
      password: formData.password,
      full_name: formData.full_name.trim(),
      student_id_no: formData.student_id_no.trim(),
      gender: formData.gender,
      contact: formData.contact.trim(),
      emergency_contact_name: formData.emergency_contact_name.trim(),
      emergency_contact_phone: formData.emergency_contact_phone.trim(),
    };

    try {
      setIsSubmitting(true);
      await registerStudent(payload);
      setSuccessMessage(
        "Application submitted! Your account is pending Warden/Admin approval. Redirecting to login..."
      );
      setFormData(INITIAL_FORM_DATA);
      setConfirmPassword("");
      setAgreedToTerms(false);

      setTimeout(() => {
        navigate("/login");
      }, 2500);
    } catch (err) {
      const apiMsg =
        err.response?.data?.message ||
        err.response?.data?.error ||
        "Registration failed. Please check your details and try again.";
      setServerError(apiMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputClass = (fieldName) =>
    `w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 transition focus:outline-none focus:ring-2 ${
      errors[fieldName]
        ? "border-[#E74C3C] focus:border-[#E74C3C] focus:ring-[#E74C3C]/15"
        : "border-slate-300 focus:border-[#2E75B6] focus:ring-[#2E75B6]/20"
    }`;

  return (
    <div className="min-h-screen bg-[#F5F7FA] text-slate-800 font-['Inter',sans-serif] flex flex-col">
      {/* Top Header */}
      <header className="bg-white border-b border-slate-200 px-4 sm:px-8 py-3.5 shadow-sm">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-lg bg-[#1F4E79] text-white flex flex-col items-center justify-center shrink-0 shadow-xs">
              <span className="font-['Poppins',sans-serif] font-bold text-sm tracking-wide">
                IUB
              </span>
              <span className="text-[9px] uppercase tracking-wider text-blue-200 leading-none">
                HMS
              </span>
            </div>
            <div>
              <h1 className="font-['Poppins',sans-serif] text-sm sm:text-base font-bold text-[#1F4E79] leading-tight">
                The Islamia University of Bahawalpur
              </h1>
              <p className="text-xs text-slate-500">
                Hostel Management System (HMS) | Student Registration Portal
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-sm">
            <span className="hidden sm:inline text-slate-500">Already registered?</span>
            <Link
              to="/login"
              className="font-semibold text-[#2E75B6] hover:text-[#1F4E79] transition"
            >
              Sign In &rarr;
            </Link>
          </div>
        </div>
      </header>

      {/* Main Form Container */}
      <main className="flex-1 w-full max-w-5xl mx-auto px-4 py-6 sm:py-10">
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          {/* Header */}
          <div className="px-6 sm:px-8 pt-6 sm:pt-8 pb-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h2 className="font-['Poppins',sans-serif] text-xl sm:text-2xl font-bold text-[#1F4E79]">
                Student Hostel Registration Application
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                Complete all fields below to apply for hostel accommodation. Your application will be submitted for Warden/Admin review and approval.
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} noValidate className="p-6 sm:p-8 space-y-7">
            {serverError && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-[#E74C3C] font-medium"
              >
                {serverError}
              </div>
            )}

            {successMessage && (
              <div
                role="status"
                className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-[#27AE60] font-medium"
              >
                {successMessage}
              </div>
            )}

            {/* SECTION 1: Account Credentials */}
            <section className="space-y-4">
              <h3 className="text-sm font-bold uppercase tracking-wider text-[#1F4E79] pb-1.5 border-b border-slate-200">
                SECTION 1: Account Credentials
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="md:col-span-2">
                  <label htmlFor="email" className="block text-sm font-semibold text-slate-700 mb-1.5">
                    Email Address <span className="text-[#E74C3C]">* Required</span>
                  </label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    maxLength={255}
                    placeholder="bilal.ahmed@student.iub.edu.pk"
                    value={formData.email}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    className={inputClass("email")}
                    required
                  />
                  {errors.email && (
                    <p className="mt-1 text-xs font-medium text-[#E74C3C]">{errors.email}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="password" className="block text-sm font-semibold text-slate-700 mb-1.5">
                    Password <span className="text-[#E74C3C]">* Required</span>
                  </label>
                  <div className="relative">
                    <input
                      id="password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      placeholder="••••••••"
                      value={formData.password}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      className={`${inputClass("password")} pr-14`}
                      required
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
                    <p className="mt-1 text-xs font-medium text-[#E74C3C]">{errors.password}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="confirmPassword" className="block text-sm font-semibold text-slate-700 mb-1.5">
                    Confirm Password <span className="text-[#E74C3C]">* Required</span>
                  </label>
                  <input
                    id="confirmPassword"
                    name="confirmPassword"
                    type={showPassword ? "text" : "password"}
                    placeholder="••••••••"
                    value={confirmPassword}
                    onChange={handleConfirmPasswordChange}
                    onBlur={(e) =>
                      setErrors((prev) => ({
                        ...prev,
                        confirmPassword: validateField("confirmPassword", e.target.value, formData),
                      }))
                    }
                    className={inputClass("confirmPassword")}
                    required
                  />
                  {errors.confirmPassword && (
                    <p className="mt-1 text-xs font-medium text-[#E74C3C]">
                      {errors.confirmPassword}
                    </p>
                  )}
                </div>
              </div>
            </section>

            {/* SECTION 2: Student Information */}
            <section className="space-y-4">
              <h3 className="text-sm font-bold uppercase tracking-wider text-[#1F4E79] pb-1.5 border-b border-slate-200">
                SECTION 2: Student Information
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label htmlFor="full_name" className="block text-sm font-semibold text-slate-700 mb-1.5">
                    Full Name <span className="text-[#E74C3C]">* Required</span>
                  </label>
                  <input
                    id="full_name"
                    name="full_name"
                    type="text"
                    maxLength={100}
                    placeholder="Muhammad Bilal Ahmed"
                    value={formData.full_name}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    className={inputClass("full_name")}
                    required
                  />
                  {errors.full_name && (
                    <p className="mt-1 text-xs font-medium text-[#E74C3C]">{errors.full_name}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="student_id_no" className="block text-sm font-semibold text-slate-700 mb-1.5">
                    Student ID No <span className="text-[#E74C3C]">* Required</span>
                  </label>
                  <input
                    id="student_id_no"
                    name="student_id_no"
                    type="text"
                    maxLength={50}
                    placeholder="2024-CS-82"
                    value={formData.student_id_no}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    className={inputClass("student_id_no")}
                    required
                  />
                  {errors.student_id_no && (
                    <p className="mt-1 text-xs font-medium text-[#E74C3C]">{errors.student_id_no}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="gender" className="block text-sm font-semibold text-slate-700 mb-1.5">
                    Gender <span className="text-[#E74C3C]">* Required</span>
                  </label>
                  <select
                    id="gender"
                    name="gender"
                    value={formData.gender}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    className={inputClass("gender")}
                    required
                  >
                    <option value="">Select Gender</option>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                  </select>
                  {errors.gender && (
                    <p className="mt-1 text-xs font-medium text-[#E74C3C]">{errors.gender}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="contact" className="block text-sm font-semibold text-slate-700 mb-1.5">
                    Contact Phone <span className="text-[#E74C3C]">* Required</span>
                  </label>
                  <input
                    id="contact"
                    name="contact"
                    type="tel"
                    maxLength={15}
                    placeholder="+92 300 1234567"
                    value={formData.contact}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    className={inputClass("contact")}
                    required
                  />
                  {errors.contact && (
                    <p className="mt-1 text-xs font-medium text-[#E74C3C]">{errors.contact}</p>
                  )}
                </div>
              </div>
            </section>

            {/* SECTION 3: Emergency Contact Information */}
            <section className="space-y-4">
              <h3 className="text-sm font-bold uppercase tracking-wider text-[#1F4E79] pb-1.5 border-b border-slate-200">
                SECTION 3: Emergency Contact Information
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label htmlFor="emergency_contact_name" className="block text-sm font-semibold text-slate-700 mb-1.5">
                    Emergency Contact Name <span className="text-[#E74C3C]">* Required</span>
                  </label>
                  <input
                    id="emergency_contact_name"
                    name="emergency_contact_name"
                    type="text"
                    maxLength={150}
                    placeholder="Muhammad Jamil Ahmed"
                    value={formData.emergency_contact_name}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    className={inputClass("emergency_contact_name")}
                    required
                  />
                  {errors.emergency_contact_name && (
                    <p className="mt-1 text-xs font-medium text-[#E74C3C]">
                      {errors.emergency_contact_name}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="emergency_contact_phone" className="block text-sm font-semibold text-slate-700 mb-1.5">
                    Emergency Contact Phone <span className="text-[#E74C3C]">* Required</span>
                  </label>
                  <input
                    id="emergency_contact_phone"
                    name="emergency_contact_phone"
                    type="tel"
                    maxLength={15}
                    placeholder="+92 321 7654321"
                    value={formData.emergency_contact_phone}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    className={inputClass("emergency_contact_phone")}
                    required
                  />
                  {errors.emergency_contact_phone && (
                    <p className="mt-1 text-xs font-medium text-[#E74C3C]">
                      {errors.emergency_contact_phone}
                    </p>
                  )}
                </div>
              </div>
            </section>

            {/* Terms Consent & Buttons */}
            <div className="pt-2 border-t border-slate-100">
              <label className="flex items-start gap-2.5 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={agreedToTerms}
                  onChange={(e) => {
                    setAgreedToTerms(e.target.checked);
                    if (e.target.checked && errors.terms) {
                      setErrors((prev) => ({ ...prev, terms: "" }));
                    }
                  }}
                  className="mt-1 h-4 w-4 rounded border-slate-300 text-[#1F4E79] focus:ring-[#2E75B6]"
                />
                <span>
                  I certify that all submitted information is accurate and agree to abide by the university hostel rules and regulations.
                </span>
              </label>
              {errors.terms && (
                <p className="mt-1 text-xs font-medium text-[#E74C3C]">{errors.terms}</p>
              )}
            </div>

            <div className="flex flex-col-reverse sm:flex-row justify-end gap-3 pt-5 border-t border-slate-200">
              <button
                type="button"
                onClick={() => navigate("/login")}
                disabled={isSubmitting}
                className="w-full sm:w-auto rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60 transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full sm:w-auto rounded-lg bg-[#1F4E79] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#2E75B6] disabled:opacity-60 transition flex items-center justify-center gap-1.5"
              >
                {isSubmitting ? (
                  <span>Submitting...</span>
                ) : (
                  <>
                    <span>Submit Registration Application</span>
                    <svg
                      className="w-4 h-4"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M14 5l7 7m0 0l-7 7m7-7H3"
                      />
                    </svg>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
};

export default Register;