import type { Metadata } from 'next';
import { RegisterRolePage } from '@/components/auth/register-page';

export const metadata: Metadata = { title: 'Join as a buyer' };

export default function RegisterBuyerPage() {
  return <RegisterRolePage role="buyer" />;
}
