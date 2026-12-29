import { useI18n } from '@/i18n/I18n.jsx';
import './Logo.css';

/** The "How Can I Go?" logo. The pictures are public/logo.svg and, for the dark theme, public/logo-dark.svg. */
export default function Logo() {
  const { t } = useI18n();
  return <span className="logo" role="img" aria-label={t('brand')} data-no-translate />;
}
