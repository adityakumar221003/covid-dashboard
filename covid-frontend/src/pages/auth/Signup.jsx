import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {registerUser} from "../../services/authService.js"
import { storeLoginResponse } from "../../services/authStorage.js";
import { startOAuthLogin } from "../../services/oauthService.js";
import { ToastContainer, toast } from "react-toastify";
const Signup = () => {
    const navigate = useNavigate();
    const [oauthError, setOauthError] = useState("");
    const [isOAuthSubmitting, setIsOAuthSubmitting] = useState(false);
    const [formData, setFormData] = useState({
        name: "",
        email: "",
        password: "",
    });

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value,
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        console.log(formData);
        try {
            const data = await registerUser(formData);

            console.log("Registration successful:", data);
            toast.success("Registration successful! Please log in.");
            navigate("/login", { replace: true });
        } catch (error) {
        
        if (error.response?.status === 409) {
            console.warn("User already exists. Please log in.");
            alert("User already exists. Please log in.");
            navigate("/login", { replace: true });
            return;
        }

        console.error(
            "Registration failed:",
            error.response?.data || error.message
        );

        toast.error(
            error.response?.data?.message ||
            "Registration failed. Please try again."
        );
    }
    };

    const handleOAuthSignup = async (provider) => {
        setIsOAuthSubmitting(true);
        setOauthError("");
        try {
            const loginResponse = await startOAuthLogin(provider);
            storeLoginResponse(loginResponse);
            navigate("/", { replace: true });
        } catch (error) {
            setOauthError(error.message || "OAuth sign-in failed. Please try again.");
        } finally {
            setIsOAuthSubmitting(false);
        }
    };

    return (
        <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
            <div className="w-full max-w-md">
<ToastContainer/>
                {/* Header */}
                <div className="text-center mb-8">
                    <h1 className="text-2xl font-semibold text-gray-900">
                        Create your account
                    </h1>

                    <p className="mt-2 text-sm text-gray-500">
                        Sign up to access the COVID-19 dashboard
                    </p>
                </div>

                {/* Signup Card */}
                <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm">

                    {/* OAuth Buttons */}
                    <div className="space-y-3">

                        {/* Google */}
                        <button type="button"
                                onClick={() => handleOAuthSignup("google")}
                                disabled={isOAuthSubmitting}
                                className="w-full flex items-center justify-center gap-3 rounded-md border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50">
                            <span className="font-semibold text-base">
                                <img src={"https://img.icons8.com/?size=100&id=17950&format=png"} alt={""}
                                     className="h-4"/>
                            </span>
                            Continue with Google
                        </button>

                        {/* GitHub */}
                        <button
                            type="button"
                            onClick={() => handleOAuthSignup("github")}
                            disabled={isOAuthSubmitting}
                            className="w-full flex items-center justify-center gap-3 rounded-md border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
                        >
                            <span className="font-semibold text-base">
                                <img src={"https://img.icons8.com/?size=100&id=12599&format=png"} alt={""} className="h-5"/>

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

                        <span className="px-3 text-xs text-gray-400">
                            OR
                        </span>

                        <div className="flex-1 border-t border-gray-200"></div>
                    </div>

                    {/* Normal Signup */}
                    <form onSubmit={handleSubmit} className="space-y-5">

                        {/* Name */}
                        <div>
                            <label
                                htmlFor="name"
                                className="block text-sm font-medium text-gray-700 mb-1.5"
                            >
                                Full name
                            </label>

                            <input
                                id="name"
                                name="name"
                                type="text"
                                value={formData.name}
                                onChange={handleChange}
                                placeholder="Enter your name"
                                required
                                minLength={2}
                                maxLength={100}
                                className="w-full rounded-md border border-gray-300 px-3 py-2.5 text-sm text-gray-900 outline-none transition focus:border-gray-500 focus:ring-1 focus:ring-gray-500"
                            />
                        </div>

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
                                placeholder="Minimum 8 characters"
                                required
                                minLength={8}
                                maxLength={100}
                                className="w-full rounded-md border border-gray-300 px-3 py-2.5 text-sm text-gray-900 outline-none transition focus:border-gray-500 focus:ring-1 focus:ring-gray-500"
                            />

                            <p className="mt-1.5 text-xs text-gray-500">
                                Password must contain at least 8 characters.
                            </p>
                        </div>

                        {/* Submit */}
                        <button
                            type="submit"
                            className="w-full rounded-md bg-gray-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-gray-400 focus:ring-offset-2"
                        >
                            Create account
                        </button>
                    </form>

                    {/* Login */}
                    <p className="mt-6 text-center text-sm text-gray-500">
                        Already have an account?{" "}
                        <Link
                            to="/login"
                            className="font-medium text-gray-900 hover:underline"
                        >
                            Sign in
                        </Link>
                    </p>
                </div>

                <p className="mt-6 text-center text-xs text-gray-400">
                    COVID-19 Dashboard
                </p>
            </div>
        </div>
    );
};

export default Signup;
