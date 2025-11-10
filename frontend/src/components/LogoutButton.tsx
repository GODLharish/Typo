import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.tsx";
import "./LogoutButton.css";

function LogoutButton() {
  const { logoutUser, user } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logoutUser();
    navigate("/login");
  };

  return (
    <div className="user-info">
      <span className="username">{user?.displayName || user?.username}</span>
      <button onClick={handleLogout} className="logout-button">
        Logout
      </button>
    </div>
  );
}

export default LogoutButton;

