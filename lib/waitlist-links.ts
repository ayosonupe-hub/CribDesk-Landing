/** Invitations always open the public landing page, even from local previews. */
export function waitlistLinks(code: string) {
  const encoded = encodeURIComponent(code.trim());
  const shareUrl = `https://cribdesk.ai/early/${encoded}`;
  return {
    shareUrl,
    statusUrl: `https://cribdesk.ai/joined?code=${encoded}`,
    shareMessage: `I’m joining CribDesk, an AI co-agent for real estate agents that turns showing notes into client context and follow-up drafts. Join me: ${shareUrl}`,
  };
}
