import { useT } from '../locale/localeContext';
import { Component, useState, type ErrorInfo, type ReactNode } from 'react';
import { Button } from '../ui/Button';
import { ProseLink } from '../ui/ProseLink';
import { TextButton } from '../ui/TextButton';
import { ISSUES_URL } from './contact';
import { crashReport } from '../stats/crash';
import { forgetEntry } from '../browser/entry';
import { clearStored } from '../browser/storage';
import { track } from '../stats/stats';

/** Reloads once the page's history entry is empty; it would bring back the settings just deleted. */
function reloadEmpty(reload: () => void): void {
  if (forgetEntry()) reload();
  else window.setTimeout(() => reloadEmpty(reload), 1000);
}

function Fallback({ message, onReload }: { message: string; onReload: () => void }) {
  const t = useT();
  const [confirming, setConfirming] = useState(false);
  return (
    <div className="
      flex min-h-screen items-start justify-center bg-page px-5 pt-[12vh]
    "
    >
      <main className="
        flex w-140 max-w-full flex-col gap-4 rounded-card border border-hairline
        bg-card p-6
      "
      >
        <h1 className="font-display text-brand font-semibold text-t1">{t({ id: 'crash-heading' })}</h1>
        <p className="text-ui text-t4">
          {t({ id: 'crash-body' })}
        </p>
        <p className="font-mono text-caption wrap-break-word text-monodim">{message}</p>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          <Button variant="primary" size="md" onClick={onReload}>{t({ id: 'crash-reload' })}</Button>
          <ProseLink href={ISSUES_URL} onClick={() => track('contact-used', { link: 'issues' })}>{t({ id: 'section-issue-label' })}</ProseLink>
          {!confirming && (
            <TextButton onClick={() => setConfirming(true)}>{t({ id: 'crash-reset' })}</TextButton>
          )}
        </div>
        {confirming && (
          <div className="flex flex-col gap-3 rounded-chip bg-danger/10 p-3">
            <p className="text-ui text-danger">{t({ id: 'crash-reset-confirm' })}</p>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  track('storage-cleared');
                  clearStored();
                  reloadEmpty(onReload);
                }}
              >
                {t({ id: 'crash-reset-do' })}
              </Button>
              <TextButton onClick={() => setConfirming(false)}>{t({ id: 'cancel' })}</TextButton>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

interface Props {
  children: ReactNode;
  onReload?: () => void;
}

/** Shows a way forward instead of a blank page when rendering throws. */
export class ErrorBoundary extends Component<Props, { error: unknown }> {
  state = { error: null as unknown };

  static getDerivedStateFromError(error: unknown) {
    return { error };
  }

  componentDidCatch(error: unknown, info: ErrorInfo) {
    track('crashed', crashReport(error, info.componentStack));
    console.error(error, info.componentStack);
  }

  render() {
    if (this.state.error === null) return this.props.children;
    return (
      <Fallback
        message={String(this.state.error)}
        onReload={this.props.onReload ?? (() => window.location.reload())}
      />
    );
  }
}
