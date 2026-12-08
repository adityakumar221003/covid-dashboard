import { useState } from "react";
import { Link } from "react-router-dom";
import { requestPasswordReset, resetPassword } from "../../services/authService.js";

const getErrorMessage = (error) => {
    const responseMessage = error.response?.data?.message;
    return typeof responseMessage === "string"
        ? responseMessage
        : error.message || "Something went wrong. Please try again.";
};

const ForgotPassword = () => {
    const [email, setEmail] = useState("");
    const [otp, setOtp] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [codeRequested, setCodeRequested] = useState(false);
    const [passwordReset, setPasswordReset] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");
    const [statusMessage, setStatusMessage] = useState("");

    const handleRequestCode = async (event) => {
        event.preventDefault();
        setIsSubmitting(true);
        setErrorMessage("");
        try {
            const message = await requestPasswordReset(email);
            setCodeRequested(true);
            setStatusMessage(message);
        } catch (error) {
            setErrorMessage(getErrorMessage(error));
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleResetPassword = async (event) => {
        event.preventDefault();
        setIsSubmitting(true);
        setErrorMessage("");
        setStatusMessage("");
        try {
            await resetPassword({ email, otp, newPassword });
            setPasswordReset(true);
            setStatusMessage("Your password has been reset. You can now sign in.");
        } catch (error) {
            setErrorMessage(getErrorMessage(error));
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
            <div className="w-full max-w-md">
                <div className="text-center mb-8">
                    <h1 className="text-2xl font-semibold text-gray-900">Reset your password</h1>
                    <p className="mt-2 text-sm text-gray-500">
                        {passwordReset
                            ? "Your account is ready to use again."
                            : "We will email you a one-time code to verify your request."}
                    </p>
                </div>

                <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm">
                    {passwordReset ? (
                        <Link
                            to="/login"
                            className="block w-full rounded-md bg-gray-900 px-4 py-2.5 text-center text-sm font-medium text-white transition hover:bg-gray-800"
                        >
                            Back to sign in
                        </Link>
                    ) : codeRequested ? (
                        <form onSubmit={handleResetPassword} className="space-y-5">
                            <p className="text-sm text-gray-600">
                                If an account exists for {email}, a reset code has been sent. The code expires in 5 minutes.
                            </p>
                            <div>
                                <label htmlFor="otp" className="block text-sm font-medium text-gray-700 mb-1.5">
                                    6-digit email code
                                </label>
                                <input
                                    id="otp"
                                    type="text"
                                    inputMode="numeric"
                                    autoComplete="one-time-code"
                                    pattern="[0-9]{6}"
                                    maxLength={6}
                                    value={otp}
                                    onChange={(event) => setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))}
                                    required
                                    className="w-full rounded-md border border-gray-300 px-3 py-2.5 text-sm text-gray-900 outline-none focus:border-gray-500 focus:ring-1 focus:ring-gray-500"
                                />
                            </div>
                            <div>
                                <label htmlFor="newPassword" className="block text-sm font-medium text-gray-700 mb-1.5">
                                    New password
                                </label>
                                <input
                                    id="newPassword"
                                    type="password"
                                    autoComplete="new-password"
                                    minLength={8}
                                    maxLength={100}
                                    value={newPassword}
                                    onChange={(event) => setNewPassword(event.target.value)}
                                    required
                                    className="w-full rounded-md border border-gray-300 px-3 py-2.5 text-sm text-gray-900 outline-none focus:border-gray-500 focus:ring-1 focus:ring-gray-500"
                                />
                            </div>
                            <button
                                type="submit"
                                disabled={isSubmitting || otp.length !== 6}
                                className="w-full rounded-md bg-gray-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {isSubmitting ? "Resetting password..." : "Reset password"}
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setCodeRequested(false);
                                    setOtp("");
                                    setNewPassword("");
                                    setErrorMessage("");
                                    setStatusMessage("");
                                }}
                                className="w-full text-sm font-medium text-gray-600 hover:text-gray-900"
                            >
                                Use a different email
                            </button>
                        </form>
                    ) : (
                        <form onSubmit={handleRequestCode} className="space-y-5">
                            <div>
                                <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1.5">
                                    Email address
                                </label>
                                <input
                                    id="email"
                                    type="email"
                                    autoComplete="email"
                                    value={email}
                                    onChange={(event) => setEmail(event.target.value)}
                                    placeholder="you@example.com"
                                    required
                                    className="w-full rounded-md border border-gray-300 px-3 py-2.5 text-sm text-gray-900 outline-none focus:border-gray-500 focus:ring-1 focus:ring-gray-500"
                                />
                            </div>
                            <button
                                type="submit"
                                disabled={isSubmitting}
                                className="w-full rounded-md bg-gray-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {isSubmitting ? "Sending code..." : "Send reset code"}
                            </button>
                        </form>
                    )}

                    {statusMessage && (
                        <p className="mt-4 text-sm text-green-700" role="status">{statusMessage}</p>
                    )}
                    {errorMessage && (
                        <p className="mt-4 text-sm text-red-600" role="alert">{errorMessage}</p>
                    )}
                    {!passwordReset && (
                        <p className="mt-6 text-center text-sm text-gray-500">
                            Remembered your password?{" "}
                            <Link to="/login" className="font-medium text-gray-900 hover:underline">
                                Sign in
                            </Link>
                        </p>
                    )}
                </div>
            </div>
        </div>
    );
};

export default ForgotPassword;
