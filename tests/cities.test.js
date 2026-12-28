/** The city list under From and To, with a fake Google. */
import test from 'node:test';
import assert from 'node:assert/strict';

process.env.GOOGLE_MAPS_API_KEY = 'test';
const { citiesController } = await import('../server/controllers/cities.controller.js');
const { placesController } = await import('../server/controllers/places.controller.js');

const asked = [];
globalThis.fetch = async (url, options = {}) => {
  asked.push({ url: String(url), body: options.body && JSON.parse(options.body) });
  const answer = String(url).includes('geocode')
    ? { status: 'OK', results: [{ address_components: [], geometry: { location: { lat: 27.18, lng: 78.01 } } }] }
    : { suggestions: [
        { placePrediction: { placeId: 'ChIJagra12345', structuredFormat: { mainText: { text: 'Agra' }, secondaryText: { text: 'Uttar Pradesh, India' } } } },
        { placePrediction: { placeId: 'ChIJdelhi1234', structuredFormat: { mainText: { text: 'Delhi' }, secondaryText: { text: 'India' } } } },
        { queryPrediction: {} },
      ] };
  return { ok: true, status: 200, json: async () => answer };
};
const ask = (controller, query) => controller(new URLSearchParams(query));

test('cities come with their state, only from India, and Google is asked once for the same letters', async () => {
  const first = await ask(citiesController, 'q=Agr');
  assert.deepEqual(first.body.cities, [
    { id: 'ChIJagra12345', name: 'Agra', state: 'Uttar Pradesh' },
    { id: 'ChIJdelhi1234', name: 'Delhi', state: '' },
  ]);
  assert.deepEqual(asked[0].body.includedRegionCodes, ['in']);
  await ask(citiesController, 'q= agr ');
  assert.equal(asked.length, 1);
  assert.equal((await ask(citiesController, 'q=')).status, 400);
});

test('a picked city is found by its id', async () => {
  const { body } = await ask(placesController, 'q=Agra&id=ChIJagra12345');
  assert.deepEqual(body, { name: 'Agra', lat: 27.18, lng: 78.01 });
  assert.match(asked.at(-1).url, /place_id=ChIJagra12345/);
  assert.equal((await ask(placesController, 'q=Agra&id=a%26key')).status, 400);
});
