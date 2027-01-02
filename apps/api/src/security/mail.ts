export type AuthMail = {
  to: string;
  purpose: 'VERIFY' | 'RESET' | 'INVITE' | 'SECURITY';
  token?: string;
};
export interface MailTransport {
  send(message: AuthMail): Promise<void>;
}
export function createMailTransport(endpoint: string, apiKey: string): MailTransport {
  const url = new URL(endpoint);
  if (url.protocol !== 'https:' || url.username || url.password)
    throw new Error('Auth mail endpoint must use HTTPS');
  return {
    async send(message) {
      const r = await fetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: 'Bearer ' + apiKey },
        body: JSON.stringify(message),
        redirect: 'error',
        signal: AbortSignal.timeout(5000),
      });
      if (!r.ok) throw new Error('Authentication mail delivery failed');
    },
  };
}
