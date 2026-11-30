import { describe, expect, it, jest } from '@jest/globals';
import { DatabaseSync } from 'node:sqlite';

jest.mock('expo-sqlite', () => ({}));

import { execMigration } from '../index';
import { schemaMigrations } from '../schema';

type Db = Parameters<typeof execMigration>[0];
const wrap = (db: DatabaseSync) => ({ execAsync: async (sql: string) => db.exec(sql) }) as unknown as Db;
const META = "'2026-01-01','2026-01-01'";

async function databaseAtVersion8(): Promise<DatabaseSync> {
  const db = new DatabaseSync(':memory:');
  db.exec('PRAGMA foreign_keys = ON');
  for (let version = 1; version <= 8; version += 1) await execMigration(wrap(db), schemaMigrations[version]);
  db.exec(`INSERT INTO ingredients (id, name, category, default_unit, created_at, updated_at) VALUES ('i','Luk','Povrće','kom',${META})`);
  db.exec(`INSERT INTO recipes (id, name, base_servings, created_at, updated_at) VALUES ('r','Musaka',4,${META})`);
  db.exec(`INSERT INTO meal_plans (id, week_start, created_at, updated_at) VALUES ('p','2026-11-30',${META})`);
  db.exec(`INSERT INTO meals (id, meal_plan_id, date, meal_type, recipe_id, servings, is_cooked, created_at, updated_at) VALUES ('m','p','2026-11-30','Ručak','r',4,1,${META})`);
  db.exec(`INSERT INTO consumption_logs (id, meal_id, ingredient_id, quantity, unit, consumed_at, created_at, updated_at) VALUES ('c','m','i',2,'kom','2026-11-30',${META})`);
  return db;
}

describe('migrations 9 and 10 on a real SQLite database', () => {
  it('keeps meals and cooking history, and allows a meal without a recipe', async () => {
    const db = await databaseAtVersion8();
    await execMigration(wrap(db), schemaMigrations[9]);
    await execMigration(wrap(db), schemaMigrations[10]);

    expect(db.prepare('SELECT id, recipe_id, is_cooked FROM meals').all()).toEqual([
      expect.objectContaining({ id: 'm', recipe_id: 'r', is_cooked: 1 }),
    ]);
    expect(db.prepare('SELECT COUNT(*) AS n FROM consumption_logs').get()).toMatchObject({ n: 1 });
    db.exec(`INSERT INTO meals (id, meal_plan_id, date, meal_type, recipe_id, servings, created_at, updated_at) VALUES ('note','p','2026-12-01','Večera',NULL,4,${META})`);
    expect(db.prepare('PRAGMA foreign_key_check').all()).toEqual([]);

    // The history row still points at the rebuilt table.
    db.exec("DELETE FROM meals WHERE id = 'm'");
    expect(db.prepare('SELECT COUNT(*) AS n FROM consumption_logs').get()).toMatchObject({ n: 0 });
  });

  it('can run again when its migrations row was lost', async () => {
    const db = await databaseAtVersion8();
    for (const version of [9, 10, 9, 10]) await execMigration(wrap(db), schemaMigrations[version]);
    expect(db.prepare('SELECT COUNT(*) AS n FROM meals').get()).toMatchObject({ n: 1 });
  });
});
