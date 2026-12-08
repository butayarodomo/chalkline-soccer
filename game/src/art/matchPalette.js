/**
 * Resolves the cohesive broadcast palette tokens for the active lighting/weather plate.
 */
import { WEATHER_PLATES } from '../config/weatherPlates.js';

export function resolveMatchPalette(state) {
  return WEATHER_PLATES[state.weatherId] ?? WEATHER_PLATES.afternoon;
}
