import Link from 'next/link';
import { Brand } from './brand';
import { HeaderAccount } from './header-account';

const NAV = [
  { href: '/products', label: 'Browse produce' },
  { href: '/verification-info', label: 'How verification works' },
];

/** Server-rendered header. Only the account area is a client island. */
export function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-bg/95 backdrop-blur supports-[backdrop-filter]:bg-bg/80">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded-full focus:bg-leaf-600 focus:px-4 focus:py-2 focus:text-white"
      >
        Skip to content
      </a>
      <div className="container-page flex h-16 items-center justify-between gap-4">
        <Brand />
        <nav aria-label="Main" className="hidden md:block">
          <ul className="flex items-center gap-1">
            {NAV.map((n) => (
              <li key={n.href}>
                <Link
                  href={n.href}
                  className="rounded-full px-3 py-2 text-sm font-semibold text-leaf-900 no-underline hover:bg-leaf-50"
                >
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <HeaderAccount nav={NAV} />
      </div>
    </header>
  );
}
