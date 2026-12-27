# IMPORT-PROOF (script se generate: scripts/generate_proof.py)

Generated: 2026-12-27 15:25 UTC / 2026-12-27 20:55 IST
Git commit: 099754b6e
HEAD file count: **83,009**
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
- PASS: run_agent
- PASS: helpers.settings (deleted, import FAIL hona chahiye)
- PASS: helpers.persist_chat (deleted, import FAIL hona chahiye)
- PASS: helpers.subagents (deleted, import FAIL hona chahiye)
- PASS: helpers.mcp_server (deleted, import FAIL hona chahiye)

## TEST SUITE (poori list, pytest -v)

Result: **======================== 38 passed, 1 warning in 25.40s ========================**

- tests/test_brain.py::BrainTests::test_agent_start_failure_falls_back PASSED [  2%]
- tests/test_brain.py::BrainTests::test_agent_turn_failure_falls_back PASSED [  5%]
- tests/test_brain.py::BrainTests::test_core_reply_used PASSED             [  7%]
- tests/test_brain.py::BrainTests::test_empty_text PASSED                  [ 10%]
- tests/test_brain.py::BrainTests::test_provider_failure_falls_back PASSED [ 13%]
- tests/test_brain.py::BrainTests::test_start PASSED                       [ 15%]
- tests/test_document_query.py::test_parsers_registry PASSED               [ 18%]
- tests/test_document_query.py::test_text_parser_real_file PASSED          [ 21%]
- tests/test_document_query.py::test_split_text_chunking PASSED            [ 23%]
- tests/test_document_query.py::test_module_exports PASSED                 [ 26%]
- tests/test_e2e_brain.py::test_brain_knowledge_end_to_end PASSED          [ 28%]
- tests/test_e2e_brain.py::test_brain_document_query_end_to_end PASSED     [ 31%]
- tests/test_gateway_parse.py::GatewayTests::test_brain_greets_start PASSED [ 34%]
- tests/test_gateway_parse.py::GatewayTests::test_parse_ignores_non_text PASSED [ 36%]
- tests/test_gateway_parse.py::GatewayTests::test_parse_update_message PASSED [ 39%]
- tests/test_knowledge_tools.py::test_tools_registered_in_core_registry PASSED [ 42%]
- tests/test_knowledge_tools.py::test_knowledge_add_search_live_dispatch PASSED [ 44%]
- tests/test_knowledge_tools.py::test_knowledge_delete_live_dispatch PASSED [ 47%]
- tests/test_knowledge_tools.py::test_document_query_live_dispatch_real_file PASSED [ 50%]
- tests/test_knowledge_tools.py::test_dispatch_errors_normalized PASSED    [ 52%]
- tests/test_memory.py::MemoryTests::test_clear PASSED                     [ 55%]
- tests/test_memory.py::MemoryTests::test_roundtrip_and_limit PASSED       [ 57%]
- tests/test_memory.py::ToolTests::test_brain_forget PASSED                [ 60%]
- tests/test_memory.py::ToolTests::test_help_lists_core_toolsets PASSED    [ 63%]
- tests/test_skills_loader.py::test_sync_seeds_bundled_and_scan_finds_them PASSED [ 65%]
- tests/test_skills_loader.py::test_load_skill_payload_reads_real_skill PASSED [ 68%]
- tests/test_skills_loader.py::test_load_missing_skill_returns_none PASSED [ 71%]
- tests/test_skills_loader.py::test_batch1_skills_load_through_loader PASSED [ 73%]
- tests/test_task_scheduler.py::test_task_schedule_crontab PASSED          [ 76%]
- tests/test_task_scheduler.py::test_scheduled_task_next_run PASSED        [ 78%]
- tests/test_task_scheduler.py::test_task_plan_flow PASSED                 [ 81%]
- tests/test_task_scheduler.py::test_scheduler_list_roundtrip PASSED       [ 84%]
- tests/test_vector_db.py::test_import PASSED                              [ 86%]
- tests/test_vector_db.py::test_insert_and_search PASSED                   [ 89%]
- tests/test_vector_db.py::test_search_threshold_filters_noise PASSED      [ 92%]
- tests/test_vector_db.py::test_metadata_filter_search PASSED              [ 94%]
- tests/test_vector_db.py::test_delete_documents PASSED                    [ 97%]
- tests/test_vector_db.py::test_format_and_normalizer PASSED               [100%]

## SUITE BREAKUP (per file, is round ka proof)

- tests/test_brain.py: 6
- tests/test_document_query.py: 4
- tests/test_e2e_brain.py: 2
- tests/test_gateway_parse.py: 3
- tests/test_knowledge_tools.py: 5
- tests/test_memory.py: 4
- tests/test_skills_loader.py: 4
- tests/test_task_scheduler.py: 4
- tests/test_vector_db.py: 6
- TOTAL: 38

History: r7-era 13 (brain 6 + gateway_parse 3 + memory 4) -> r8 +18 (vector_db 6, task_scheduler 4, skills_loader 4, document_query 4) = 31 -> r8.1 +5 (knowledge_tools) = 36 -> r8.2 +2 (e2e brain) = 38. Kuch gaya nahi, sirf badha: naye tools ka har batch apne tests ke saath aata hai.

## SKILLS LOADER: asal code path

- agent/skill_commands.py (module) MAX_HOME=-
- tools/skills_sync.py:470 (atomic_write_text)
- tools/skills_sync.py:1204 (dataclass)
- tools/skills_sync.py:200 (dir_hash)
- tools/skills_sync.py:368 (field)
- tools/skills_sync.py:730 (get_bundled_skills_dir)
- tools/skills_sync.py:250 (get_max_home)
- tools/skills_sync.py:725 (get_optional_skills_dir)
- tools/skills_sync.py:38 (is_excluded_skill_path)
- tools/skills_sync.py:267 (local_reference_additions)
- tools/skills_sync.py:241 (read_reference_inventory)
- tools/skills_sync.py:252 (read_skill_name)
- tools/skills_sync.py:262 (reference_paths)
- tools/skills_sync.py:502 (sync_skills)
- tools/skills_sync.py:254 (write_reference_inventory)
- agent/skill_commands.py:193 (ambiguous_skill_label)
- agent/skill_commands.py:991 (build_preloaded_skills_prompt)
- agent/skill_commands.py:881 (build_skill_invocation_message)
- agent/skill_commands.py:921 (build_stacked_skill_invocation_message)
- agent/skill_commands.py:59 (can_read_skills)
- agent/skill_commands.py:1812 (extract_user_instruction_from_skill_message)
- agent/skill_commands.py:211 (format_missing_skills)
- agent/skill_commands.py:791 (get_interactive_skill_commands)
- agent/skill_commands.py:701 (get_plugin_skill_commands)
- agent/skill_commands.py:645 (get_skill_commands)
- agent/skill_commands.py:693 (invalidate_plugin_skill_commands)
- agent/skill_commands.py:145 (preprocess_skill_content)
- agent/skill_commands.py:687 (published_skill_signature)
- agent/skill_commands.py:819 (reload_skills)
- agent/skill_commands.py:1019 (resolve_auto_load_skills)
- agent/skill_commands.py:860 (resolve_skill_command_key)
- agent/skill_commands.py:452 (scan_skill_commands)
- agent/skill_commands.py:367 (skill_command_collision_note)
- agent/skill_commands.py:682 (skill_commands_reload_generation)
- agent/skill_commands.py:106 (skills_loaded_by_scaffold)
- agent/skill_commands.py:80 (slugify_skill_name)
- agent/skill_commands.py:900 (split_stacked_skill_commands)

## DEPENDENCIES (scheduler declared + fresh install)

- requirements.txt: 843e666a1037 (crontab==1.0.1 declared)
- fresh install proof: scripts/fresh_install_proof.txt (venv install + suite green)

