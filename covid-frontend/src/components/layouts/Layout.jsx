import { useState } from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar";
import Header from "./Header";

const Layout = () => {
      const [sidebarOpen, setSidebarOpen] = useState(true);

  return (
    <div className="min-h-screen bg-gray-50">
      
 {sidebarOpen && (
        <Sidebar onClose={() => setSidebarOpen(false)} />
      )}{/* Right side */}
      <div className={sidebarOpen ? "ml-72" : "ml-0"}>

        {/* Header */}
        <Header
          sidebarOpen={sidebarOpen}
          onMenuClick={() => setSidebarOpen(true)}
        />
      <main className=" min-h-screen p-6">
        <Outlet />
      </main>

    </div>
    </div>
  );
};

export default Layout;