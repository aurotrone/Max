# IMPORT-PROOF (script se generate: scripts/generate_proof.py)

Generated: 2026-12-28 02:57 UTC / 2026-12-28 08:27 IST
Git commit: 83fd69f0a
HEAD file count: **83,061** (committed state: git ls-tree HEAD se, working tree se nahi)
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
- PASS: helpers.job_loop (deleted, import FAIL hona chahiye)
- PASS: helpers.kvp (deleted, import FAIL hona chahiye)
- PASS: helpers.media_artifacts (deleted, import FAIL hona chahiye)
- PASS: helpers.perplexity_search (deleted, import FAIL hona chahiye)
- PASS: helpers.print_catch (deleted, import FAIL hona chahiye)
- PASS: helpers.rfc_exchange (deleted, import FAIL hona chahiye)
- PASS: helpers.rfc_files (deleted, import FAIL hona chahiye)
- PASS: helpers.self_update (deleted, import FAIL hona chahiye)
- PASS: helpers.skills_cli (deleted, import FAIL hona chahiye)
- PASS: helpers.skills_import (deleted, import FAIL hona chahiye)
- PASS: helpers.state_migration (deleted, import FAIL hona chahiye)
- PASS: helpers.system_packages (deleted, import FAIL hona chahiye)
- PASS: helpers.timed_input (deleted, import FAIL hona chahiye)
- PASS: helpers.virtual_desktop_routes (deleted, import FAIL hona chahiye)
- PASS: helpers.document_query (deleted, import FAIL hona chahiye)
- PASS: helpers.duckduckgo_search (deleted, import FAIL hona chahiye)
- PASS: helpers.ephemeral_images (deleted, import FAIL hona chahiye)
- PASS: helpers.functions (deleted, import FAIL hona chahiye)
- PASS: helpers.migration (deleted, import FAIL hona chahiye)
- PASS: helpers.performance (deleted, import FAIL hona chahiye)
- PASS: helpers.update_check (deleted, import FAIL hona chahiye)

## TEST SUITE (summary + per-file breakup)

Result: **================= 362 passed, 14 warnings in 85.51s (0:01:25) ==================**

## SUITE BREAKUP (per file, is round ka proof)

- tests/test_brain.py: 6
- tests/test_document_query.py: 4
- tests/test_e2e_brain.py: 2
- tests/test_gateway_dashboard_mount.py: 4
- tests/test_gateway_parse.py: 3
- tests/test_knowledge_tools.py: 5
- tests/test_memory.py: 4
- tests/test_plugin_class_tools.py: 10
- tests/test_rest_api.py: 13
- tests/test_skills_loader.py: 6
- tests/test_task_scheduler.py: 4
- tests/test_tool_modules_import.py: 291
- tests/test_vector_db.py: 6
- tests/test_web_server.py: 4
- TOTAL: 362

History: r7-era 13 (brain 6 + gateway_parse 3 + memory 4) -> r8 +18 (vector_db 6, task_scheduler 4, skills_loader 4, document_query 4) = 31 -> r8.1 +5 (knowledge_tools) = 36 -> r8.2 +2 (e2e brain) = 38 -> r8.3 +179 (tool module import guard) = 217. Kuch gaya nahi, sirf badha: naye tools ka har batch apne tests ke saath aata hai.

## EXCLUDED DIRS (core suite me nahi)

- tests/mindflow - asli excluded dir (sandbox/docker/browser-use integration tests, core suite me nahi; unke subsystems wire hone par alag se chalenge)
- browser_engine/sandbox/a2a repo me ab nahi hain (pichhle rounds me delete), unke --ignore flags bhi hata diye

## SKILLS LOADER: asal code path

- agent/skill_commands.py (module) MAX_HOME=-
- tools/skills_sync.py:730 (get_bundled_skills_dir)
- tools/skills_sync.py:725 (get_optional_skills_dir)
- tools/skills_sync.py:38 (is_excluded_skill_path)
- tools/skills_sync.py:252 (read_skill_name)
- tools/skills_sync.py:502 (sync_skills)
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

## FRESH CLONE SUITE PROOF (round 9.1 se har round)

Bilkul naya clone + naya venv + pip install -r requirements.txt + suite:

- HEAD: 4d359bb39
- Started: 2026-12-27 22:25 IST
- Clone files (git ls-tree HEAD): 83,085
- pip install -r requirements.txt: rc=0 ([notice] To update, run: python3 -m pip install --upgrade pip)
- Fresh suite:  toward standalone integration packages.
-     from langchain_community.vectorstores import FAISS
- 
- -- Docs: https://docs.pytest.org/en/stable/how-to/capture-warnings.html
- 341 passed, 1 warning in 54.39s (rc=0, 146s total)

Fail-closed: txt missing, FAIL, ya SHA stale par proof nahi banti.

## DEPENDENCIES (pyproject = source of truth)

- Pins: **40** (pyproject.toml se parse kiya, script khud ginta hai)
- List: pydantic, pydantic_core, mcp, faiss-cpu, langchain, langchain-core, langchain-community, langchain-classic, langchain-protocol, langchain-text-splitters, pypdf, pypdfium2, beautifulsoup4, webcolors, simpleeval, nest-asyncio, crontab, python-dotenv, pytz, ruamel.yaml, numpy, requests, aiohttp, httpx, regex, tiktoken, openpyxl, psutil, openai, cryptography, python-multipart, flask, python-socketio, litellm, giturlparse, watchdog, pathspec, fastapi, uvicorn, snowballstemmer
- requirements.txt: 843e666a1037 (sirf pointer: -e .[test])
- test extras: pytest==9.2.0, pytest-asyncio==1.5.0 ([project.optional-dependencies])
- fresh install proof: scripts/fresh_install_proof.txt (venv install + suite green)

