import Icon from '@/shared/components/Icon.jsx';
import './FlightWay.css';

/** The way of a flight in the bottom card: a curve, and a plane that jumps along it once when it appears. */
export default function FlightWay() {
  return (
    <span className="flight-way" aria-hidden="true">
      <svg viewBox="0 0 100 20" preserveAspectRatio="none">
        <path d="M0 19Q50 -15 100 19" />
      </svg>
      <span><i><Icon name="flight" size={15} /></i></span>
    </span>
  );
}
