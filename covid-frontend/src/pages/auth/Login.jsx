import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  loginUser,
  verifyOtp,
  verifyTotp,
} from "../../services/authService.js";
import { storeLoginResponse } from "../../services/authStorage.js";
import { startOAuthLogin } from "../../services/oauthService.js";
import { ToastContainer, toast } from "react-toastify";
import api from "../../services/api.js";

const Login = () => {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  const [otp, setOtp] = useState("");
  const [mfaToken, setMfaToken] = useState("");
  const [nextStep, setNextStep] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [oauthError, setOauthError] = useState("");

  // MFA setup state
  const [showMfaPopup, setShowMfaPopup] = useState(false);
  const [mfaSetup, setMfaSetup] = useState(null);
  const [mfaSetupCode, setMfaSetupCode] = useState("");
  const [isMfaSettingUp, setIsMfaSettingUp] = useState(false);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setIsSubmitting(true);
    setOauthError("");

    try {
      const response = await loginUser(formData);

      setMfaToken(response.mfaToken);
      setNextStep(response.nextStep);

      if (response.nextStep === "EMAIL_OTP_REQUIRED") {
        toast.success("Verification code sent to your email.");
      } else if (response.nextStep === "TOTP_REQUIRED") {
        toast.success("Enter the code from Google Authenticator.");
      }
    } catch (error) {
      console.error("Login failed:", error.response?.data || error.message);

      toast.error(
        error.response?.data?.message || "Login failed. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();

    setIsSubmitting(true);

    try {
      const loginResponse = await verifyOtp({
        email: formData.email,
        otp,
        mfaToken,
      });

      // Store JWT first because /mfa/setup requires authentication.
      storeLoginResponse(loginResponse);

      toast.success("Email verified successfully!");

      // Show optional MFA setup popup.
      setShowMfaPopup(true);
    } catch (error) {
      console.error(
        "OTP verification failed:",
        error.response?.data || error.message,
      );

      toast.error(
        error.response?.data?.message ||
          "Invalid or expired verification code.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyTotp = async (e) => {
    e.preventDefault();

    setIsSubmitting(true);

    try {
      const loginResponse = await verifyTotp({
        mfaToken,
        code: otp,
      });

      storeLoginResponse(loginResponse);

      toast.success("Login successful!");

      navigate("/", { replace: true });
    } catch (error) {
      console.error(
        "Authenticator verification failed:",
        error.response?.data || error.message,
      );

      toast.error(
        error.response?.data?.message || "Invalid authentication code.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSetupMfa = async () => {
    setIsMfaSettingUp(true);

    try {
      const response = await api.post("/mfa/setup");

      setMfaSetup(response.data);

      toast.success("Scan the QR code with Google Authenticator.");
    } catch (error) {
      console.error("MFA setup failed:", error.response?.data || error.message);

      toast.error(
        error.response?.data?.message || "Unable to start MFA setup.",
      );
    } finally {
      setIsMfaSettingUp(false);
    }
  };

  const handleVerifyMfaSetup = async (e) => {
    e.preventDefault();

    setIsMfaSettingUp(true);

    try {
      await api.post("/mfa/verify", {
        code: Number(mfaSetupCode),
      });

      toast.success("Google Authenticator enabled successfully!");

      setShowMfaPopup(false);
      setMfaSetup(null);
      setMfaSetupCode("");

      navigate("/", { replace: true });
    } catch (error) {
      console.error(
        "MFA verification failed:",
        error.response?.data || error.message,
      );

      toast.error(
        error.response?.data?.message || "Invalid authentication code.",
      );
    } finally {
      setIsMfaSettingUp(false);
    }
  };

  const handleSkipMfa = () => {
    setShowMfaPopup(false);
    setMfaSetup(null);
    setMfaSetupCode("");

    navigate("/", { replace: true });
  };

  const handleOAuthLogin = async (provider) => {
    setIsSubmitting(true);
    setOauthError("");

    try {
      const loginResponse = await startOAuthLogin(provider);

      storeLoginResponse(loginResponse);

      navigate("/", { replace: true });
    } catch (error) {
      setOauthError(error.message || "OAuth sign-in failed. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBackToLogin = () => {
    setNextStep("");
    setMfaToken("");
    setOtp("");
  };

  const isOtpStep = nextStep === "EMAIL_OTP_REQUIRED";
  const isTotpStep = nextStep === "TOTP_REQUIRED";
  const isVerificationStep = isOtpStep || isTotpStep;

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <ToastContainer />

        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-2xl font-semibold text-gray-900">
            {isVerificationStep
              ? isOtpStep
                ? "Verify your email"
                : "Verify your identity"
              : "Welcome back"}
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            {isVerificationStep
              ? isOtpStep
                ? `Enter the verification code sent to ${formData.email}`
                : "Enter the 6-digit code from Google Authenticator"
              : "Sign in to access the COVID-19 dashboard"}
          </p>
        </div>

        {/* Login Card */}
        <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm">
          {!isVerificationStep ? (
            <>
              {/* OAuth Buttons */}
              <div className="space-y-3">
                {/* Google */}
                <button
                  type="button"
                  onClick={() => handleOAuthLogin("google")}
                  disabled={isSubmitting}
                  className="w-full flex items-center justify-center gap-3 rounded-md border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
                >
                  <span className="font-semibold text-base">
                    <img
                      src="https://img.icons8.com/?size=100&id=17950&format=png"
                      alt=""
                      className="h-4"
                    />
                  </span>
                  Continue with Google
                </button>

                {/* GitHub */}
                <button
                  type="button"
                  onClick={() => handleOAuthLogin("github")}
                  disabled={isSubmitting}
                  className="w-full flex items-center justify-center gap-3 rounded-md border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
                >
                  <span className="font-semibold text-base">
                    <img
                      src="https://img.icons8.com/?size=100&id=12599&format=png"
                      alt=""
                      className="h-5"
                    />
                  </span>
                  Continue with GitHub
                </button>
              </div>

              {oauthError && (
                <p className="mt-3 text-sm text-red-600" role="alert">
                  {oauthError}
                </p>
              )}

              {/* Divider */}
              <div className="flex items-center my-6">
                <div className="flex-1 border-t border-gray-200"></div>

                <span className="px-3 text-xs text-gray-400">OR</span>

                <div className="flex-1 border-t border-gray-200"></div>
              </div>

              {/* Login Form */}
              <form onSubmit={handleSubmit} className="space-y-5">
                {/* Email */}
                <div>
                  <label
                    htmlFor="email"
                    className="block text-sm font-medium text-gray-700 mb-1.5"
                  >
                    Email address
                  </label>

                  <input
                    id="email"
                    name="email"
                    type="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="you@example.com"
                    required
                    className="w-full rounded-md border border-gray-300 px-3 py-2.5 text-sm text-gray-900 outline-none transition focus:border-gray-500 focus:ring-1 focus:ring-gray-500"
                  />
                </div>

                {/* Password */}
                <div>
                  <label
                    htmlFor="password"
                    className="block text-sm font-medium text-gray-700 mb-1.5"
                  >
                    Password
                  </label>

                  <input
                    id="password"
                    name="password"
                    type="password"
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="Enter your password"
                    required
                    className="w-full rounded-md border border-gray-300 px-3 py-2.5 text-sm text-gray-900 outline-none transition focus:border-gray-500 focus:ring-1 focus:ring-gray-500"
                  />
                </div>

                <div className="text-right">
                  <Link
                    to="/forgot-password"
                    className="text-sm font-medium text-gray-600 hover:text-gray-900 hover:underline"
                  >
                    Forgot password?
                  </Link>
                </div>

                {/* Submit */}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full rounded-md bg-gray-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-gray-400 focus:ring-offset-2 disabled:opacity-50"
                >
                  {isSubmitting ? "Signing in..." : "Sign in"}
                </button>
              </form>
            </>
          ) : (
            /* Verification */
            <form
              onSubmit={isOtpStep ? handleVerifyOtp : handleVerifyTotp}
              className="space-y-5"
            >
              <div>
                <label
                  htmlFor="otp"
                  className="block text-sm font-medium text-gray-700 mb-1.5"
                >
                  {isOtpStep ? "Email verification code" : "Authenticator code"}
                </label>

                <input
                  id="otp"
                  name="otp"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  value={otp}
                  onChange={(e) =>
                    setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                  placeholder="Enter 6-digit code"
                  maxLength={6}
                  pattern="[0-9]{6}"
                  required
                  className="w-full rounded-md border border-gray-300 px-3 py-2.5 text-sm text-gray-900 outline-none transition focus:border-gray-500 focus:ring-1 focus:ring-gray-500"
                />

                <p className="mt-1.5 text-xs text-gray-500">
                  {isOtpStep
                    ? "Check your email for the verification code."
                    : "Open Google Authenticator and enter the current code."}
                </p>
              </div>

              <button
                type="submit"
                disabled={isSubmitting || otp.length !== 6}
                className="w-full rounded-md bg-gray-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-gray-400 focus:ring-offset-2 disabled:opacity-50"
              >
                {isSubmitting ? "Verifying..." : "Verify and sign in"}
              </button>

              <button
                type="button"
                onClick={handleBackToLogin}
                disabled={isSubmitting}
                className="w-full text-sm font-medium text-gray-500 hover:text-gray-900"
              >
                Back to login
              </button>
            </form>
          )}

          {/* Signup */}
          <p className="mt-6 text-center text-sm text-gray-500">
            Don't have an account?{" "}
            <Link
              to="/signup"
              className="font-medium text-gray-900 hover:underline"
            >
              Create account
            </Link>
          </p>
        </div>

        <p className="mt-6 text-center text-xs text-gray-400">
          COVID-19 Dashboard
        </p>

        {/* MFA Setup Popup */}
        {showMfaPopup && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
            <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl">
              {!mfaSetup ? (
                <>
                  <h2 className="text-xl font-semibold text-gray-900">
                    Secure your account
                  </h2>

                  <p className="mt-2 text-sm text-gray-500">
                    Add Google Authenticator for an extra layer of security on
                    your account.
                  </p>

                  <div className="mt-6 flex gap-3">
                    <button
                      type="button"
                      onClick={handleSetupMfa}
                      disabled={isMfaSettingUp}
                      className="flex-1 rounded-md bg-gray-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-gray-800 disabled:opacity-50"
                    >
                      {isMfaSettingUp ? "Setting up..." : "Set up MFA"}
                    </button>

                    <button
                      type="button"
                      onClick={handleSkipMfa}
                      disabled={isMfaSettingUp}
                      className="flex-1 rounded-md border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
                    >
                      Not now
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <h2 className="text-xl font-semibold text-gray-900">
                    Set up Google Authenticator
                  </h2>

                  <p className="mt-2 text-sm text-gray-500">
                    Scan this QR code using Google Authenticator, then enter the
                    6-digit code shown in the app.
                  </p>

                  <div className="mt-5 flex justify-center">
                    <img
                      src={`data:image/png;base64,${mfaSetup.qrCode}`}
                      alt="Google Authenticator QR code"
                      className="h-52 w-52 border border-gray-200 rounded-md p-2"
                    />
                  </div>

                  <p className="mt-4 text-center text-xs text-gray-500">
                    If you cannot scan the QR code, use this secret key:
                  </p>

                  <p className="mt-1 break-all text-center text-sm font-medium text-gray-900">
                    {mfaSetup.secret}
                  </p>

                  <form
                    onSubmit={handleVerifyMfaSetup}
                    className="mt-5 space-y-4"
                  >
                    <input
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      value={mfaSetupCode}
                      onChange={(e) =>
                        setMfaSetupCode(
                          e.target.value.replace(/\D/g, "").slice(0, 6),
                        )
                      }
                      placeholder="Enter 6-digit code"
                      maxLength={6}
                      pattern="[0-9]{6}"
                      required
                      className="w-full rounded-md border border-gray-300 px-3 py-2.5 text-center text-sm tracking-widest text-gray-900 outline-none transition focus:border-gray-500 focus:ring-1 focus:ring-gray-500"
                    />

                    <button
                      type="submit"
                      disabled={isMfaSettingUp || mfaSetupCode.length !== 6}
                      className="w-full rounded-md bg-gray-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-gray-800 disabled:opacity-50"
                    >
                      {isMfaSettingUp
                        ? "Enabling..."
                        : "Enable Google Authenticator"}
                    </button>

                    <button
                      type="button"
                      onClick={handleSkipMfa}
                      disabled={isMfaSettingUp}
                      className="w-full text-sm font-medium text-gray-500 hover:text-gray-900"
                    >
                      Skip for now
                    </button>
                  </form>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Login;
