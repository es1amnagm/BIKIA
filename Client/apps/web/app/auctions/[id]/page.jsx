import { notFound } from 'next/navigation';
import {
  auctionSellerChoices,
  auctionSellerDecision,
  auctionState,
  auctionViewerDeposit,
  auctionViewerSettlement,
} from '@bikia/catalog/auctions';
import AuctionDetails from '@/components/marketplace/auctions/details/AuctionDetails';
import { getAuction } from '@/lib/auctions/backend';
import { sellerAuctionCopy } from '@/lib/auctions/demo';
import { getAuctionInspection } from '@/lib/inspections/backend';
import { getSession } from '@/lib/auth/server/guard';
import { getLang, getT } from '@/lib/i18n/server';

export const dynamic = 'force-dynamic';

export async function generateMetadata() {
  const t = await getT();
  return { title: t('auc.details.docTitle') };
}

export default async function AuctionDetailsPage({ params }) {
  const [{ id }, lang, t, session] = await Promise.all([
    params,
    getLang(),
    getT(),
    getSession().catch(() => null),
  ]);
  const auction = await getAuction(id);
  if (!auction) notFound();

  const viewerId = session?.sub ?? null;
  const state = auctionState(auction);
  const viewerDeposit = auctionViewerDeposit(auction, viewerId);
  const viewerSettlement = auctionViewerSettlement(auction, viewerId);
  const viewerInspection = getAuctionInspection(id, viewerId);
  const sellerDecision = auctionSellerDecision(auction, viewerId);
  const canChooseSellerAction = auctionSellerChoices(auction, viewerId);
  const sellerAuction = canChooseSellerAction || sellerDecision ? sellerAuctionCopy(auction) : null;
  return (
    <AuctionDetails
      auction={auction}
      state={state}
      lang={lang}
      t={t}
      viewerDeposit={viewerDeposit}
      viewerSettlement={viewerSettlement}
      viewerInspection={viewerInspection}
      sellerDecision={sellerDecision}
      canChooseSellerAction={canChooseSellerAction}
      sellerAuction={sellerAuction}
    />
  );
}
