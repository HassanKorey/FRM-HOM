'use client';

import { use } from 'react';
import { useQuery } from '@tanstack/react-query';
import { productsApi } from '@/lib/api/products';
import { errorMessage, isApiError } from '@/lib/api/errors';
import { queryKeys } from '@/lib/query';
import { useCurrentUser } from '@/lib/hooks/use-current-user';
import { ProductEditor } from '@/components/product/product-editor';
import { NotVerifiedNotice } from '@/components/product/not-verified-notice';
import { EmptyState, PageHeader } from '@/components/ui/misc';
import { PageLoader } from '@/components/ui/spinner';
import { Alert } from '@/components/ui/alert';
import { Button, ButtonLink } from '@/components/ui/button';

export default function EditListingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const user = useCurrentUser();
  const { data, isPending, error, refetch } = useQuery({
    queryKey: queryKeys.myProduct(id),
    queryFn: () => productsApi.mineById(id),
    staleTime: 0,
  });

  if (user.verificationStatus !== 'verified') {
    return (
      <>
        <PageHeader title="Edit listing" />
        <NotVerifiedNotice user={user} />
      </>
    );
  }
  if (isPending) return <PageLoader />;
  if (error) {
    if (isApiError(error) && error.status === 404) {
      return (
        <EmptyState title="Listing not found" action={<ButtonLink href="/farmer/listings">Back to my listings</ButtonLink>}>
          This listing does not exist or does not belong to your account.
        </EmptyState>
      );
    }
    return (
      <Alert
        tone="danger"
        role="alert"
        action={
          <Button size="sm" variant="secondary" onClick={() => refetch()}>
            Try again
          </Button>
        }
      >
        {errorMessage(error)}
      </Alert>
    );
  }
  if (data.status === 'archived') {
    return (
      <EmptyState title="This listing is archived" action={<ButtonLink href="/farmer/listings">Back to my listings</ButtonLink>}>
        Archived listings cannot be edited. Create a new listing instead.
      </EmptyState>
    );
  }
  return (
    <>
      <PageHeader title="Edit listing" description={data.name} />
      <ProductEditor key={data.id} user={user} product={data} />
    </>
  );
}
