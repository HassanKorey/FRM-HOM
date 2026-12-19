'use client';

import { useCurrentUser } from '@/lib/hooks/use-current-user';
import { ProductEditor } from '@/components/product/product-editor';
import { PageHeader } from '@/components/ui/misc';
import { NotVerifiedNotice } from '@/components/product/not-verified-notice';

export default function NewListingPage() {
  const user = useCurrentUser();
  return (
    <>
      <PageHeader title="New listing" description="Photos first, then the details. Save a draft at any time." />
      {user.verificationStatus === 'verified' ? <ProductEditor user={user} /> : <NotVerifiedNotice user={user} />}
    </>
  );
}
