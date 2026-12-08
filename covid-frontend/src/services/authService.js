import api from "./api.js"

const registerUser=async (userData)=>{
    const response=await api.post(`/api/auth/register`,userData)
    return response.data;
}
const loginUser = async(userData) => {
    const response = await api.post(`/api/auth/login`, userData);
    return response.data;
}
const verifyOtp = async (otpData) => {
    const response = await api.post(`/api/auth/verify-otp`, otpData);
    return response.data;
}
const requestPasswordReset = async (email) => {
    const response = await api.post(`/api/auth/forgot-password`, { email });
    return response.data;
}
const resetPassword = async (resetData) => {
    const response = await api.post(`/api/auth/reset-password`, resetData);
    return response.data;
}
const logoutUser = async (refreshToken) => {
    const response = await api.post(`/api/auth/logout`, { refreshToken });
    return response.data;
}
const verifyTotp = async (totpData) => {
    const response = await api.post(`/api/auth/verify-totp`, totpData);
    return response.data;
}
export {registerUser,loginUser,verifyOtp,requestPasswordReset,resetPassword,logoutUser,verifyTotp};