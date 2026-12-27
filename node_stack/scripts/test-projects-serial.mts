process.env.MAX_TEST_PROJECTS_SERIAL = "1";
process.env.MAX_VITEST_MAX_WORKERS = "1";

await import("./test-projects.mts");
