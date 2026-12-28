import { useState } from 'react';
import { STORAGE } from '@/config/storageKeys.js';
import { useNightDrive } from '@/features/day-night/useNightDrive.js';
import FamousPlaces from '@/features/famous-places/FamousPlaces.jsx';
import RouteMap from '@/features/map/RouteMap.jsx';
import NearbyButtons from '@/features/nearby/NearbyButtons.jsx';
import NearbyList from '@/features/nearby/NearbyList.jsx';
import { useNearby } from '@/features/nearby/useNearby.js';
import PhotoCredits from '@/features/photo-credits/PhotoCredits.jsx';
import PhotoCreditsLink from '@/features/photo-credits/PhotoCreditsLink.jsx';
import RecentPlans from '@/features/recent-plans/RecentPlans.jsx';
import { useRecentPlans } from '@/features/recent-plans/useRecentPlans.js';
import ChangeTripBar from '@/features/search/ChangeTripBar.jsx';
import SearchCard from '@/features/search/SearchCard.jsx';
import TopBar from '@/features/top-bar/TopBar.jsx';
import WelcomeTour from '@/features/tour/WelcomeTour.jsx';
import TripLine from '@/features/trip-line/TripLine.jsx';
import SharedNote from '@/features/trip/SharedNote.jsx';
import TripCard from '@/features/trip/TripCard.jsx';
import TripSheet from '@/features/trip/TripSheet.jsx';
import OfflineNote from '@/shared/components/OfflineNote.jsx';
import Toast from '@/shared/components/Toast.jsx';
import { useOnline } from '@/shared/hooks/useOnline.js';
import { useTheme } from '@/shared/hooks/useTheme.js';
import { useToast } from '@/shared/hooks/useToast.js';
import { placeId } from '@/shared/lib/place.js';
import { hasTrip } from '@/shared/lib/shareTrip.js';
import { load, save } from '@/shared/lib/storage.js';
import { tidyName } from './hooks/tidyPlaces.js';
import { useChosenPlace } from './hooks/useChosenPlace.js';
import { useKnownPlaces } from './hooks/useKnownPlaces.js';
import { useTrip } from './hooks/useTrip.js';
import './App.css';

const NO_STOPS = []; // one shared empty list, so the map does not redraw on every render

/**
 * The whole screen: which cards there are, and what they get.
 * What happens to the trip is in hooks/useTrip.js. How a card looks is in its own folder under features/.
 */
export default function App() {
  const [theme, toggleTheme] = useTheme();
  const [toast, showToast] = useToast();
  const online = useOnline();
  const { places, rememberPlace } = useKnownPlaces();
  const recent = useRecentPlans({ tidyName, showToast });
  const trip = useTrip({ recent, rememberPlace, showToast });
  const nearby = useNearby({ road: trip.road, tripKey: trip.tripKey });
  const night = useNightDrive({ path: nearby.path, line: trip.freshRoad ? nearby.line : null, clock: trip.clock, stops: trip.stops, road: trip.freshRoad, times: trip.times });
  const chosen = useChosenPlace({ tripKey: trip.tripKey, nearby, stops: trip.stops, removeStop: trip.removeStop, showToast });
  const [creditsOpen, setCreditsOpen] = useState(false); // the list of photographers
  const [tourOpen, setTourOpen] = useState(() => !load(STORAGE.tourSeen, false) && !hasTrip(window.location.hash)); // a shared trip is shown first

  const { shown, famous } = trip;
  const openCredits = () => setCreditsOpen(true);

  function closeTour() {
    setTourOpen(false);
    save(STORAGE.tourSeen, true);
  }

  return (
    <div className={`app${trip.changingTrip ? ' changing-trip' : ''}`} data-theme={theme}>
      <TopBar theme={theme} onToggleTheme={toggleTheme} onOpenTour={() => setTourOpen(true)} />

      {creditsOpen && <PhotoCredits onClose={() => setCreditsOpen(false)} />}
      {tourOpen && <WelcomeTour onClose={closeTour} />}

      <RouteMap
        from={shown ? trip.from : null}
        to={shown ? trip.to : null}
        stops={shown ? trip.stops : NO_STOPS}
        road={trip.road}
        roadFailed={Boolean(trip.roadError)}
        night={shown ? night : null}
        focus={shown ? chosen.focus : null}
        onPick={chosen.showPlace}
        sheet={shown ? chosen.sheet : null}
      />

      <SearchCard
        cities={places}
        fromText={trip.fromText}
        toText={trip.toText}
        setFromText={(text) => trip.typePlace('from', text)}
        setToText={(text) => trip.typePlace('to', text)}
        setFrom={(city) => trip.choosePlace('from', city)}
        setTo={(city) => trip.choosePlace('to', city)}
        onSwap={trip.swap}
        sameCity={trip.sameCity}
        ready={trip.canSearch}
        onSearch={trip.search}
        onLookupFrom={(text, city) => trip.findPlace(text, 'from', city)}
        onLookupTo={(text, city) => trip.findPlace(text, 'to', city)}
        onNew={trip.newTrip}
        city={trip.city}
        onBack={shown && trip.changingTrip ? () => trip.setChangingTrip(false) : null}
      >
        {famous.open && (
          <FamousPlaces key={famous.key} city={famous.city} items={famous.items} isAdded={famous.isAdded} onToggle={famous.toggle} onCredits={openCredits} />
        )}
      </SearchCard>

      {shown && !trip.changingTrip && <ChangeTripBar from={trip.from} to={trip.to} onOpen={() => trip.setChangingTrip(true)} />}

      {!online && <OfflineNote />}
      {toast && <Toast key={toast.message} message={toast.message} saved={toast.saved} />}

      {shown && (
        <TripSheet loading={trip.waiting} size={chosen.sheet} setSize={chosen.setSheet}>
          {trip.viewingShared && <SharedNote replaces={trip.replacesSaved} onSave={trip.saveShared} />}
          <TripCard
            key={`${trip.from.name}|${trip.to.name}`}
            from={trip.from}
            to={trip.to}
            stops={trip.stops}
            endLocal={trip.endLocal}
            places={places}
            clock={trip.clock}
            times={trip.times}
            night={night}
            onLeave={trip.setLeave}
            onStay={trip.setStay}
            road={trip.freshRoad}
            roadLoading={trip.roadLoading}
            roadError={trip.roadError}
            onAdd={trip.addStop}
            onRemove={trip.removeStop}
            onAddLocal={trip.addLocal}
            onRemoveLocal={trip.removeLocal}
            getLink={trip.getLink}
            showToast={showToast}
          />
          <TripLine
            line={trip.freshRoad ? nearby.line : null}
            times={trip.times}
            night={night}
            found={nearby.strip}
            kind={nearby.kind}
            focus={chosen.focus}
            onPick={chosen.showPlace}
            onClose={chosen.closePlace}
            loading={trip.waiting}
          >
            <NearbyButtons nearby={nearby} onToggle={chosen.toggleKind} />
          </TripLine>
          <NearbyList
            nearby={nearby}
            focus={chosen.focus}
            onShow={chosen.showPlace}
            isStop={(p) => trip.stops.some((s) => s.id === placeId(p))}
            onAdd={(p) => trip.addStop({ name: p.name, address: p.address, lat: p.lat, lng: p.lng, poi: true, kind: nearby.kind })}
            onRemove={(p) => trip.removeStop(placeId(p))}
          />
        </TripSheet>
      )}

      <RecentPlans plans={recent.plans} onOpen={trip.openPlan} onRemove={recent.remove} onStar={recent.star} onRename={recent.rename} warning={recent.warning} saved={recent.saved} />
      <PhotoCreditsLink onOpen={openCredits} />
    </div>
  );
}
