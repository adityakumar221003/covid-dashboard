import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  clearLoginResponse,
  getLoginResponse,
} from "../../services/authStorage.js";
import { logoutUser } from "../../services/authService.js";
import { ToastContainer, toast } from "react-toastify";

const Header = ({ sidebarOpen, onMenuClick }) => {
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const navigate = useNavigate();

  const handleLogout = async () => {
    const loginResponse = getLoginResponse();
    if (!loginResponse?.refreshToken) {
      clearLoginResponse();
      navigate("/login", { replace: true });
      return;
    }

    setIsLoggingOut(true);
    try {
      await logoutUser(loginResponse.refreshToken);
      clearLoginResponse();
      navigate("/login", { replace: true });
    } catch (error) {
      const message =
        error.response?.data?.message ||
          error.message ||
          "Unable to log out. Please try again.";
      console.log("Logout Error:", error);
      toast.error(message);
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <header className="h-16 w-[100%] bg-white border-b border-zinc-200 flex items-center justify-between px-6">
      {!sidebarOpen && (<>
        <button onClick={onMenuClick} className="text-2xl mr-4">
          ☰
        </button>
   
        </>
      )}

      <div className="flex justify-between w-full items-center">
        <div>
               {!sidebarOpen &&(
                <h1 className="text-xl font-bold mr-5 font-serif">
            
          🦠 COVID-19 Analytics
        </h1>
               )}
          {/* <input
            className="w-96 border border-zinc-300 rounded-lg px-4 py-1.5 text-sm text-zinc-400"
            placeholder=" 🔍  Search countries, regions..."
          /> */}
        </div>

        <div className="flex items-right gap-5 mr-2">
          {/* <span className="text-zinc-600">🔔</span> */}

          <div>
            <p className="text-sm font-medium">
              {getLoginResponse()?.userResponseDto?.name || "Guest"}
            </p>
            <p className="text-xs text-gray-500 bg-blue-100 px-2 py-0.5 rounded-md w-fit">
              {getLoginResponse()?.userResponseDto?.role}
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            
            disabled={isLoggingOut}
            className="rounded-md bg-red-600 px-2 py-1 font-sm text-white hover:bg-red-700 "
          >
            {isLoggingOut ? "Logging out..." : "Logout"}
          </button>
        </div>

      </div>
      <ToastContainer />
    </header>
  );
};

export default Header;
