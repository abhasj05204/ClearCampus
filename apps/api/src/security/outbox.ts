import { createHmac } from 'node:crypto';
import type { IdentityDatabase, IdentityTx } from '@clearcampus/database';
import type { AuthMail, MailTransport } from './mail.js';
import { seal, unseal } from './crypto.js';
export class AuthOutbox {
  private readonly key: Buffer;
  constructor(
    private readonly db: IdentityDatabase,
    private readonly mail: MailTransport,
    key: Buffer,
  ) {
    this.key = createHmac('sha256', key).update('clearcampus-mail-outbox-v1').digest();
  }
  async queue(tx: IdentityTx, message: AuthMail, ttlMinutes = 30) {
    const envelope = seal(Buffer.from(JSON.stringify(message)), this.key);
    await tx.$executeRaw`INSERT INTO auth_private.mail_outbox(envelope,expires_at) VALUES(${envelope},now()+${ttlMinutes}*interval '1 minute')`;
  }
  async drain(limit = 10) {
    for (let i = 0; i < limit; i++) {
      const processed = await this.db.transaction(async (tx) => {
        const [r] = await tx.$queryRaw<
          Array<{ id: string; envelope: string; attempts: number }>
        >`SELECT id,envelope,attempts FROM auth_private.mail_outbox WHERE envelope IS NOT NULL AND next_attempt_at<=now() AND expires_at>now() ORDER BY next_attempt_at,id LIMIT 1 FOR UPDATE SKIP LOCKED`;
        if (!r) return false;
        try {
          const m = JSON.parse(unseal(r.envelope, this.key).toString('utf8')) as AuthMail;
          await this.mail.send(m, r.id);
          await tx.$executeRaw`UPDATE auth_private.mail_outbox SET envelope=NULL,sent_at=now(),attempts=attempts+1 WHERE id=${r.id}::uuid`;
        } catch {
          if (r.attempts >= 4)
            await tx.$executeRaw`UPDATE auth_private.mail_outbox SET envelope=NULL,abandoned_at=now(),attempts=attempts+1 WHERE id=${r.id}::uuid`;
          else
            await tx.$executeRaw`UPDATE auth_private.mail_outbox SET attempts=attempts+1,next_attempt_at=now()+${Math.min(300, 15 * 2 ** r.attempts)}*interval '1 second' WHERE id=${r.id}::uuid`;
        }
        return true;
      });
      if (!processed) break;
    }
  }
  async cleanup() {
    await this.db.transaction((tx) => tx.$queryRaw`SELECT auth_private.cleanup()::text`);
  }
}
