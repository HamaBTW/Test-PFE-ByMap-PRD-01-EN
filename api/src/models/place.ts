import { Schema, model, type Types } from 'mongoose';

export interface City {
  _id: Types.ObjectId;
  name: string;
}

export interface Zone {
  _id: Types.ObjectId;
  name: string;
  cityId: Types.ObjectId;
}

export const CityModel = model(
  'City',
  new Schema<City>({ name: { type: String, required: true, unique: true } }),
  'cities',
);

export const ZoneModel = model(
  'Zone',
  new Schema<Zone>({
    name: { type: String, required: true },
    cityId: { type: Schema.Types.ObjectId, ref: 'City', required: true, index: true },
  }),
  'zones',
);
