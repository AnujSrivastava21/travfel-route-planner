/**
 * PERMITS that Indian citizens need for a road trip. Rules change: check them now and then (checked December 2026).
 *   need   : 'all'  = everyone from another state needs an Inner Line Permit to enter the state
 *            'some' = only for the places that are named
 *            'fee'  = no permit, but a fee is paid before visiting the places that are named
 *   link   : the official website
 * The borders of the states are in permitAreas.json: { [state]: { label: [lat, lng], rings: [[[lat, lng], …]] } }, made from
 * the state and district maps of DataMeet India (CC BY 4.0) and simplified to about 400 m. The credit is on the map (RouteMap.jsx).
 * Foreign visitors have other rules, and islands are left out, because no road goes there.
 */
export const PERMITS = [
  { state: 'Arunachal Pradesh', need: 'all', link: 'https://eilp.arunachal.gov.in/' },
  { state: 'Nagaland', need: 'all', link: 'https://ilp.nagaland.gov.in/' }, // Dimapur too, since 2024
  { state: 'Manipur', need: 'all', link: 'https://manipurilponline.mn.gov.in/' },
  { state: 'Mizoram', need: 'all', link: 'https://ilp.mizoram.gov.in/' },
  { state: 'Sikkim', need: 'some', places: 'Nathula, Tsomgo, Zuluk, Lachen, Lachung, Gurudongmar', link: 'https://www.sikkimtourism.gov.in/' },
  { state: 'Ladakh', need: 'fee', places: 'Nubra, Pangong, Tso Moriri, Hanle', link: 'https://www.lahdclehpermit.in/' },
];
