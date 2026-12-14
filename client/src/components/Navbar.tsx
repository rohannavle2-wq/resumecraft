import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { ChevronDown, LayoutDashboard, LogOut, Menu, Settings, Sparkles, X } from 'lucide-react';
import { Logo } from './Logo';
import { useAuth } from '../lib/auth';
import { PlanBadge } from './ui';

const links = [
  { to: '/', label: 'Home', end: true },
  { to: '/templates', label: 'Resume Templates' },
  { to: '/features', label: 'Features' },
  { to: '/pricing', label: 'Pricing' },
];

export function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setOpen(false);
    setMenu(false);
  }, [location.pathname]);

  return (
    <header
      className={`sticky top-0 z-40 w-full border-b transition-all ${
        scrolled ? 'border-navy-100 bg-white/90 backdrop-blur-md shadow-sm' : 'border-transparent bg-white/70 backdrop-blur'
      }`}
    >
      <div className="container-page flex h-16 items-center justify-between gap-4">
        <Logo />
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main">
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.end}
              className={({ isActive }) =>
                `rounded-lg px-3 py-2 text-sm font-medium transition ${isActive ? 'text-navy-900' : 'text-navy-500 hover:text-navy-900'}`
              }
            >
              {l.label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          {user ? (
            <>
              <Link to="/dashboard" className="btn-subtle">
                <LayoutDashboard className="h-4 w-4" /> Dashboard
              </Link>
              <div className="relative">
                <button
                  onClick={() => setMenu((v) => !v)}
                  className="flex items-center gap-2 rounded-xl border border-navy-200 bg-white px-2.5 py-1.5 text-sm font-medium text-navy-800 hover:bg-navy-50"
                  aria-label="Account menu"
                  aria-haspopup="menu"
                  aria-expanded={menu}
                >
                  <span className="grid h-6 w-6 place-items-center rounded-full bg-navy-900 text-[11px] font-semibold text-white">
                    {user.name.slice(0, 1).toUpperCase()}
                  </span>
                  <span className="max-w-[104px] truncate">{user.name.split(' ')[0]}</span>
                  <ChevronDown className="h-3.5 w-3.5 text-navy-400" />
                </button>
                {menu ? (
                  <div
                    className="absolute right-0 mt-2 w-60 overflow-hidden rounded-xl border border-navy-100 bg-white p-1.5 shadow-lift"
                    role="menu"
                  >
                    <div className="px-2.5 py-2">
                      <p className="truncate text-sm font-semibold text-navy-900">{user.name}</p>
                      <p className="truncate text-xs text-navy-400">{user.email}</p>
                      <div className="mt-1.5">
                        <PlanBadge plan={user.plan} />
                      </div>
                    </div>
                    <hr className="my-1 border-navy-100" />
                    <Link to="/dashboard" className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm text-navy-700 hover:bg-navy-50" role="menuitem">
                      <LayoutDashboard className="h-4 w-4" /> My resumes
                    </Link>
                    <Link to="/settings" className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm text-navy-700 hover:bg-navy-50" role="menuitem">
                      <Settings className="h-4 w-4" /> Profile & settings
                    </Link>
                    <Link to="/pricing" className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm text-navy-700 hover:bg-navy-50" role="menuitem">
                      <Sparkles className="h-4 w-4" /> Plans
                    </Link>
                    <hr className="my-1 border-navy-100" />
                    <button
                      onClick={async () => {
                        await logout();
                        navigate('/');
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm text-navy-700 hover:bg-navy-50"
                      role="menuitem"
                    >
                      <LogOut className="h-4 w-4" /> Sign out
                    </button>
                  </div>
                ) : null}
              </div>
            </>
          ) : (
            <>
              <Link to="/login" className="btn-ghost">
                Login
              </Link>
              <Link to="/register" className="btn-brand">
                Sign Up
              </Link>
            </>
          )}
        </div>

        <button
          className="rounded-lg p-2 text-navy-700 lg:hidden"
          onClick={() => setOpen((v) => !v)}
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open ? (
        <div className="border-t border-navy-100 bg-white lg:hidden">
          <div className="container-page flex flex-col gap-1 py-3">
            {links.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                end={l.end}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-navy-700 hover:bg-navy-50"
              >
                {l.label}
              </NavLink>
            ))}
            <div className="mt-2 flex flex-col gap-2 border-t border-navy-100 pt-3">
              {user ? (
                <>
                  <Link to="/dashboard" className="btn-primary">
                    Dashboard
                  </Link>
                  <Link to="/settings" className="btn-ghost">
                    Profile & settings
                  </Link>
                  <button
                    className="btn-subtle"
                    onClick={async () => {
                      await logout();
                      navigate('/');
                    }}
                  >
                    Sign out
                  </button>
                </>
              ) : (
                <>
                  <Link to="/login" className="btn-ghost">
                    Login
                  </Link>
                  <Link to="/register" className="btn-brand">
                    Sign Up
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </header>
  );
}
