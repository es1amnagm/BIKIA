'use client';

import { useRouter } from 'next/navigation';
import InspectionAction from '@/components/marketplace/shared/InspectionAction/InspectionAction';
import { logAction } from '@/lib/log';

export default function AuctionInspectionAction({ auction, viewerInspection }) {
  const router = useRouter();

  const requestInspection = async () => {
    try {
      const response = await fetch('/api/inspections', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'request',
          auctionId: String(auction.id),
        }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) return { ok: false, code: payload.code ?? 'unavailableService' };
      logAction('auctions.inspectionRequest', { id: String(auction.id), fee: payload.data.fee });
      router.refresh();
      return { ok: true, inspection: payload.data };
    } catch {
      return { ok: false, code: 'unavailableService' };
    }
  };

  return <InspectionAction title={auction.title} inspection={viewerInspection} onRequest={requestInspection} targetType="auction" />;
}
