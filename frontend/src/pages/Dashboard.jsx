import { useState } from "react";
import Sidebar from "../components/dashboard/Sidebar";
import Profile from "../components/dashboard/Profile";
import Orders from "../components/dashboard/Orders";
import Wishlist from "../components/dashboard/Wishlist";
import Address from "../components/dashboard/Address";
import Resell from "../components/dashboard/Resell";
import Settings from "../components/dashboard/Settings";
import SummaryCards from "../components/dashboard/SummaryCards";
import Earnings from "../components/dashboard/Earnings";

const Dashboard = () => {
  const [tab, setTab] = useState("summary");

  return (
    <div className="flex min-h-screen flex-col bg-canvas md:flex-row">
      <Sidebar setTab={setTab} />

      <div className="min-w-0 flex-1 p-3 sm:p-5 md:p-6">
        {tab === "summary" && <SummaryCards />}
        {tab === "profile" && <Profile />}
        {tab === "orders" && <Orders />}
        {tab === "wishlist" && <Wishlist />}
        {tab === "address" && <Address />}
        {tab === "resell" && <Resell onViewEarnings={() => setTab("earnings")} />}
        {tab === "earnings" && <Earnings />}
        {tab === "settings" && <Settings />}
      </div>
    </div>
  );
};

export default Dashboard;
