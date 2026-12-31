// Numbers only, so two presets can be interpolated (day-night transitions).
// azimuth: degrees from the camera side (+z) towards +x. elevation: degrees above the horizon.
const P = (sunK, sun, azimuth, elevation, hemi, env, exposure, top, horizon, fog, o = {}) =>
  ({ sunK, sun, azimuth, elevation, hemi, env, exposure, top, horizon, fog, lamps: 0, shafts: 0, indoor: false, weather: 'clear', ...o });

export function registerLighting(r) {
  const L = (n, d) => r.lighting.register(n, d);
  L('morning', P(4800, 2.8, -28, 46, .95, .65, 1.0, '#6f9fd6', '#f1dcc4', .012, { shafts: .35 }));
  L('midday', P(5600, 3.0, 25, 62, .8, .6, .86, '#4f8ad0', '#cfe2f2', .006));
  L('goldenHour', P(3200, 3.0, -65, 14, .6, .5, .95, '#6d8fc4', '#ffc98a', .016, { shafts: .7 }));
  L('sunset', P(2500, 2.4, -75, 7, .85, .6, 1.08, '#4a4f8c', '#ff9466', .018, { shafts: .6, lamps: .5 }));
  L('cloudy', P(7000, 1.0, 20, 55, 1.35, .65, .9, '#8d9bab', '#c9d0d6', .022));
  L('rainy', P(7500, .6, 20, 50, 1.2, .55, .9, '#5d6873', '#9aa4ad', .04, { weather: 'rain', lamps: .6 }));
  L('night', P(8500, .45, -30, 40, .32, .28, 1.05, '#070b18', '#1c2743', .022, { lamps: 1 }));
  L('indoorWarm', P(3400, 1.5, 28, 50, .95, .5, .98, '#3a3128', '#8a7560', 0, { indoor: true, lamps: 1 }));
  L('indoorFluorescent', P(5200, 1.5, -20, 62, 1.15, .65, .95, '#c9d3da', '#e8eef0', 0, { indoor: true, lamps: .8 }));
  L('cinematicDramatic', P(3600, 3.4, -80, 26, .28, .25, .96, '#141a28', '#5a4638', .02, { shafts: .8, lamps: .7 }));
}
export const TIME_OF_DAY = { dawn: 'morning', morning: 'morning', noon: 'midday', afternoon: 'midday', golden: 'goldenHour', evening: 'sunset', night: 'night' };
export const WEATHER = ['clear', 'cloudy', 'rain', 'fog', 'wind'];
