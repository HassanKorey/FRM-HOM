import type { ReactNode } from 'react';

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="leaf-pattern">
      <div className="container-page flex justify-center py-8 sm:py-14">{children}</div>
    </div>
  );
}
