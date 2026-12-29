import { PGlite } from "@electric-sql/pglite";
import fs from "node:fs";
import assert from "node:assert/strict";
import { blank, merge } from "../src/model.mjs";
let db = new PGlite();
await db.exec(`create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key);insert into auth.users values ('00000000-0000-0000-0000-000000000001');
create function auth.uid() returns uuid language sql stable as $$ select current_setting('test.uid')::uuid $$;
grant usage on schema auth to authenticated;`);
await db.exec(fs.readFileSync("setup.sql", "utf8"));
await db.exec("set role anon");
await assert.rejects(db.query("select * from cleaning"), /permission denied/);
await assert.rejects(
  db.query("update cleaning set rev=2"),
  /permission denied/,
);
await db.exec(
  "set role authenticated;set test.uid='00000000-0000-0000-0000-000000000002'",
);
assert.equal((await db.query("select * from cleaning")).rows.length, 0);
assert.equal(
  (await db.query("update cleaning set rev=2 returning rev")).rows.length,
  0,
);
await db.exec("set test.uid='00000000-0000-0000-0000-000000000001'");
assert.equal(
  (await db.query("update cleaning set rev=1 where rev=0 returning rev")).rows
    .length,
  1,
);
assert.equal(
  (await db.query("update cleaning set rev=2 where rev=0 returning rev")).rows
    .length,
  0,
);
await assert.rejects(
  db.query("update cleaning set owner=null"),
  /permission denied/,
);
// Images share the owner's protected row. Exercise both read and write as a second user.
const photoDoc = blank();
photoDoc.attachments.pic = {
  id: "pic",
  parent: "room",
  src: "data:image/jpeg;base64,/9j/2Q==",
};
await db.query("update cleaning set data=$1", [JSON.stringify(photoDoc)]);
assert.deepEqual(
  (await db.query("select data from cleaning")).rows[0].data,
  photoDoc,
);
await db.exec("set test.uid='00000000-0000-0000-0000-000000000002'");
assert.equal(
  (await db.query("select data->'attachments' from cleaning")).rows.length,
  0,
);
assert.equal(
  (await db.query("update cleaning set data=null returning rev")).rows.length,
  0,
);
await db.close();
let base = blank(),
  a = blank(),
  b = blank();
a.places.x = { hu: "A" };
b.places.x = { hu: "B" };
a.active = { id: "a" };
b.active = { id: "b" };
const result = merge(base, a, b);
assert.equal(Object.keys(result.conflicts).length, 2);
assert.equal(result.active.id, "b");
console.log("RLS, stale revision, merge OK");
const running = blank();
running.active = { id: "running" };
const ended = structuredClone(running);
ended.visits.running = ended.active;
ended.active = null;
const other = structuredClone(running);
other.notes.y = { hu: "Szivacs" };
const both = merge(running, ended, other);
assert.equal(both.active, null);
assert.equal(both.visits.running.id, "running");
assert.equal(both.notes.y.hu, "Szivacs");
