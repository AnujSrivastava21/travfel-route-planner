import { useI18n } from '@/i18n/I18n.jsx';
import Icon from '@/shared/components/Icon.jsx';
import { fmtDur } from '@/shared/lib/format.js';
import { NO_TIME } from './journeySteps.js';
import './CodeChip.css';
import './JourneyStep.css';

/**
 * One line between the cities of a trip by train, flight or bus: a station with its code, the ride, or a drive.
 * Used on the trip card and in the plan.   step: from journeySteps.js   mode: its icon
 */
export default function JourneyStep({ step, mode, showTime = true }) {
  const { t } = useI18n();
  if ('place' in step) {
    return (
      <li className="step-place" data-no-translate>
        <span className="step-icon"><Icon name={mode} size={11} /></span>
        <span>{step.place ? step.place.name : t(mode === 'bus' ? 'reachNoBus' : 'reachNone')}</span>
        {step.place?.code && <span className="code-chip" dir="ltr">{step.place.code}</span>}
      </li>
    );
  }
  if (step.ride) return <li className="stops-leg step-ride"><i />{showTime ? t(NO_TIME[step.ride]) : t(step.ride === 'train' ? 'reachTrain' : 'reachFlight')}</li>;
  if (!step.km) return null;
  return <li className="stops-leg step-drive">↓ <bdi dir="ltr">{step.km}{showTime && step.minutes != null && ` · ${fmtDur(step.minutes)}`}</bdi></li>;
}
