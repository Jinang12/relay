import { CheckCircle2, Lock, ShieldAlert } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { showToast } from '@/components/ui/toastStore';
import { fetchPublicKeysForUsers } from '@/features/crypto/api/cryptoApi';
import type { UnlockedIdentity } from '@/lib/crypto/identity';
import { getTrustedContactFingerprint, setTrustedContactFingerprint } from '@/lib/crypto/keyStore';
import { computePublicKeyFingerprint, computeSecurityCode } from '@/lib/crypto/securityCode';

export interface ContactSecurityCodeProps {
  myUserId: string;
  myIdentity: UnlockedIdentity | null;
  peerUserId: string;
  peerName: string;
  onRequirePassword: () => void;
}

function ContactSecurityCodeLoaded({
  myUserId,
  myIdentity,
  peerUserId,
  peerName,
}: {
  myUserId: string;
  myIdentity: UnlockedIdentity;
  peerUserId: string;
  peerName: string;
}) {
  const [state, setState] = useState<{
    loading: boolean;
    code: string | null;
    fingerprint: string | null;
    changed: boolean;
  }>({ loading: true, code: null, fingerprint: null, changed: false });

  useEffect(() => {
    let cancelled = false;
    void fetchPublicKeysForUsers([peerUserId])
      .then(async (map) => {
        const peerJwk = map.get(peerUserId);
        if (!peerJwk) {
          if (!cancelled) {
            setState({ loading: false, code: null, fingerprint: null, changed: false });
          }
          return;
        }
        const [fp, code, prev] = await Promise.all([
          computePublicKeyFingerprint(peerJwk),
          computeSecurityCode(myUserId, myIdentity.publicJwk, peerUserId, peerJwk),
          getTrustedContactFingerprint(myUserId, peerUserId),
        ]);
        const changed = Boolean(prev && prev.fingerprint !== fp);
        if (!prev) {
          await setTrustedContactFingerprint(myUserId, peerUserId, fp);
        }
        if (!cancelled) {
          setState({ loading: false, code, fingerprint: fp, changed });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setState({ loading: false, code: null, fingerprint: null, changed: false });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [myIdentity, myUserId, peerUserId]);

  async function handleConfirmCode() {
    if (!state.fingerprint) return;
    await setTrustedContactFingerprint(myUserId, peerUserId, state.fingerprint);
    setState((prev) => ({ ...prev, changed: false }));
    showToast({ title: 'Security code confirmed', tone: 'success' });
  }

  return (
    <div className="flex flex-col gap-3 rounded-[6px] border border-line bg-canvas p-3.5">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[13px] leading-[18px] font-medium text-ink">
          <Lock className="h-3.5 w-3.5 text-success" aria-hidden="true" />
          <span>Security code</span>
        </span>
        {state.code && (
          <Badge variant={state.changed ? 'warning' : 'success'}>
            {state.changed ? 'Changed' : 'Matched'}
          </Badge>
        )}
      </div>

      {state.loading ? (
        <p className="text-[12px] leading-[16px] text-muted">Loading code...</p>
      ) : !state.code ? (
        <p className="text-[12px] leading-[16px] text-muted">
          Waiting for {peerName} to finish setting up their chat password.
        </p>
      ) : (
        <>
          {state.changed && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-[6px] border border-line bg-warning-surface px-2.5 py-2 text-[12px] leading-[16px] text-warning"
            >
              <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Code changed recently. Compare with {peerName} before continuing.</span>
            </div>
          )}
          <div className="font-mono text-[12px] leading-[18px] text-ink tabular-nums">
            {state.code}
          </div>
          {state.changed && (
            <Button
              size="sm"
              variant="secondary"
              icon={<CheckCircle2 className="h-3.5 w-3.5" />}
              onClick={() => {
                void handleConfirmCode();
              }}
            >
              Confirm new code
            </Button>
          )}
        </>
      )}
    </div>
  );
}

export function ContactSecurityCode({
  myUserId,
  myIdentity,
  peerUserId,
  peerName,
  onRequirePassword,
}: ContactSecurityCodeProps) {
  if (!myIdentity) {
    return (
      <div className="flex flex-col gap-3 rounded-[6px] border border-line bg-canvas p-3.5">
        <span className="inline-flex items-center gap-1.5 text-[13px] leading-[18px] font-medium text-ink">
          <Lock className="h-3.5 w-3.5 text-success" aria-hidden="true" />
          <span>Security code</span>
        </span>
        <p className="text-[12px] leading-[16px] text-muted">
          Enter your chat password to view your security code with {peerName}.
        </p>
        <Button size="sm" variant="secondary" onClick={onRequirePassword}>
          Enter chat password
        </Button>
      </div>
    );
  }

  return (
    <ContactSecurityCodeLoaded
      key={`${myUserId}:${peerUserId}`}
      myUserId={myUserId}
      myIdentity={myIdentity}
      peerUserId={peerUserId}
      peerName={peerName}
    />
  );
}
