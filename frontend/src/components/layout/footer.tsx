import Link from 'next/link';
import { Brand } from './brand';
import { publicEnv } from '@/lib/env';

export function Footer() {
  const { contactEmail, contactPhone, devToolsEnabled } = publicEnv;
  const hasContact = Boolean(contactEmail || contactPhone);
  return (
    <footer className="mt-16 bg-leaf-900 text-leaf-50">
      <div className="container-page grid gap-8 py-10 sm:grid-cols-3">
        <div>
          <Brand tone="light" />
          <p className="mt-3 max-w-xs text-sm text-leaf-100">
            Verified farmers. Verified buyers. A marketplace for Nigerian produce.
          </p>
        </div>
        <nav aria-label="Footer">
          <h2 className="text-sm font-semibold text-white">Explore</h2>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <Link href="/products" className="text-leaf-100 hover:text-white">
                Browse produce
              </Link>
            </li>
            <li>
              <Link href="/verification-info" className="text-leaf-100 hover:text-white">
                How verification works
              </Link>
            </li>
            <li>
              <Link href="/register/farmer" className="text-leaf-100 hover:text-white">
                Join as a farmer
              </Link>
            </li>
            <li>
              <Link href="/register/buyer" className="text-leaf-100 hover:text-white">
                Join as a buyer
              </Link>
            </li>
            {devToolsEnabled ? (
              <li>
                <Link href="/dev" className="text-leaf-100 hover:text-white">
                  Dev tools
                </Link>
              </li>
            ) : null}
          </ul>
        </nav>
        {hasContact ? (
          <div>
            <h2 className="text-sm font-semibold text-white">Contact</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {contactEmail ? (
                <li>
                  <a href={`mailto:${contactEmail}`} className="text-leaf-100 hover:text-white">
                    {contactEmail}
                  </a>
                </li>
              ) : null}
              {contactPhone ? (
                <li>
                  <a href={`tel:${contactPhone.replace(/\s/g, '')}`} className="text-leaf-100 hover:text-white">
                    {contactPhone}
                  </a>
                </li>
              ) : null}
            </ul>
          </div>
        ) : null}
      </div>
      <div className="border-t border-white/10">
        <p className="container-page py-4 text-xs text-leaf-100">
          © {new Date().getFullYear()} FarmToHome
        </p>
      </div>
    </footer>
  );
}
