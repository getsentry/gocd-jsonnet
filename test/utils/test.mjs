import { test as nodeTest } from "node:test";
import strictAssert from "node:assert/strict";

const ASSERT_METHODS = ["ok", "equal", "deepEqual", "throws"];

export function test(name, fn) {
  return nodeTest(name, async () => {
    let count = 0;
    const assert = Object.fromEntries(
      ASSERT_METHODS.map((method) => [
        method,
        (...args) => {
          strictAssert[method](...args);
          count++;
        },
      ]),
    );

    await fn(assert);
    strictAssert.ok(count > 0, "No assertions executed");
  });
}
