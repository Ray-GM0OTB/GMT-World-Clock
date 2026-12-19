// Regenerate the bundled data files in web/lib from npm packages.
//   cd scripts && npm i all-the-cities@3 world-atlas@2 && node build-data.js
const fs = require('fs'), path = require('path');
const out = f => path.join(__dirname, '..', 'web', 'lib', f);
const cities = require('all-the-cities');
// city lights: towns of 60,000+ people  [lon, lat, population/1000]
const lights = cities.filter(c => c.population >= 60000)
  .map(c => [+c.loc.coordinates[0].toFixed(2), +c.loc.coordinates[1].toFixed(2), Math.round(c.population / 1000)]);
fs.writeFileSync(out('lights.js'), 'window.LIGHTS=' + JSON.stringify(lights) + ';');
// location search: towns of 5,000+ people, largest first  [name, country, lat, lon]
const places = cities.filter(c => c.population >= 5000).sort((a, b) => b.population - a.population)
  .map(c => [c.name, c.country, +c.loc.coordinates[1].toFixed(3), +c.loc.coordinates[0].toFixed(3)]);
fs.writeFileSync(out('places.js'), 'window.PLACES=' + JSON.stringify(places) + ';');
// country outlines
fs.writeFileSync(out('world.js'), 'window.WORLD=' + fs.readFileSync(require.resolve('world-atlas/countries-50m.json'), 'utf8') + ';');
console.log('lights', lights.length, 'places', places.length);
