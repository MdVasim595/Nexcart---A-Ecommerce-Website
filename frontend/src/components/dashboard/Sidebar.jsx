const Sidebar = ({ setTab }) => {
  return (
    <div className="w-full shrink-0 bg-ink p-3 text-white sm:p-4 md:w-64">
      <h2 className="mb-3 text-xl font-bold md:mb-6">Dashboard</h2>
      <nav className="flex gap-2 overflow-x-auto whitespace-nowrap md:flex-col md:gap-0 md:overflow-visible">
      {[["summary", "Overview"], ["profile", "Profile"], ["orders", "Orders"], ["wishlist", "Wishlist"], ["address", "Address"], ["resell", "Resell"], ["earnings", "Earnings"], ["settings", "Settings"]].map(([key, label]) => (
        <button key={key} type="button" onClick={() => setTab(key)} className="shrink-0 rounded px-3 py-2 text-left hover:bg-white/10 md:w-full md:px-2">{label}</button>
      ))}
      </nav>
    </div>
  );
};

export default Sidebar;
