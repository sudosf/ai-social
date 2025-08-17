import pgPromise from 'pg-promise';

const pgp = pgPromise({});

export const db = pgp(process.env.DB_CONNECTION_STRING ?? '');
