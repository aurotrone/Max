# Import + test + file-count proof (asal output)

Round 5 fixes ke baad, is machine (Linux, python 3.11.14) se liya gaya live output.

## Environment

- Python: 3.11.14
- pydantic: 2.10.6, pydantic_core: 2.27.2, mcp: 1.5.0 (mcp 1.5.0 ko pydantic 2.10.x chahiye)

## Commands (verbatim)

```bash
python3 -m pytest tests -v --ignore=tests/mindflow/sandbox   # 17/17 pass
python3 -m pytest tests -q                                    # full suite (sandbox Docker-gated)
git ls-files | wc -l                                          # tracked file count
```

## Import proof (live)

```
python 3.11.14, pydantic 2.10.6, mcp 1.5.0
max: OK
max.core.brain: OK
max_cli: OK
mindflow: OK
browser_engine: OK
browser_engine.skills: OK
browser_engine.skills.browser_skill: OK
agent_hub: OK
```

## Test suite: 17/17 pass, poori list naam ke saath

```
tests/mindflow/tools/test_browser_use_mcp.py::test_mcp_preserves_server_instructions_and_native_tool_names
tests/mindflow/tools/test_browser_use_mcp.py::test_mcp_forwards_text_and_screenshot_content
tests/mindflow/tools/test_browser_use_mcp.py::test_tool_images_follow_the_tool_result_as_user_messages
tests/mindflow/tools/test_browser_use_mcp.py::test_max_enables_cli_mcp_by_default
tests/test_brain.py::BrainTests::test_agent_start_failure_falls_back
tests/test_brain.py::BrainTests::test_agent_turn_failure_falls_back
tests/test_brain.py::BrainTests::test_core_reply_used
tests/test_brain.py::BrainTests::test_empty_text
tests/test_brain.py::BrainTests::test_provider_failure_falls_back
tests/test_brain.py::BrainTests::test_start
tests/test_gateway_parse.py::GatewayTests::test_brain_greets_start
tests/test_gateway_parse.py::GatewayTests::test_parse_ignores_non_text
tests/test_gateway_parse.py::GatewayTests::test_parse_update_message
tests/test_memory.py::MemoryTests::test_clear
tests/test_memory.py::MemoryTests::test_roundtrip_and_limit
tests/test_memory.py::ToolTests::test_brain_forget
tests/test_memory.py::ToolTests::test_help_lists_core_toolsets
```

pytest summary: `17 passed, 6 warnings in 2.63s`

Poora tests/ suite bhi chalaya: sirf tests/mindflow/sandbox ke 7 failed + 18 errors, sab docker.* — is machine pe Docker daemon nahi (Docker wale host pe chalega). Sandbox ke bahar 17/17 pass.

## File count (asal output, verbatim)

```
$ git ls-files | wc -l
91182 (round 6 consolidation ke baad; round 5 ke baad 94857, pehle 94871)
```

Per top-level dir:

```
69722 node_stack
   8269 apps
   3666 contributors
   3358 agent_hub
   3332 plugin-catalog
   1086 max_cli
    829 optional-skills
    701 ui-tui
    584 agent
    487 gateway
    485 plugins
    358 evals
    307 skills
    303 tools
    295 web
    191 persistence
    143 tui_gateway
    106 mindflow
     72 cron
     70 browser_engine
     67 pm
     53 terminal_backends
     49 speech
     48 approval
     35 locales
     30 session_rules
     24 max_sdk
     22 bots
     21 acp_adapter
     20 max_platform
     18 browser
     15 assets
     13 utils
     12 max
      8 tests
      7 max_agent
      5 providers
      3 max_secret_port
      1 trajectory_compressor.py
      1 toolsets.py
      1 toolset_distributions.py
      1 storage_user_copy.py
      1 storage_space.py
      1 storage_limits.py
      1 storage_errors.py
      1 sqlite_support.py
      1 setup.py
      1 session_retention.py
      1 session_rescue.py
      1 session_keys.py
      1 scripts
      1 run_agent.py
      1 registration_lifecycle.py
      1 pyproject.toml
      1 process_identity.py
      1 persistence_assembly.py
      1 model_tools.py
      1 max_yaml.py
      1 max_time.py
      1 max_state_registry.py
      1 max_state_loop_guard.py
      1 max_state_common.py
      1 max_state.py
      1 max_startup_watchdog.py
      1 max_scope.py
      1 max_logging.py
      1 max_dir_acl.py
      1 max_constants.py
      1 max_bootstrap.py
      1 lineage_adoption.py
      1 cli.py
      1 batch_runner.py
      1 VENDOR-PROVENANCE.md
      1 THIRD_PARTY_NOTICES.md
      1 SOURCE-RECORD.md
      1 README.md
      1 PORT-MAP.md
      1 LICENSE
      1 IMPORT-PROOF.md
      1 .gitignore
      1 .env.example
```

## test_brain.py ka mock

Ab private method patch karne ki jagah real paths: (1) brain._agents cache me stub agent seed karke asli _agent_for lookup + run_conversation; (2) agent-start aur agent-turn dono failure pe fallback path ka test (nvidia.chat mock se "LLM down" check).
