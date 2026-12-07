import { useRef, useState } from "react";
import { Link, matchPath, useLocation, useNavigate } from "react-router-dom";
import { FaBars, FaShoppingCart, FaTimes, FaUserCircle } from "react-icons/fa";
import { HiMagnifyingGlass } from "react-icons/hi2";
import { MdLogout, MdOutlineShoppingBag } from "react-icons/md";
import { getData, logoutUser, useSessionUser } from "../utils/localStorageHelper";

const Navbar = () => {
  const nav = useNavigate();
  const { pathname, search: query } = useLocation();
  const activeSearch = matchPath("/shop", pathname) ? new URLSearchParams(query).get("search") ?? "" : "";
  const [showMenu, setShowMenu] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const user = useSessionUser();
  const [cartCount] = useState(() => getData("cart").length);
  const [search, setSearch] = useState({ pathname, activeSearch, text: activeSearch });
  if (search.pathname !== pathname || search.activeSearch !== activeSearch) {
    setSearch({ pathname, activeSearch, text: activeSearch });
  }
  const menuButton = useRef(null);
  const profileButton = useRef(null);

  const closeMenus = () => {
    setShowMenu(false);
    setShowProfile(false);
  };

  const handleSearchChange = (event) => {
    const text = event.target.value;
    setSearch({ pathname, activeSearch, text });
    if (activeSearch && !text.trim()) nav("/shop", { replace: true });
  };

  const handleEscape = (event) => {
    if (event.key !== "Escape") return;

    if (showProfile) {
      setShowProfile(false);
      profileButton.current?.focus();
    } else if (showMenu) {
      closeMenus();
      menuButton.current?.focus();
    }
  };

  const handleProfileHover = (event, open) => {
    if (event.pointerType === "mouse" && window.matchMedia("(min-width: 48rem)").matches) {
      setShowProfile(open);
    }
  };

  const logout = () => {
    closeMenus();
    logoutUser();
  };

  return (
    <header
      className="bg-ink px-3 py-3 text-white sm:px-5 md:px-6"
      onKeyDown={handleEscape}
    >
      <div className="mx-auto flex max-w-screen-2xl flex-wrap items-center gap-x-4 gap-y-3 md:flex-nowrap">
        <Link to="/" className="shrink-0 text-xl font-bold text-brand-on-dark sm:text-2xl" onClick={closeMenus}>
          NexCart
        </Link>

        <form
          role="search"
          className="order-3 flex w-full min-w-0 overflow-hidden rounded-xl border border-line bg-white shadow-md focus-within:ring-2 focus-within:ring-white md:order-none md:mx-auto md:w-[45%]"
          onSubmit={(event) => {
            event.preventDefault();
            closeMenus();
            const term = search.text.trim();
            setSearch({ pathname, activeSearch, text: term });
            nav(term ? `/shop?search=${encodeURIComponent(term)}` : "/shop");
          }}
        >
          <input
            type="search"
            aria-label="Search products"
            placeholder="Search"
            value={search.text}
            onChange={handleSearchChange}
            className="min-w-0 flex-1 px-4 py-2 text-ink outline-none"
          />
          <button type="submit" aria-label="Search" className="button-primary px-4">
            <HiMagnifyingGlass aria-hidden="true" className="size-5" />
          </button>
        </form>

        <button
          ref={menuButton}
          type="button"
          aria-label={showMenu ? "Close navigation" : "Open navigation"}
          aria-expanded={showMenu}
          aria-controls="primary-navigation"
          className="order-2 flex size-10 shrink-0 items-center justify-center rounded-md hover:bg-white/10 md:hidden"
          onClick={() => {
            setShowMenu(!showMenu);
            setShowProfile(false);
          }}
        >
          {showMenu ? <FaTimes size={20} /> : <FaBars size={20} />}
        </button>

        <nav
          id="primary-navigation"
          aria-label="Main navigation"
          className={`${showMenu ? "flex" : "hidden"} order-4 w-full flex-col rounded-lg bg-white/5 p-2 md:order-none md:flex md:w-auto md:shrink-0 md:flex-row md:items-center md:gap-5 md:bg-transparent md:p-0`}
        >
          <Link className="rounded-md px-3 py-2 hover:bg-white/10 md:p-0 md:hover:bg-transparent" to="/" onClick={closeMenus}>Home</Link>
          <Link className="rounded-md px-3 py-2 hover:bg-white/10 md:p-0 md:hover:bg-transparent" to="/shop" onClick={closeMenus}>Shop</Link>

          <div
            className="relative"
            onPointerEnter={(event) => handleProfileHover(event, true)}
            onPointerLeave={(event) => handleProfileHover(event, false)}
          >
            <button
              ref={profileButton}
              type="button"
              aria-expanded={showProfile}
              aria-controls="navbar-profile"
              className="flex w-full items-center gap-1 rounded-md px-3 py-2 text-left hover:bg-white/10 md:min-h-10 md:w-auto md:p-0 md:hover:bg-transparent"
              onClick={() => setShowProfile(!showProfile)}
            >
              <FaUserCircle size={22} />
              <span className="text-sm">Profile</span>
            </button>

            <div
              id="navbar-profile"
              hidden={!showProfile}
              className="overflow-hidden rounded-xl bg-white text-ink shadow-xl md:absolute md:right-0 md:z-50 md:w-64"
            >
              {!user ? (
                <div className="border-b p-4">
                  <p className="font-semibold text-ink">Hello User</p>
                  <p className="mb-3 text-xs text-muted">To access your account</p>
                  <Link
                    to="/register"
                    onClick={closeMenus}
                    className="block rounded-lg button-primary py-2 text-center font-semibold"
                  >
                    Sign Up
                  </Link>
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-3 border-b p-4">
                    <FaUserCircle size={35} className="shrink-0 text-muted" />
                    <div className="min-w-0">
                      <p className="font-semibold text-ink">Hello User</p>
                      <p className="break-words text-sm text-muted">{user.email}</p>
                    </div>
                  </div>
                  <Link
                    to="/dashboard"
                    onClick={closeMenus}
                    className="flex items-center gap-3 px-4 py-3 hover:bg-canvas"
                  >
                    <MdOutlineShoppingBag />
                    <span>My Orders</span>
                  </Link>
                  <button
                    type="button"
                    onClick={logout}
                    className="flex w-full items-center gap-3 px-4 py-3 text-muted hover:bg-canvas"
                  >
                    <MdLogout />
                    <span>Logout</span>
                  </button>
                </>
              )}
            </div>
          </div>

          <Link className="rounded-md px-3 py-2 hover:bg-white/10 md:p-0 md:hover:bg-transparent" to="/admin-login" onClick={closeMenus}>Admin</Link>
        </nav>

        <Link
          to="/cart"
          aria-label="Shopping cart"
          onClick={closeMenus}
          className="relative order-1 ml-auto flex size-10 shrink-0 items-center justify-center md:order-none md:ml-0"
        >
          <FaShoppingCart />
          {cartCount > 0 && (
            <span className="absolute top-0 right-0 rounded bg-brand px-1 text-xs text-white">
              {cartCount}
            </span>
          )}
        </Link>
      </div>
    </header>
  );
};

export default Navbar;
