'use client';

import { InquiryList } from '@/components/inquiry/inquiry-list';
import { PageHeader } from '@/components/ui/misc';

export default function FarmerInquiriesPage() {
  return (
    <>
      <PageHeader
        title="Inquiries"
        description="Accept an inquiry to share contact details with the buyer. Decline if you cannot supply it."
      />
      <InquiryList viewer="farmer" />
    </>
  );
}
