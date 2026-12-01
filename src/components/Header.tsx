import { useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Menu as MenuIcon, X } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useLanguage } from '../i18n';
import LanguageToggle from './LanguageToggle';

type NavTarget = { section: string } | { to: string };

type NavLinkProps = {
  target: NavTarget;
  className: string;
  children: ReactNode;
  onClick?: () => void;
  ariaLabel?: string;
};

/** Home sections stay plain hash links on the home page and become router links elsewhere. */
function NavLink({ target, className, children, onClick, ariaLabel }: NavLinkProps) {
  const { pathname } = useLocation();
  const common = { className, onClick, 'aria-label': ariaLabel };

  if ('to' in target) {
    const current = pathname.startsWith(target.to);
    return (
      <Link to={target.to} aria-current={current ? 'page' : undefined} {...common}>
        {children}
      </Link>
    );
  }
  if (pathname === '/') {
    return (
      <a href={`#${target.section}`} {...common}>
        {children}
      </a>
    );
  }
  return (
    <Link to={`/#${target.section}`} {...common}>
      {children}
    </Link>
  );
}

export default function Header() {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);

  const links: { target: NavTarget; label: string }[] = [
    { target: { section: 'home' }, label: t.nav.home },
    { target: { section: 'about' }, label: t.nav.about },
    { target: { section: 'work' }, label: t.nav.work },
    { target: { to: '/articles' }, label: t.nav.articles },
    { target: { section: 'contact' }, label: t.nav.contact },
  ];

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-white/5 bg-ink/80 backdrop-blur-xl">
      <div className="container-page flex h-20 items-center justify-between gap-6">
        <NavLink
          target={{ section: 'home' }}
          className="font-display text-xl font-bold tracking-tight text-white"
          ariaLabel="David Garcia, home"
        >
          DG<span className="text-accent">.</span>
        </NavLink>

        <nav className="hidden items-center gap-8 md:flex" aria-label="Primary navigation">
          {links.map((link) => (
            <NavLink
              key={link.label}
              target={link.target}
              className="text-sm text-muted transition-colors hover:text-white aria-[current=page]:text-white"
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <LanguageToggle />
          <NavLink
            target={{ section: 'contact' }}
            className="hidden items-center gap-1.5 rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-accent-soft sm:flex"
          >
            {t.nav.cta}
            <ArrowUpRight size={15} strokeWidth={2.2} />
          </NavLink>
          <button
            type="button"
            className="rounded-full border border-line bg-panel/70 p-2 text-white md:hidden"
            onClick={() => setOpen((value) => !value)}
            aria-label={open ? t.nav.closeMenu : t.nav.openMenu}
            aria-expanded={open}
          >
            {open ? <X size={20} /> : <MenuIcon size={20} />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.nav
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25 }}
            className="overflow-hidden border-t border-line bg-panel md:hidden"
            aria-label="Mobile navigation"
          >
            <div className="container-page flex flex-col py-4">
              {links.map((link) => (
                <NavLink
                  key={link.label}
                  target={link.target}
                  onClick={() => setOpen(false)}
                  className="border-b border-line/70 py-3 font-display text-lg text-white last:border-0 aria-[current=page]:text-accent"
                >
                  {link.label}
                </NavLink>
              ))}
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
