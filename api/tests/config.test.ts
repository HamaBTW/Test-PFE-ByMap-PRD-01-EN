import { describe, expect, it } from 'vitest';
import { loadConfig } from '../src/config.js';
import { JWT_SECRET } from './helpers.js';

const uriFrom = (MONGO_URI?: string) => loadConfig({ JWT_SECRET, MONGO_URI }).MONGO_URI;

describe('MONGO_URI', () => {
  it('uses the bundled database when it is empty or missing', () => {
    expect(uriFrom()).toContain('localhost:27018/bymap');
    expect(uriFrom('')).toBe(uriFrom());
  });

  it.each([
    'mongodb://localhost:27017/bymap?directConnection=true',
    'mongodb://user:secret@one:27017,two:27017/bymap?replicaSet=rs0',
    'mongodb+srv://user:secret@cluster.example.net/bymap?retryWrites=true&w=majority',
  ])('accepts an external database: %s', (uri) => {
    expect(uriFrom(uri)).toBe(uri);
  });

  it.each([
    'mongodb+srv://user:secret@cluster.example.net/?appName=demo',
    'mongodb://user:secret@localhost:27017',
    'postgres://user:secret@localhost/bymap',
  ])('refuses an address without a database name or of another kind: %s', (uri) => {
    expect(() => uriFrom(uri)).toThrow('MONGO_URI');
    // The address may contain a password, so the message must not repeat it.
    expect(() => uriFrom(uri)).not.toThrow('secret');
  });
});
