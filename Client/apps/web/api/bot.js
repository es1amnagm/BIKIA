import { get, post } from './client';

export function sendBotMessage(payload) {
  return post('/bot/message', payload);
}

export function sendListingBotMessage({ sessionId, messageId, text, media }) {
  const formData = new FormData();
  formData.append('session_id', sessionId);
  formData.append('message_id', messageId);
  formData.append('text', text || '');
  for (const file of media) {
    formData.append(file.type.startsWith('image/') ? 'images' : 'videos', file);
  }
  return post('/bot/listing/message', formData);
}

export function publishBotListing({ sessionId, draftId, token, idempotencyKey }) {
  return post('/bot/listing/publish', {
    sessionId,
    draftId,
    token,
    idempotencyKey,
  });
}

export function getBotListingStatus(idempotencyKey) {
  return get(`/bot/listing/status/${encodeURIComponent(idempotencyKey)}`);
}
