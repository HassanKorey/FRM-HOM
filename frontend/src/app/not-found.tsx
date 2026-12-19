import { EmptyState } from '@/components/ui/misc';
import { ButtonLink } from '@/components/ui/button';

export default function NotFound() {
  return (
    <div className="container-page py-12">
      <EmptyState
        title="Page not found"
        action={
          <>
            <ButtonLink href="/">Go home</ButtonLink>
            <ButtonLink href="/products" variant="secondary">
              Browse produce
            </ButtonLink>
          </>
        }
      >
        The page you are looking for does not exist, or the listing is no longer available.
      </EmptyState>
    </div>
  );
}
