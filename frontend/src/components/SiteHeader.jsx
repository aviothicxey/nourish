import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Bell, Bookmark, ChefHat, Home, LogOut, Menu, Plus, Search, ShieldCheck, User, Users, X } from 'lucide-react';
import { getNotifications, markNotificationsRead } from '../services/recipeApi';

const NAV = [
  { to: '/home', label: 'Home' },
  { to: '/recipes', label: 'Recipes' },
  { to: '/blog', label: 'Journal' },
  { to: '/community', label: 'Community' },
];
const navClass = ({ isActive }) => (isActive ? 'is-active' : undefined);

function timeAgo(value) {
  const seconds = Math.max(0, (Date.now() - new Date(value).getTime()) / 1000);
  if (Number.isNaN(seconds)) return '';
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

function Avatar({ user }) {
  const initial = user?.name?.charAt(0) || user?.email?.charAt(0) || 'U';
  return user?.avatarUrl ? <img src={user.avatarUrl} alt="" /> : initial.toUpperCase();
}

function SiteHeader({ onSearch, isAuthenticated, user, token, onLogout }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [isSearchOpen, setSearchOpen] = useState(false);
  const [isDrawerOpen, setDrawerOpen] = useState(false);
  const [isMenuOpen, setMenuOpen] = useState(false);
  const [isNotifOpen, setNotifOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [notifications, setNotifications] = useState([]);
  const [highlighted, setHighlighted] = useState(() => new Set());
  const [notificationError, setNotificationError] = useState('');
  const notifRef = useRef(null);
  const menuRef = useRef(null);
  const unread = notifications.filter((n) => !n.readAt).length;

  useEffect(() => {
    setDrawerOpen(false);
    setMenuOpen(false);
    setNotifOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    function onPointer(event) {
      if (notifRef.current && !notifRef.current.contains(event.target)) setNotifOpen(false);
      if (menuRef.current && !menuRef.current.contains(event.target)) setMenuOpen(false);
    }
    function onKey(event) {
      if (event.key === 'Escape') {
        setNotifOpen(false);
        setMenuOpen(false);
        setDrawerOpen(false);
        setSearchOpen(false);
      }
    }
    document.addEventListener('mousedown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  useEffect(() => {
    if (!isAuthenticated) return undefined;
    let cancelled = false;
    async function load() {
      if (document.hidden) return;
      try {
        const data = await getNotifications(token);
        if (!cancelled) { setNotifications(data); setNotificationError(''); }
      } catch (error) {
        if (!cancelled) setNotificationError(error.message);
      }
    }
    load();
    const timer = setInterval(load, 30000);
    return () => { cancelled = true; clearInterval(timer); };
  }, [isAuthenticated, token]);

  async function toggleNotifications() {
    const opening = !isNotifOpen;
    setNotifOpen(opening);
    setMenuOpen(false);
    if (!opening || !unread) return;
    setHighlighted(new Set(notifications.filter((n) => !n.readAt).map((n) => n._id)));
    try {
      await markNotificationsRead(token);
      setNotifications((current) => current.map((n) => ({ ...n, readAt: n.readAt || new Date().toISOString() })));
    } catch (error) {
      setNotificationError(error.message);
    }
  }

  function handleSearch(event) {
    event.preventDefault();
    const search = query.trim();
    onSearch?.(search);
    navigate(`/recipes${search ? `?search=${encodeURIComponent(search)}` : ''}`);
    setSearchOpen(false);
  }

  async function handleLogout() {
    setMenuOpen(false);
    await onLogout?.();
    navigate('/');
  }

  return (
    <>
      <header className="nh">
        <div className="nh__bar">
          <Link className="brand" to="/" aria-label="Nourish home">nourish<span>.</span></Link>
          <nav className="nh__nav" aria-label="Main navigation">
            {NAV.map((item) => <NavLink key={item.to} to={item.to} className={navClass}>{item.label}</NavLink>)}
          </nav>
          <div className="nh__spacer" />
          <div className="nh__actions">
            {isSearchOpen && (
              <form className="nh__search" onSubmit={handleSearch} role="search">
                <label className="sr-only" htmlFor="nh-search">Search recipes</label>
                <input id="nh-search" type="search" value={query} placeholder="Search recipes or ingredients" autoFocus
                  onChange={(event) => setQuery(event.target.value)} />
              </form>
            )}
            <button className="nh-icon" type="button" aria-label={isSearchOpen ? 'Close search' : 'Search'}
              onClick={() => setSearchOpen((open) => !open)}>
              {isSearchOpen ? <X size={18} /> : <Search size={18} />}
            </button>

            {isAuthenticated ? (
              <>
                <Link className="btn btn--primary nh__share" to="/create-recipe"><Plus size={16} /> Share a recipe</Link>
                <div className="nh__wrap" ref={notifRef}>
                  <button className="nh-icon" type="button" aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`}
                    aria-expanded={isNotifOpen} onClick={toggleNotifications}>
                    <Bell size={18} />
                    {unread > 0 && <span className="nh-badge">{unread > 9 ? '9+' : unread}</span>}
                  </button>
                  {isNotifOpen && (
                    <div className="nh-pop nh-notif" role="region" aria-label="Notifications">
                      <strong className="nh-notif__head">Notifications</strong>
                      {notificationError && <p className="nh-notif__empty">{notificationError}</p>}
                      {!notificationError && !notifications.length && <p className="nh-notif__empty">You are all caught up.</p>}
                      {notifications.map((n) => {
                        const recipeId = n.recipeId?._id || n.recipeId;
                        const href = recipeId ? `/recipes/${recipeId}` : n.link;
                        const cls = `nh-notif__item${highlighted.has(n._id) ? ' is-unread' : ''}`;
                        const body = <>{n.text}<small>{timeAgo(n.createdAt)}</small></>;
                        return href
                          ? <Link key={n._id} className={cls} to={href}>{body}</Link>
                          : <div key={n._id} className={cls}>{body}</div>;
                      })}
                    </div>
                  )}
                </div>
                <div className="nh__wrap" ref={menuRef}>
                  <button className="nh-avatar" type="button" aria-label="Account menu" aria-expanded={isMenuOpen}
                    onClick={() => { setMenuOpen((open) => !open); setNotifOpen(false); }}>
                    <Avatar user={user} />
                  </button>
                  {isMenuOpen && (
                    <div className="nh-pop nh-menu">
                      <Link to="/profile"><User size={16} /> Your profile</Link>
                      <Link to="/profile?tab=saved"><Bookmark size={16} /> Saved recipes</Link>
                      {user?.role === 'admin' && <Link to="/admin"><ShieldCheck size={16} /> Administrator</Link>}
                      {onLogout && <button type="button" onClick={handleLogout}><LogOut size={16} /> Sign out</button>}
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="nh__auth">
                <Link className="btn nh__auth-secondary" to="/signin">Sign in</Link>
                <Link className="btn btn--primary" to="/signup">Sign up</Link>
              </div>
            )}
            <button className="nh-icon nh__menu-btn" type="button" aria-label={isDrawerOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={isDrawerOpen} aria-controls="nh-drawer" onClick={() => setDrawerOpen((open) => !open)}>
              {isDrawerOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>
        <nav id="nh-drawer" className={`nh__drawer${isDrawerOpen ? ' is-open' : ''}`} aria-label="Mobile navigation">
          {NAV.map((item) => <NavLink key={item.to} to={item.to} className={navClass}>{item.label}</NavLink>)}
          <NavLink to="/story" className={navClass}>Our story</NavLink>
        </nav>
      </header>

      <nav className="nh-tabbar" aria-label="Quick navigation">
        <NavLink to="/home" className={navClass}><Home size={20} />Home</NavLink>
        <NavLink to="/recipes" className={navClass}><ChefHat size={20} />Recipes</NavLink>
        <NavLink to="/create-recipe" className="nh-tabbar__add" aria-label="Share a recipe"><Plus size={26} /></NavLink>
        <NavLink to="/community" className={navClass}><Users size={20} />Community</NavLink>
        <NavLink to={isAuthenticated ? '/profile' : '/signin'} className={navClass}><User size={20} />{isAuthenticated ? 'Profile' : 'Sign in'}</NavLink>
      </nav>
    </>
  );
}

export default SiteHeader;