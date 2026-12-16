import { test } from "./utils/test.mjs";
import { assert_testdata, get_fixtures } from "./utils/testdata.mjs";

for (const filename of await get_fixtures("gocd-pipelines")) {
  test(`render ${filename}`, async (assert) => {
    await assert_testdata(assert, filename);
  });
}
