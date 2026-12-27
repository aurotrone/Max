# IMPORT-PROOF (script se generate: scripts/generate_proof.py)

Generated: 2026-12-27 15:47 UTC / 2026-12-27 21:17 IST
Git commit: 55d7d3b68
HEAD file count: **83,010**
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

## TEST SUITE (summary + per-file breakup)

Result: **======================= 217 passed, 1 warning in 26.30s ========================**

## SUITE BREAKUP (per file, is round ka proof)

- tests/test_brain.py: 6
- tests/test_document_query.py: 4
- tests/test_e2e_brain.py: 2
- tests/test_gateway_parse.py: 3
- tests/test_knowledge_tools.py: 5
- tests/test_memory.py: 4
- tests/test_skills_loader.py: 4
- tests/test_task_scheduler.py: 4
- tests/test_tool_modules_import.py: 179
- tests/test_vector_db.py: 6
- TOTAL: 217

History: r7-era 13 (brain 6 + gateway_parse 3 + memory 4) -> r8 +18 (vector_db 6, task_scheduler 4, skills_loader 4, document_query 4) = 31 -> r8.1 +5 (knowledge_tools) = 36 -> r8.2 +2 (e2e brain) = 38 -> r8.3 +179 (tool module import guard) = 217. Kuch gaya nahi, sirf badha: naye tools ka har batch apne tests ke saath aata hai.

## EXCLUDED DIRS (core suite me nahi)

- tests/mindflow, tests/browser_engine, tests/sandbox, tests/a2a (pytest --ignore flags; ye integration dirs core suite se bahar hain, unke subsystems wire hone par alag se chalenge)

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

## DEPENDENCIES (pyproject = source of truth)

- Pins: **32** (pyproject.toml se parse kiya, script khud ginta hai)
- List: pydantic, pydantic_core, mcp, faiss-cpu, langchain, langchain-core, langchain-community, langchain-classic, langchain-protocol, langchain-text-splitters, pypdf, pypdfium2, beautifulsoup4, webcolors, simpleeval, nest-asyncio, crontab, python-dotenv, pytz, ruamel.yaml, numpy, requests, aiohttp, httpx, regex, tiktoken, openpyxl, psutil, openai, fastapi, uvicorn, snowballstemmer
- requirements.txt: 843e666a1037 (sirf pointer: -e .[test])
- test extras: pytest==9.2.0, pytest-asyncio==1.5.0 ([project.optional-dependencies])
- fresh install proof: scripts/fresh_install_proof.txt (venv install + suite green)

