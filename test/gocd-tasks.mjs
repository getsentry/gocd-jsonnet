import { test } from "node:test";
import { assert_testdata, get_fixtures } from "./utils/testdata.mjs";

for (const filename of await get_fixtures("gocd-tasks")) {
  test(`render ${filename}`, async () => {
    await assert_testdata(filename);
  });
}
