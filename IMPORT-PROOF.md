# IMPORT-PROOF (script se generate: scripts/generate_proof.py)

Generated: 2026-12-27 15:00 UTC / 2026-12-27 20:30 IST
Git commit: d05b7afa3
HEAD file count: **83,003**
Working tree: clean (sirf IMPORT-PROOF.md update hoga, wahi expected)

## IMPORT-OK (asli check, sys.executable se)

- PASS: max
- PASS: max.core.brain
- PASS: max_cli
- PASS: mindflow
- PASS: browser_engine
- PASS: browser_engine.skills
- PASS: helpers.task_scheduler
- PASS: agent.skill_commands
- PASS: helpers.vector_db
- PASS: tools.knowledge_tools
- PASS: helpers.settings (deleted, import FAIL hona chahiye)
- PASS: helpers.persist_chat (deleted, import FAIL hona chahiye)
- PASS: helpers.subagents (deleted, import FAIL hona chahiye)
- PASS: helpers.mcp_server (deleted, import FAIL hona chahiye)

## TEST SUITE (poori list, pytest -v)

Result: **======================== 36 passed, 1 warning in 12.74s ========================**

- tests/test_brain.py::BrainTests::test_agent_start_failure_falls_back PASSED [  2%]
- tests/test_brain.py::BrainTests::test_agent_turn_failure_falls_back PASSED [  5%]
- tests/test_brain.py::BrainTests::test_core_reply_used PASSED             [  8%]
- tests/test_brain.py::BrainTests::test_empty_text PASSED                  [ 11%]
- tests/test_brain.py::BrainTests::test_provider_failure_falls_back PASSED [ 13%]
- tests/test_brain.py::BrainTests::test_start PASSED                       [ 16%]
- tests/test_document_query.py::test_parsers_registry PASSED               [ 19%]
- tests/test_document_query.py::test_text_parser_real_file PASSED          [ 22%]
- tests/test_document_query.py::test_split_text_chunking PASSED            [ 25%]
- tests/test_document_query.py::test_module_exports PASSED                 [ 27%]
- tests/test_gateway_parse.py::GatewayTests::test_brain_greets_start PASSED [ 30%]
- tests/test_gateway_parse.py::GatewayTests::test_parse_ignores_non_text PASSED [ 33%]
- tests/test_gateway_parse.py::GatewayTests::test_parse_update_message PASSED [ 36%]
- tests/test_knowledge_tools.py::test_tools_registered_in_core_registry PASSED [ 38%]
- tests/test_knowledge_tools.py::test_knowledge_add_search_live_dispatch PASSED [ 41%]
- tests/test_knowledge_tools.py::test_knowledge_delete_live_dispatch PASSED [ 44%]
- tests/test_knowledge_tools.py::test_document_query_live_dispatch_real_file PASSED [ 47%]
- tests/test_knowledge_tools.py::test_dispatch_errors_normalized PASSED    [ 50%]
- tests/test_memory.py::MemoryTests::test_clear PASSED                     [ 52%]
- tests/test_memory.py::MemoryTests::test_roundtrip_and_limit PASSED       [ 55%]
- tests/test_memory.py::ToolTests::test_brain_forget PASSED                [ 58%]
- tests/test_memory.py::ToolTests::test_help_lists_core_toolsets PASSED    [ 61%]
- tests/test_skills_loader.py::test_sync_seeds_bundled_and_scan_finds_them PASSED [ 63%]
- tests/test_skills_loader.py::test_load_skill_payload_reads_real_skill PASSED [ 66%]
- tests/test_skills_loader.py::test_load_missing_skill_returns_none PASSED [ 69%]
- tests/test_skills_loader.py::test_batch1_skills_load_through_loader PASSED [ 72%]
- tests/test_task_scheduler.py::test_task_schedule_crontab PASSED          [ 75%]
- tests/test_task_scheduler.py::test_scheduled_task_next_run PASSED        [ 77%]
- tests/test_task_scheduler.py::test_task_plan_flow PASSED                 [ 80%]
- tests/test_task_scheduler.py::test_scheduler_list_roundtrip PASSED       [ 83%]
- tests/test_vector_db.py::test_import PASSED                              [ 86%]
- tests/test_vector_db.py::test_insert_and_search PASSED                   [ 88%]
- tests/test_vector_db.py::test_search_threshold_filters_noise PASSED      [ 91%]
- tests/test_vector_db.py::test_metadata_filter_search PASSED              [ 94%]
- tests/test_vector_db.py::test_delete_documents PASSED                    [ 97%]
- tests/test_vector_db.py::test_format_and_normalizer PASSED               [100%]

## SKILLS LOADER: asal code path

- agent/skill_commands.py:? (get_tool_definitions - skills scan)
- agent/skill_commands.py (module) MAX_HOME=?
- tools/skills_sync.py:502 (sync_skills)

## DEPENDENCIES (scheduler declared + fresh install)

- requirements.txt: 6c4c3ecc7cec (crontab==1.0.1 declared)
- fresh install proof: scripts/fresh_install_proof.txt (venv install + suite green)

