import { useNavigate } from "react-router-dom";
import { useState } from "react";
import { api } from "../../utils/api";
import { logoutUser } from "../../utils/localStorageHelper";

const Settings = () => {
  const nav = useNavigate();
  const [busy, setBusy] = useState(false);

  const deleteAccount = async () => {
    const confirmDelete = window.confirm("Are you sure you want to delete account?");
    if (!confirmDelete) return;
    setBusy(true);
    try {
      await api.delete("/user/me");
      logoutUser();
      nav("/", { replace: true });
    } catch (error) { alert(error.response?.data?.message || "Unable to delete account"); }
    finally { setBusy(false); }
  };

  return (
    <div className="bg-white p-6 rounded shadow max-w-md">

      <h2 className="text-xl font-bold mb-4">Account Settings</h2>

      {/* Logout */}
      <button
        onClick={logoutUser}
        className="w-full button-secondary py-2 rounded mb-3"
      >
        Logout
      </button>

      {/* Delete Account */}
      <button
        disabled={busy}
        onClick={deleteAccount}
        className="w-full button-danger py-2 rounded"
      >
        Delete Account
      </button>

    </div>
  );
};

export default Settings;
