import assert from "node:assert/strict";
import { test } from "node:test";
import { pool } from "../scripts/pool.ts";

/** A job that ends only when the test says so, and whether it has started. */
class Job {
  started = false;
  finish!: (result: string) => void;
  fail!: (error: Error) => void;
  readonly #ended = new Promise<string>((resolve, reject) => {
    this.finish = resolve;
    this.fail = reject;
  });
  readonly run = () => {
    this.started = true;
    return this.#ended;
  };
}

/** Lets every settled promise's callbacks run. */
const settle = () => new Promise((resolve) => setImmediate(resolve));

test("a pool runs no more jobs at once than its size, and starts the next as one ends", async () => {
  const inTurn = pool(2);
  const jobs = [new Job(), new Job(), new Job(), new Job()];
  const started = () => jobs.map((j) => j.started);
  const all = Promise.all(jobs.map((j) => inTurn(j.run)));
  await settle();
  assert.deepEqual(started(), [true, true, false, false]);
  jobs[1]?.finish("second");
  await settle();
  assert.deepEqual(started(), [true, true, true, false]);
  jobs[2]?.finish("third");
  await settle();
  assert.deepEqual(started(), [true, true, true, true]);
  jobs[3]?.finish("fourth");
  jobs[0]?.finish("first");
  // Each caller gets its own job's result, whatever order the jobs end in.
  assert.deepEqual(await all, ["first", "second", "third", "fourth"]);
});

test("a failed job rejects for its caller only, and frees its place", async () => {
  const inTurn = pool(1);
  const [bad, good] = [new Job(), new Job()];
  const failed = assert.rejects(inTurn(bad.run), /broken/);
  const passed = inTurn(good.run);
  bad.fail(new Error("broken"));
  await failed;
  good.finish("ran");
  assert.equal(await passed, "ran");
});
