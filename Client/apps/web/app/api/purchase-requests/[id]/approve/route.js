import { proxyPurchaseRequest } from '@/lib/orders/api';

export async function PATCH(request, { params }) {
  const { id } = await params;
  return proxyPurchaseRequest(request, `/purchase-requests/${encodeURIComponent(id)}/approve`, { method: 'PATCH' });
}
