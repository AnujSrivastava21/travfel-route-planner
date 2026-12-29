import { useMemo, useState } from 'react';
import { STORAGE } from '@/config/storageKeys.js';
import FamousPlaces from '@/features/famous-places/FamousPlaces.jsx';
import { useJourney } from '@/features/how-to-reach/useJourney.js';
import { useReach } from '@/features/how-to-reach/useReach.js';
import RouteMap from '@/features/map/RouteMap.jsx';
import NearbyButtons, { kindsFor } from '@/features/nearby/NearbyButtons.jsx';
import NearbyList from '@/features/nearby/NearbyList.jsx';
import { useNearby } from '@/features/nearby/useNearby.js';
import { usePermits } from '@/features/permits/usePermits.js';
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
import { decodePolyline } from '@/shared/lib/polyline.js';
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
  const path = useMemo(() => (trip.road?.encodedPath ? decodePolyline(trip.road.encodedPath) : []), [trip.road?.encodedPath]);
  const permits = usePermits({ path, road: trip.freshRoad });
  const reach = useReach({ from: trip.from, to: trip.to, road: trip.freshRoad, path, ready: trip.shown && Boolean(trip.freshRoad || trip.roadError) });
  const journey = useJourney({ groups: reach.groups, to: trip.to, stops: trip.stops, showToast });
  const { main } = journey; // the train or flight that the screen follows, or null: by road
  const choosing = !reach.groups.length && reach.on.some((mode) => mode !== 'bus') && !trip.roadError; // the stations are not found yet
  const nearby = useNearby({ road: trip.road, tripKey: trip.tripKey });
  const chosen = useChosenPlace({ tripKey: trip.tripKey, nearby, stops: trip.stops, removeStop: trip.removeStop, showToast });
  const [creditsOpen, setCreditsOpen] = useState(false); // the list of photographers
  const [tourOpen, setTourOpen] = useState(() => !load(STORAGE.tourSeen, false) && !hasTrip(window.location.hash)); // a shared trip is shown first

  const { shown, famous } = trip;
  const openCredits = () => setCreditsOpen(true);

  /** Ticks Train, Flight or Bus. An open list of petrol pumps or food belongs to the road before, so it is closed. */
  function toggleReach(mode) {
    if (nearby.kind) chosen.toggleKind(nearby.kind);
    reach.toggle(mode);
  }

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
        road={choosing ? null : trip.road}
        main={main}
        roadFailed={Boolean(trip.roadError)}
        permits={permits}
        reach={journey.groups}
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
            permits={permits}
            reach={{ ...reach, toggle: toggleReach }}
            journey={journey}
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
            groups={journey.groups}
            from={trip.from}
            to={trip.to}
            road={trip.freshRoad}
            line={trip.freshRoad ? nearby.line : null}
            times={trip.times}
            found={nearby.strip}
            kind={nearby.kind}
            focus={chosen.focus}
            onPick={chosen.showPlace}
            onClose={chosen.closePlace}
            loading={trip.waiting}
          >
            <NearbyButtons nearby={nearby} onToggle={chosen.toggleKind} kinds={kindsFor(journey)} />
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
