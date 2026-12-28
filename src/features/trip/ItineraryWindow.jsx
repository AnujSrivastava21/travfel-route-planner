import Icon from '@/shared/components/Icon.jsx';
import Itinerary from './Itinerary.jsx';
import './ItineraryWindow.css';

/** The plan in a window, with buttons to share or download it as a picture. */
export default function ItineraryWindow({ rows, leave, road, onShare, onDownload, onClose }) {
  return (
    <div className="stops-modal" role="dialog" aria-modal="true" aria-label="Itinerary" onClick={onClose}>
      <div className="stops-modal-card" onClick={(e) => e.stopPropagation()}>
        <Itinerary rows={rows} leave={leave} road={road} />
        <div className="stops-modal-actions">
          <button type="button" onClick={onShare} aria-label="Share" title="Share">
            <Icon name="share" size={20} />
          </button>
          <button type="button" onClick={onDownload} aria-label="Download" title="Download">
            <Icon name="download" size={20} />
          </button>
          <button type="button" className="ghost" onClick={onClose} aria-label="Close" title="Close">
            <Icon name="close" size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}
