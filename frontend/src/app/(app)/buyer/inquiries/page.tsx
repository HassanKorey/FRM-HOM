'use client';

import { InquiryList } from '@/components/inquiry/inquiry-list';
import { PageHeader } from '@/components/ui/misc';

export default function BuyerInquiriesPage() {
  return (
    <>
      <PageHeader
        title="My inquiries"
        description="The farmer’s contact details appear here once they accept your inquiry."
      />
      <InquiryList viewer="buyer" />
    </>
  );
}
