const unsupported = () => ({ ok: false, status: 501, code: 'notSupported' });

export const listBuyerRequests = async () => unsupported();

export const listSellerRequests = async () => unsupported();

export const getPurchaseRequest = async () => unsupported();
