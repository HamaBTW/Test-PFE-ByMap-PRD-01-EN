import { Router } from 'express';
import { CityModel, ZoneModel } from '../models/place.js';

/** Cities with their zones, for the filters and the campaign form. */
export const cityRoutes = Router().get('/', async (_req, res) => {
  const [cities, zones] = await Promise.all([
    CityModel.find().sort({ name: 1 }).lean(),
    ZoneModel.find().sort({ name: 1 }).lean(),
  ]);
  res.json({
    items: cities.map((city) => ({
      id: city._id.toString(),
      name: city.name,
      zones: zones
        .filter((zone) => zone.cityId.equals(city._id))
        .map((zone) => ({ id: zone._id.toString(), name: zone.name })),
    })),
  });
});
