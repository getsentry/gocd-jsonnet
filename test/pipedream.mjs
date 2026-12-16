import { test } from "./utils/test.mjs";
import { render_fixture, get_fixture_content } from "./utils/testdata.mjs";

test("autodeploy: no trigger pipeline", async (assert) => {
  const got = await render_fixture("pipedream/basic-autodeploy.jsonnet", false);
  assert.ok(!got.pipelines["deploy-example"]);
});

test("manual deploy: has trigger pipeline with correct materials", async (assert) => {
  const got = await render_fixture("pipedream/basic-manual.jsonnet", false);
  const trigger = got.pipelines["deploy-example"];

  assert.ok(trigger);
  assert.ok(trigger.materials.init_repo);
  assert.equal(trigger.stages.length, 1);
});

test("generates pipeline per group in correct order", async (assert) => {
  const got = await render_fixture("pipedream/basic-autodeploy.jsonnet", false);

  const pipelineNames = Object.keys(got.pipelines).filter((name) =>
    name.startsWith("deploy-example-"),
  );

  // Should have s4s2, de, us, st (control/snty-tools excluded by default)
  assert.equal(pipelineNames.includes("deploy-example-s4s2"), true);
  assert.equal(pipelineNames.includes("deploy-example-de"), true);
  assert.equal(pipelineNames.includes("deploy-example-us"), true);
  assert.equal(pipelineNames.includes("deploy-example-st"), true);
  assert.equal(pipelineNames.includes("deploy-example-control"), false);
});

test("multi-region group has parallel jobs for each region", async (assert) => {
  const got = await render_fixture("pipedream/basic-autodeploy.jsonnet", false);

  // st group has customer-1, customer-2, customer-7
  const st = got.pipelines["deploy-example-st"];
  const stJobs = Object.keys(st.stages[0].deploy.jobs);
  assert.deepEqual(stJobs.sort(), [
    "deploy-customer-1",
    "deploy-customer-2",
    "deploy-customer-7",
  ]);
});

test("single-region group has one job", async (assert) => {
  const got = await render_fixture("pipedream/basic-autodeploy.jsonnet", false);

  const de = got.pipelines["deploy-example-de"];
  const deJobs = Object.keys(de.stages[0].deploy.jobs);
  // Single-region groups skip the auto-suffix since pipeline_fn is called
  // once and the user-emitted job names are already unique.
  assert.deepEqual(deJobs, ["deploy"]);
});

test("serial mode: pipelines chain sequentially", async (assert) => {
  const got = await render_fixture("pipedream/basic-manual.jsonnet", false);

  // s4s2 depends on trigger
  const s4s2 = got.pipelines["deploy-example-s4s2"];
  assert.ok(s4s2.materials["deploy-example-pipeline-complete"]);

  // de depends on s4s2
  const de = got.pipelines["deploy-example-de"];
  assert.ok(de.materials["deploy-example-s4s2-pipeline-complete"]);

  // us depends on de
  const us = got.pipelines["deploy-example-us"];
  assert.ok(us.materials["deploy-example-de-pipeline-complete"]);
});

test("parallel mode: all pipelines depend on trigger only", async (assert) => {
  const got = await render_fixture("pipedream/parallel-mode.jsonnet", false);

  const s4s2 = got.pipelines["deploy-example-s4s2"];
  const de = got.pipelines["deploy-example-de"];
  const us = got.pipelines["deploy-example-us"];

  // All depend on trigger
  assert.ok(s4s2.materials["deploy-example-pipeline-complete"]);
  assert.ok(de.materials["deploy-example-pipeline-complete"]);
  assert.ok(us.materials["deploy-example-pipeline-complete"]);

  // None depend on each other
  assert.ok(!de.materials["deploy-example-s4s2-pipeline-complete"]);
  assert.ok(!us.materials["deploy-example-de-pipeline-complete"]);
});

test("exclude region: removes job but keeps group", async (assert) => {
  const got = await render_fixture("pipedream/exclude-region.jsonnet", false);

  const st = got.pipelines["deploy-example-st"];
  const jobs = Object.keys(st.stages[0].deploy.jobs);

  assert.equal(jobs.includes("deploy-customer-2"), false);
  assert.equal(jobs.includes("deploy-customer-1"), true);
  assert.equal(jobs.includes("deploy-customer-7"), true);
});

test("exclude all regions in group: skips entire group", async (assert) => {
  const got = await render_fixture(
    "pipedream/exclude-entire-group.jsonnet",
    false,
  );

  assert.ok(!got.pipelines["deploy-example-st"]);
  assert.ok(got.pipelines["deploy-example-de"]);
});

test("include region: adds default-excluded group", async (assert) => {
  const got = await render_fixture(
    "pipedream/include-default-excluded.jsonnet",
    false,
  );

  assert.ok(got.pipelines["deploy-example-control"]);
});

test("rollback pipeline structure", async (assert) => {
  const got = await render_fixture("pipedream/rollback.jsonnet", false);

  const rollback = got.pipelines["rollback-example"];
  assert.ok(rollback);
  assert.equal(rollback.stages.length, 3);
  assert.equal(rollback.environment_variables.ROLLBACK_STAGE, "deploy");
  assert.ok(rollback.environment_variables.REGION_PIPELINE_FLAGS);
  assert.ok(rollback.environment_variables.ALL_PIPELINE_FLAGS);
});

test("rollback: invalid stage errors", (assert) => {
  assert.throws(
    () =>
      get_fixture_content(
        "pipedream/rollback-bad-stage.failing.jsonnet",
        false,
      ),
    /Stage 'this-stage-does-not-exist' does not exist/,
  );
});

test("rollback: invalid final stage errors", (assert) => {
  assert.throws(
    () =>
      get_fixture_content(
        "pipedream/rollback-bad-final-stage.failing.jsonnet",
        false,
      ),
    /Stage 'this-stage-does-not-exist' does not exist/,
  );
});

test("rollback: final_pipeline anchors material on an earlier group", async (assert) => {
  const got = await render_fixture(
    "pipedream/rollback-final-pipeline-override.jsonnet",
    false,
  );

  const rollback = got.pipelines["rollback-example"];
  assert.ok(rollback);
  // Material watches the `us` group's final stage, not the default last group.
  assert.ok(rollback.materials["deploy-example-us-pipeline-complete"]);
  assert.equal(
    rollback.materials["deploy-example-us-pipeline-complete"].pipeline,
    "deploy-example-us",
  );
  assert.equal(
    rollback.materials["deploy-example-us-pipeline-complete"].stage,
    "pipeline-complete",
  );
  // Rollback still re-runs every region pipeline.
  assert.ok(
    rollback.environment_variables.REGION_PIPELINE_FLAGS.includes(
      "deploy-example-st",
    ),
  );
  assert.equal(
    rollback.environment_variables.ALLOW_MISSING_FLAGS,
    "--allow-missing",
  );
});

test("rollback: unknown final_pipeline errors", (assert) => {
  assert.throws(
    () =>
      get_fixture_content(
        "pipedream/rollback-bad-final-pipeline.failing.jsonnet",
        false,
      ),
    /not found in service pipelines/,
  );
});

test("conflicting stage properties across regions errors", (assert) => {
  assert.throws(
    () =>
      get_fixture_content(
        "pipedream/stage-props-conflict.failing.jsonnet",
        false,
      ),
    /conflicting stage properties across regions in group/,
  );
});

test("merged stage objects (missing comma) errors", (assert) => {
  assert.throws(
    () => get_fixture_content("pipedream/merged-stages.failing.jsonnet", false),
    /each stage must have exactly one key/,
  );
});

test("all pipelines end with pipeline-complete stage", async (assert) => {
  const got = await render_fixture("pipedream/basic-autodeploy.jsonnet", false);

  for (const [name, pipeline] of Object.entries(got.pipelines)) {
    const lastStage = pipeline.stages[pipeline.stages.length - 1];
    const lastStageName = Object.keys(lastStage)[0];
    assert.equal(
      lastStageName,
      "pipeline-complete",
      `${name} should end with pipeline-complete`,
    );
  }
});
