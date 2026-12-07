export const worldCountries = {
  china: { name: 'China', place: 'da China', regions: { leste: 'Leste', centro: 'Centro', oeste: 'Oeste', nordeste: 'Nordeste' } },
  russia: { name: 'Rússia', place: 'da Rússia', regions: {
    central: 'Central', noroeste: 'Noroeste', sul: 'Sul', 'caucaso-norte': 'Cáucaso do Norte',
    volga: 'Volga', urais: 'Urais', siberia: 'Sibéria', 'extremo-oriente': 'Extremo Oriente',
  } },
  eua: { name: 'EUA', place: 'dos EUA', regions: { nordeste: 'Nordeste', 'meio-oeste': 'Meio-Oeste', sul: 'Sul', oeste: 'Oeste' } },
};

export function worldLocation(country, worldRegion) {
  if (typeof country !== 'string' || !Object.hasOwn(worldCountries, country)) return null;
  return { country, ...(typeof worldRegion === 'string' && Object.hasOwn(worldCountries[country].regions, worldRegion) ? { worldRegion } : {}) };
}

export function worldFilter(value) {
  if (typeof value !== 'string') return null;
  const [country, ...parts] = value.split('-');
  const subregion = parts.join('-');
  const location = worldLocation(country, subregion);
  if (!location || (parts.length && !location.worldRegion)) return null;
  return location;
}
