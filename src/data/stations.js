/**
 * STATIONS & BUS STOPS — one train station and one bus stop per city.
 * Shown on the map when you hover a train or bus leg.
 *
 * Coordinates are APPROXIMATE sample values. Check them on a map and correct
 * them here, or replace with data from IRCTC / RedBus later.
 * Key = city name from cities.js.
 */
export const STATIONS = {
  Prayagraj: {
    train: { name: 'Prayagraj Junction', lat: 25.4704, lng: 81.8335 },
    bus: { name: 'Prayagraj Roadways Bus Stand', lat: 25.4438, lng: 81.8355 },
  },
  Varanasi: {
    train: { name: 'Varanasi Junction', lat: 25.3265, lng: 83.0067 },
    bus: { name: 'Varanasi Cantt Bus Stand', lat: 25.3105, lng: 82.9765 },
  },
  Lucknow: {
    train: { name: 'Lucknow Charbagh', lat: 26.8318, lng: 80.9216 },
    bus: { name: 'Alambagh Bus Terminal', lat: 26.8118, lng: 80.888 },
  },
  Delhi: {
    train: { name: 'New Delhi Railway Station', lat: 28.6431, lng: 77.2197 },
    bus: { name: 'Kashmere Gate ISBT', lat: 28.6679, lng: 77.228 },
  },
  Kalka: {
    train: { name: 'Kalka Railway Station', lat: 30.8415, lng: 76.9437 },
    bus: { name: 'Kalka Bus Stand', lat: 30.8428, lng: 76.9462 },
  },
  Chandigarh: {
    train: { name: 'Chandigarh Railway Station', lat: 30.6942, lng: 76.8566 },
    bus: { name: 'Chandigarh ISBT Sector 17', lat: 30.7399, lng: 76.7822 },
  },
  Shimla: {
    train: { name: 'Shimla Railway Station (toy train)', lat: 31.0931, lng: 77.1617 },
    bus: { name: 'Shimla Bus Stand (ISBT)', lat: 31.1048, lng: 77.1734 },
  },
  Mumbai: {
    train: { name: 'Chhatrapati Shivaji Maharaj Terminus', lat: 18.9398, lng: 72.8355 },
    bus: { name: 'Mumbai Central Bus Depot', lat: 18.9712, lng: 72.8196 },
  },
};
