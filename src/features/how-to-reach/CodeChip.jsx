import { useI18n } from '@/i18n/I18n.jsx';
import { copyText } from '@/shared/lib/copyText.js';
import './CodeChip.css';

/** A station or airport code. A tap copies it, to paste it into IRCTC or a flight site. */
export default function CodeChip({ code, showToast }) {
  const { t } = useI18n();
  async function copy() {
    if (await copyText(code)) showToast(t('reachCopied', { code }));
  }
  return (
    <button type="button" className="code-chip" dir="ltr" onClick={copy} aria-label={t('reachCopy', { code })} title={t('reachCopy', { code })}>
      {code}
    </button>
  );
}
