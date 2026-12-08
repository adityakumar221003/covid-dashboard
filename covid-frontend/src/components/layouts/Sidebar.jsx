import {NavLink} from "react-router-dom";
import {getLoginResponse} from "../../services/authStorage.js";
const menuItems=[
    {   name: "Dashboard", path: "/" },
  {   name: "Global Overview", path: "/global-overview" },
  {   name: "Country Analysis", path: "/country-analysis" },
  {   name: "Historical Trends", path: "/historical-trends" },
  { name: "USA Analysis", path: "/usa-analysis" },
]
const Sidebar = ({onClose}) => {
const loginResponse = getLoginResponse();

    
  return (
    <aside className="fixed left-0 top-0 h-screen w-72 bg-white text-gray-800">
      
      {/* Logo */}
      <div className="h-16 flex items-center pl-6 border-b border-white-900 ">
        <h1 className="text-xl font-bold mr-5 font-serif">
            
          🦠 COVID-19 Analytics
        </h1>
                <button className="mb-11 text-xl mr-[-16px] hover:text-gray-300" onClick={onClose} >&times;</button>

      </div>

      {/* Navigation */}
      <nav className="p-4 space-y-2">
        {menuItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === "/"}
            className={({ isActive }) =>
              `block rounded-lg px-5 py-3 font-medium transition ${
                isActive
                  ? "bg-gray-200 text-gray-950"
                  : "text-white-100 hover:bg-gray-100 hover:text-gray-950"
              }`
            }
          >
       
            {item.name} 
          </NavLink>
        ))}

        {loginResponse?.userResponseDto?.role === "ADMIN" && (
          <NavLink
            to="/admin"
            className={({ isActive }) =>
              `block rounded-lg px-5 py-3 font-medium transition ${
                isActive
                  ? "bg-gray-200 text-gray-950"
                  : "text-white-100 hover:bg-gray-100 hover:text-gray-950"
              }`
            }
          >
            Admin Panel
          </NavLink>
        )}
      </nav>

    </aside>
  );
};

export default Sidebar;