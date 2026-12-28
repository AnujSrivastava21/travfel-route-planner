import { useI18n } from '@/i18n/I18n.jsx';
import Icon from '@/shared/components/Icon.jsx';
import './PermitNote.css';

const TITLE = { all: 'permitAll', some: 'permitSome', fee: 'permitFee' };

/** Which states on the road ask for a permit, and the official website for it. plain: without buttons, for the plan. */
export default function PermitNote({ permits, plain = false }) {
  const { t } = useI18n();
  if (!permits.length) return null;
  return (
    <div className="permit-note" data-no-translate>
      <ul>
        {permits.map(({ state, need, places, link }) => (
          <li key={state}>
            <Icon name="warning" size={15} />
            <span>
              <b>{state}</b> {t(TITLE[need])}
              {places && <small>{places}</small>}
            </span>
            {!plain && <a href={link} target="_blank" rel="noreferrer" title={link}>{t(need === 'some' ? 'permitInfo' : need === 'fee' ? 'permitPay' : 'permitApply')}</a>}
          </li>
        ))}
      </ul>
      <p>{t('permitCheck')}</p>
    </div>
  );
}
