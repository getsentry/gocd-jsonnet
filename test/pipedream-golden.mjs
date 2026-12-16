import { test } from "./utils/test.mjs";
import {
  assert_testdata,
  assert_gocd_structure,
  get_fixtures,
} from "./utils/testdata.mjs";

for (const filename of await get_fixtures("pipedream")) {
  test(`render ${filename} as multiple files`, async (assert) => {
    await assert_testdata(assert, filename, true);
    await assert_gocd_structure(assert, filename, true);
  });

  test(`render ${filename} as a single file`, async (assert) => {
    await assert_testdata(assert, filename, false);
    await assert_gocd_structure(assert, filename, false);
  });
}
