import type { Metadata } from 'next';
import { RegisterRolePage } from '@/components/auth/register-page';

export const metadata: Metadata = { title: 'Join as a farmer' };

export default function RegisterFarmerPage() {
  return <RegisterRolePage role="farmer" />;
}
