# MAX WIRING BACKLOG (round 7, 2026-12-27)

Ye list wo 154 files hai jo deleted engine (`agent` package) ko import karti thi.
Har file ka faisla: WIRE (kab core loop pe jayega) ya DELETE (kyun).


## 1) Wiring backlog: 154 files (WIRE 10 bache / DELETE 141 — round 8 me 3 wire ho gaye: vector_db, document_query, task_scheduler)

### helpers/ (23 files)
- `helpers/context_utils.py` - DELETE - abhi (round 7) - engine-glue (ek-peti rule: ye core loop pe wire nahi hota)
- `helpers/extension.py` - DELETE - abhi (round 7) - engine-glue (ek-peti rule: ye core loop pe wire nahi hota)
- `helpers/fasta2a_server.py` - DELETE - abhi (round 7) - engine-glue (ek-peti rule: ye core loop pe wire nahi hota)
- `helpers/history.py` - DELETE - abhi (round 7) - engine-glue (ek-peti rule: ye core loop pe wire nahi hota)
- `helpers/integration_commands.py` - DELETE - abhi (round 7) - engine-glue (ek-peti rule: ye core loop pe wire nahi hota)
- `helpers/log.py` - DELETE - abhi (round 7) - engine-glue (ek-peti rule: ye core loop pe wire nahi hota)
- `helpers/mcp_handler.py` - DELETE - abhi (round 7) - engine-glue (ek-peti rule: ye core loop pe wire nahi hota)
- `helpers/mcp_server.py` - DELETE - abhi (round 7) - engine-glue (ek-peti rule: ye core loop pe wire nahi hota)
- `helpers/message_queue.py` - DELETE - abhi (round 7) - engine-glue (ek-peti rule: ye core loop pe wire nahi hota)
- `helpers/notification.py` - DELETE - abhi (round 7) - engine-glue (ek-peti rule: ye core loop pe wire nahi hota)
- `helpers/parallel_tools.py` - WIRE - round 9 (Dec 29) - parallel tool runner adapter
- `helpers/persist_chat.py` - DELETE - abhi (round 7) - engine-glue (ek-peti rule: ye core loop pe wire nahi hota)
- `helpers/plugins.py` - DELETE - abhi (round 7) - engine-glue (ek-peti rule: ye core loop pe wire nahi hota)
- `helpers/projects.py` - DELETE - abhi (round 7) - engine-glue (ek-peti rule: ye core loop pe wire nahi hota)
- `helpers/secrets.py` - DELETE - abhi (round 7) - engine-glue (ek-peti rule: ye core loop pe wire nahi hota)
- `helpers/settings.py` - DELETE - abhi (round 7) - engine-glue (ek-peti rule: ye core loop pe wire nahi hota)
- `helpers/skills.py` - DELETE - abhi (round 7) - engine-glue (ek-peti rule: ye core loop pe wire nahi hota)
- `helpers/state_snapshot.py` - DELETE - abhi (round 7) - engine-glue (ek-peti rule: ye core loop pe wire nahi hota)
- `helpers/subagents.py` - DELETE - abhi (round 7) - engine-glue (ek-peti rule: ye core loop pe wire nahi hota)
- `helpers/task_scheduler.py` - WIRE ✅ DONE r8 (commit eb823dcde) - scheduler engine adapter
- `helpers/tool.py` - WIRE - round 9 (Dec 29) - Tool base class adapter layer ke liye
- `helpers/ui_bundler.py` - DELETE - abhi (round 7) - engine-glue (ek-peti rule: ye core loop pe wire nahi hota)
- `helpers/vector_db.py` - WIRE ✅ DONE r8 (commit 5331e294c) - RAG engine: knowledge tool ka base



### hook_extensions/ (30 files)
- `hook_extensions/python/_functions/agent/Agent/handle_exception/end/_40_handle_intervention_exception.py` - DELETE - abhi (round 7) - engine lifecycle hook (monologue/stream/loop events) - core loop ka apna hook system hai, ye engine-glue hai
- `hook_extensions/python/_functions/agent/Agent/handle_exception/end/_50_handle_repairable_exception.py` - DELETE - abhi (round 7) - engine lifecycle hook (monologue/stream/loop events) - core loop ka apna hook system hai, ye engine-glue hai
- `hook_extensions/python/agent_init/_10_initial_message.py` - DELETE - abhi (round 7) - engine lifecycle hook (monologue/stream/loop events) - core loop ka apna hook system hai, ye engine-glue hai
- `hook_extensions/python/before_main_llm_call/_10_log_for_stream.py` - DELETE - abhi (round 7) - engine lifecycle hook (monologue/stream/loop events) - core loop ka apna hook system hai, ye engine-glue hai
- `hook_extensions/python/hist_add_tool_result/_90_save_tool_call_file.py` - DELETE - abhi (round 7) - engine lifecycle hook (monologue/stream/loop events) - core loop ka apna hook system hai, ye engine-glue hai
- `hook_extensions/python/job_loop/_20_cleanup_expired_api_chats.py` - DELETE - abhi (round 7) - engine lifecycle hook (monologue/stream/loop events) - core loop ka apna hook system hai, ye engine-glue hai
- `hook_extensions/python/message_loop_end/_10_organize_history.py` - DELETE - abhi (round 7) - engine lifecycle hook (monologue/stream/loop events) - core loop ka apna hook system hai, ye engine-glue hai
- `hook_extensions/python/message_loop_end/_90_save_chat.py` - DELETE - abhi (round 7) - engine lifecycle hook (monologue/stream/loop events) - core loop ka apna hook system hai, ye engine-glue hai
- `hook_extensions/python/message_loop_prompts_after/_60_include_current_datetime.py` - DELETE - abhi (round 7) - engine lifecycle hook (monologue/stream/loop events) - core loop ka apna hook system hai, ye engine-glue hai
- `hook_extensions/python/message_loop_prompts_after/_63_recall_relevant_skills.py` - DELETE - abhi (round 7) - engine lifecycle hook (monologue/stream/loop events) - core loop ka apna hook system hai, ye engine-glue hai
- `hook_extensions/python/message_loop_prompts_after/_65_include_loaded_skills.py` - DELETE - abhi (round 7) - engine lifecycle hook (monologue/stream/loop events) - core loop ka apna hook system hai, ye engine-glue hai
- `hook_extensions/python/message_loop_prompts_after/_70_include_agent_info.py` - DELETE - abhi (round 7) - engine lifecycle hook (monologue/stream/loop events) - core loop ka apna hook system hai, ye engine-glue hai
- `hook_extensions/python/message_loop_prompts_after/_72_include_parallel_jobs.py` - DELETE - abhi (round 7) - engine lifecycle hook (monologue/stream/loop events) - core loop ka apna hook system hai, ye engine-glue hai
- `hook_extensions/python/message_loop_prompts_after/_75_include_workdir_extras.py` - DELETE - abhi (round 7) - engine lifecycle hook (monologue/stream/loop events) - core loop ka apna hook system hai, ye engine-glue hai
- `hook_extensions/python/message_loop_prompts_before/_90_organize_history_wait.py` - DELETE - abhi (round 7) - engine lifecycle hook (monologue/stream/loop events) - core loop ka apna hook system hai, ye engine-glue hai
- `hook_extensions/python/message_loop_start/_10_iteration_no.py` - DELETE - abhi (round 7) - engine lifecycle hook (monologue/stream/loop events) - core loop ka apna hook system hai, ye engine-glue hai
- `hook_extensions/python/monologue_end/_90_waiting_for_input_msg.py` - DELETE - abhi (round 7) - engine lifecycle hook (monologue/stream/loop events) - core loop ka apna hook system hai, ye engine-glue hai
- `hook_extensions/python/process_chain_end/_50_process_queue.py` - DELETE - abhi (round 7) - engine lifecycle hook (monologue/stream/loop events) - core loop ka apna hook system hai, ye engine-glue hai
- `hook_extensions/python/reasoning_stream/_10_log_from_stream.py` - DELETE - abhi (round 7) - engine lifecycle hook (monologue/stream/loop events) - core loop ka apna hook system hai, ye engine-glue hai
- `hook_extensions/python/response_stream/_10_log_from_stream.py` - DELETE - abhi (round 7) - engine lifecycle hook (monologue/stream/loop events) - core loop ka apna hook system hai, ye engine-glue hai
- `hook_extensions/python/response_stream/_20_live_response.py` - DELETE - abhi (round 7) - engine lifecycle hook (monologue/stream/loop events) - core loop ka apna hook system hai, ye engine-glue hai
- `hook_extensions/python/response_stream_chunk/_10_mask_stream.py` - DELETE - abhi (round 7) - engine lifecycle hook (monologue/stream/loop events) - core loop ka apna hook system hai, ye engine-glue hai
- `hook_extensions/python/response_stream_end/_15_log_from_stream_end.py` - DELETE - abhi (round 7) - engine lifecycle hook (monologue/stream/loop events) - core loop ka apna hook system hai, ye engine-glue hai
- `hook_extensions/python/system_prompt/_10_main_prompt.py` - DELETE - abhi (round 7) - engine lifecycle hook (monologue/stream/loop events) - core loop ka apna hook system hai, ye engine-glue hai
- `hook_extensions/python/system_prompt/_11_tools_prompt.py` - DELETE - abhi (round 7) - engine lifecycle hook (monologue/stream/loop events) - core loop ka apna hook system hai, ye engine-glue hai
- `hook_extensions/python/system_prompt/_12_mcp_prompt.py` - DELETE - abhi (round 7) - engine lifecycle hook (monologue/stream/loop events) - core loop ka apna hook system hai, ye engine-glue hai
- `hook_extensions/python/system_prompt/_13_secrets_prompt.py` - DELETE - abhi (round 7) - engine lifecycle hook (monologue/stream/loop events) - core loop ka apna hook system hai, ye engine-glue hai
- `hook_extensions/python/system_prompt/_13_skills_prompt.py` - DELETE - abhi (round 7) - engine lifecycle hook (monologue/stream/loop events) - core loop ka apna hook system hai, ye engine-glue hai
- `hook_extensions/python/system_prompt/_14_project_prompt.py` - DELETE - abhi (round 7) - engine lifecycle hook (monologue/stream/loop events) - core loop ka apna hook system hai, ye engine-glue hai
- `hook_extensions/python/user_message_ui/_10_update_check.py` - DELETE - abhi (round 7) - engine lifecycle hook (monologue/stream/loop events) - core loop ka apna hook system hai, ye engine-glue hai



### prompts/ (1 files)
- `prompts/agent.system.tool.call_sub.py` - WIRE - round 9 (Dec 29) - delegation prompt adapter ke saath



### tool_plugins/ (100 files)
- `tool_plugins/_a0_acp/api/session.py` - DELETE - abhi (round 7) - ACP glue webui ke saath
- `tool_plugins/_a0_acp/extensions/python/message_loop_prompts_after/_50_acp_mode.py` - DELETE - abhi (round 7) - ACP glue webui ke saath
- `tool_plugins/_a0_cleaner/helpers/runtime.py` - DELETE - abhi (round 7) - agent-zero cleanup tool (brand-specific)
- `tool_plugins/_a0_connector/api/v1/browser_runtime.py` - DELETE - abhi (round 7) - webui/api glue - webui/api backlog note dekho
- `tool_plugins/_a0_connector/api/v1/chat_delete.py` - DELETE - abhi (round 7) - webui/api glue - webui/api backlog note dekho
- `tool_plugins/_a0_connector/api/v1/chat_get.py` - DELETE - abhi (round 7) - webui/api glue - webui/api backlog note dekho
- `tool_plugins/_a0_connector/api/v1/chat_reset.py` - DELETE - abhi (round 7) - webui/api glue - webui/api backlog note dekho
- `tool_plugins/_a0_connector/api/v1/chats_list.py` - DELETE - abhi (round 7) - webui/api glue - webui/api backlog note dekho
- `tool_plugins/_a0_connector/api/v1/compact_chat.py` - DELETE - abhi (round 7) - webui/api glue - webui/api backlog note dekho
- `tool_plugins/_a0_connector/api/v1/composer_controls.py` - DELETE - abhi (round 7) - webui/api glue - webui/api backlog note dekho
- `tool_plugins/_a0_connector/api/v1/model_switcher.py` - DELETE - abhi (round 7) - webui/api glue - webui/api backlog note dekho
- `tool_plugins/_a0_connector/api/v1/nudge.py` - DELETE - abhi (round 7) - webui/api glue - webui/api backlog note dekho
- `tool_plugins/_a0_connector/api/v1/pause.py` - DELETE - abhi (round 7) - webui/api glue - webui/api backlog note dekho
- `tool_plugins/_a0_connector/api/v1/projects.py` - DELETE - abhi (round 7) - webui/api glue - webui/api backlog note dekho
- `tool_plugins/_a0_connector/api/v1/skills_activate.py` - DELETE - abhi (round 7) - webui/api glue - webui/api backlog note dekho
- `tool_plugins/_a0_connector/api/v1/skills_list.py` - DELETE - abhi (round 7) - webui/api glue - webui/api backlog note dekho
- `tool_plugins/_a0_connector/api/v1/token_status.py` - DELETE - abhi (round 7) - webui/api glue - webui/api backlog note dekho
- `tool_plugins/_a0_connector/api/ws_connector.py` - DELETE - abhi (round 7) - webui/api glue - webui/api backlog note dekho
- `tool_plugins/_a0_connector/extensions/python/message_loop_prompts_after/_76_include_remote_file_structure.py` - DELETE - abhi (round 7) - webui/api glue - webui/api backlog note dekho
- `tool_plugins/_a0_connector/helpers/chat_context.py` - DELETE - abhi (round 7) - webui/api glue - webui/api backlog note dekho
- `tool_plugins/_a0_connector/helpers/event_bridge.py` - DELETE - abhi (round 7) - webui/api glue - webui/api backlog note dekho
- `tool_plugins/_agent_editor/api/agent_editor.py` - DELETE - abhi (round 7) - webui agent editor glue
- `tool_plugins/_agent_editor/helpers/editor.py` - DELETE - abhi (round 7) - webui agent editor glue
- `tool_plugins/_behavior_adjustment/extensions/python/system_prompt/_20_behavior_prompt.py` - DELETE - abhi (round 7) - runtime behavior glue
- `tool_plugins/_behavior_adjustment/tools/behavior_adjustment.py` - DELETE - abhi (round 7) - runtime behavior glue
- `tool_plugins/_browser/api/ws_browser.py` - DELETE - abhi (round 7) - core browser_engine hai
- `tool_plugins/_browser/extensions/python/message_loop_prompts_after/_20_browser_context.py` - DELETE - abhi (round 7) - core browser_engine hai
- `tool_plugins/_browser/helpers/config.py` - DELETE - abhi (round 7) - core browser_engine hai
- `tool_plugins/_browser/helpers/runtime.py` - DELETE - abhi (round 7) - core browser_engine hai
- `tool_plugins/_chat_branching/api/branch_chat.py` - DELETE - abhi (round 7) - session glue
- `tool_plugins/_chat_compaction/api/compact_chat.py` - DELETE - abhi (round 7) - session glue
- `tool_plugins/_chat_compaction/helpers/compactor.py` - DELETE - abhi (round 7) - session glue
- `tool_plugins/_chat_naming/api/chat_name.py` - DELETE - abhi (round 7) - session glue
- `tool_plugins/_chat_naming/extensions/python/monologue_start/_60_rename_chat.py` - DELETE - abhi (round 7) - session glue
- `tool_plugins/_chat_naming/helpers/naming.py` - DELETE - abhi (round 7) - session glue
- `tool_plugins/_chat_naming/tests/test_chat_naming.py` - DELETE - abhi (round 7) - session glue
- `tool_plugins/_commands/commands/connector_commands.py` - DELETE - abhi (round 7) - webui commands glue
- `tool_plugins/_commands/helpers/commands.py` - DELETE - abhi (round 7) - webui commands glue
- `tool_plugins/_commands/tests/test_commands_plugin.py` - DELETE - abhi (round 7) - webui commands glue
- `tool_plugins/_context_doctor/tests/test_context_doctor.py` - DELETE - abhi (round 7) - context glue
- `tool_plugins/_context_window/extensions/python/message_loop_prompts_after/_99_capture_context_usage.py` - DELETE - abhi (round 7) - context glue
- `tool_plugins/_context_window/tests/test_context_window.py` - DELETE - abhi (round 7) - context glue
- `tool_plugins/_desktop/extensions/python/message_loop_prompts_after/_55_include_desktop_state.py` - DELETE - abhi (round 7) - virtual desktop glue
- `tool_plugins/_document_query/helpers/document_query.py` - WIRE ✅ DONE r8 (commit 37a1497ee) - doc query tool core me banega
- `tool_plugins/_editor/extensions/python/message_loop_prompts_after/_55_include_editor_open_files.py` - DELETE - abhi (round 7) - webui editor glue
- `tool_plugins/_email_integration/extensions/python/process_chain_end/_55_email_reply.py` - DELETE - abhi (round 7) - core gateway channels cover karte hain
- `tool_plugins/_email_integration/extensions/python/system_prompt/_20_email_context.py` - DELETE - abhi (round 7) - core gateway channels cover karte hain
- `tool_plugins/_email_integration/helpers/handler.py` - DELETE - abhi (round 7) - core gateway channels cover karte hain
- `tool_plugins/_error_retry/extensions/python/_functions/agent/Agent/handle_exception/end/_80_retry_critical_exception.py` - DELETE - abhi (round 7) - core loop retry khud karta hai
- `tool_plugins/_error_retry/extensions/python/_functions/agent/Agent/monologue/start/_10_reset_critical_exception_counter.py` - DELETE - abhi (round 7) - core loop retry khud karta hai
- `tool_plugins/_goal/extensions/python/message_loop_prompts_after/_50_include_goal.py` - WIRE - round 9 (Dec 29) - goal tracking tool
- `tool_plugins/_goal/tests/test_goal_plugin.py` - WIRE - round 9 (Dec 29) - goal tracking tool
- `tool_plugins/_goal/tools/goal.py` - WIRE - round 9 (Dec 29) - goal tracking tool
- `tool_plugins/_infection_check/extensions/python/reasoning_stream_chunk/_50_infection_collect.py` - DELETE - abhi (round 7) - stream-hook security scan - engine hook pe bana tha, core hook system pe alag banega
- `tool_plugins/_infection_check/extensions/python/response_stream/_50_infection_analyze.py` - DELETE - abhi (round 7) - stream-hook security scan - engine hook pe bana tha, core hook system pe alag banega
- `tool_plugins/_infection_check/extensions/python/response_stream_chunk/_50_infection_collect.py` - DELETE - abhi (round 7) - stream-hook security scan - engine hook pe bana tha, core hook system pe alag banega
- `tool_plugins/_infection_check/extensions/python/response_stream_end/_50_infection_analyze.py` - DELETE - abhi (round 7) - stream-hook security scan - engine hook pe bana tha, core hook system pe alag banega
- `tool_plugins/_infection_check/helpers/checker.py` - DELETE - abhi (round 7) - stream-hook security scan - engine hook pe bana tha, core hook system pe alag banega
- `tool_plugins/_memory/api/memory_dashboard.py` - DELETE - abhi (round 7) - core memory system hai (max.core.memory)
- `tool_plugins/_memory/extensions/python/message_loop_prompts_after/_50_recall_memories.py` - DELETE - abhi (round 7) - core memory system hai (max.core.memory)
- `tool_plugins/_memory/extensions/python/message_loop_prompts_after/_91_recall_wait.py` - DELETE - abhi (round 7) - core memory system hai (max.core.memory)
- `tool_plugins/_memory/extensions/python/monologue_end/_50_memorize_fragments.py` - DELETE - abhi (round 7) - core memory system hai (max.core.memory)
- `tool_plugins/_memory/extensions/python/monologue_end/_51_memorize_solutions.py` - DELETE - abhi (round 7) - core memory system hai (max.core.memory)
- `tool_plugins/_memory/extensions/python/monologue_start/_10_memory_init.py` - DELETE - abhi (round 7) - core memory system hai (max.core.memory)
- `tool_plugins/_memory/helpers/memory.py` - DELETE - abhi (round 7) - core memory system hai (max.core.memory)
- `tool_plugins/_memory/helpers/memory_consolidation.py` - DELETE - abhi (round 7) - core memory system hai (max.core.memory)
- `tool_plugins/_migrate_agents/api/migration_import.py` - DELETE - abhi (round 7) - migration tool (one-time, webui glue)
- `tool_plugins/_model_config/api/model_config_get.py` - DELETE - abhi (round 7) - core providers config
- `tool_plugins/_model_config/api/model_override.py` - DELETE - abhi (round 7) - core providers config
- `tool_plugins/_model_config/api/model_presets.py` - DELETE - abhi (round 7) - core providers config
- `tool_plugins/_notify_user/tools/notify_user.py` - WIRE - round 9 (Dec 29) - notify tool adapter
- `tool_plugins/_office/extensions/python/message_loop_prompts_after/_55_include_office_canvas_context.py` - DELETE - abhi (round 7) - office docs glue - document_query r8 me aayega
- `tool_plugins/_office/helpers/document_store.py` - DELETE - abhi (round 7) - office docs glue - document_query r8 me aayega
- `tool_plugins/_plugin_scan/api/plugin_scan_queue.py` - DELETE - abhi (round 7) - webui glue
- `tool_plugins/_plugin_scan/api/plugin_scan_run.py` - DELETE - abhi (round 7) - webui glue
- `tool_plugins/_plugin_scan/api/plugin_scan_start.py` - DELETE - abhi (round 7) - webui glue
- `tool_plugins/_plugin_validator/api/plugin_validator_queue.py` - DELETE - abhi (round 7) - webui glue
- `tool_plugins/_plugin_validator/api/plugin_validator_run.py` - DELETE - abhi (round 7) - webui glue
- `tool_plugins/_plugin_validator/api/plugin_validator_start.py` - DELETE - abhi (round 7) - webui glue
- `tool_plugins/_promptinclude/extensions/python/system_prompt/_16_promptinclude.py` - DELETE - abhi (round 7) - prompt glue
- `tool_plugins/_scheduler/api/scheduler_task_delete.py` - WIRE - round 8 (Dec 28) - scheduler tool cron/ engine ke upar adapter
- `tool_plugins/_scheduler/tools/scheduler.py` - WIRE - round 8 (Dec 28) - scheduler tool cron/ engine ke upar adapter
- `tool_plugins/_sidebar_folders/api/move_chat.py` - DELETE - abhi (round 7) - webui glue
- `tool_plugins/_sidebar_folders/api/search.py` - DELETE - abhi (round 7) - webui glue
- `tool_plugins/_skills/api/skills_catalog.py` - DELETE - abhi (round 7) - agent-zero skills loader - core skills loader r9 me banega (skills 45/52 plan)
- `tool_plugins/_telegram_integration/extensions/python/message_loop_start/_45_telegram_draft_start.py` - DELETE - abhi (round 7) - core gateway telegram channel pehle se hai
- `tool_plugins/_telegram_integration/extensions/python/process_chain_end/_55_telegram_reply.py` - DELETE - abhi (round 7) - core gateway telegram channel pehle se hai
- `tool_plugins/_telegram_integration/extensions/python/response_stream/_45_telegram_draft_response.py` - DELETE - abhi (round 7) - core gateway telegram channel pehle se hai
- `tool_plugins/_telegram_integration/extensions/python/system_prompt/_20_telegram_context.py` - DELETE - abhi (round 7) - core gateway telegram channel pehle se hai
- `tool_plugins/_telegram_integration/helpers/command_ui.py` - DELETE - abhi (round 7) - core gateway telegram channel pehle se hai
- `tool_plugins/_telegram_integration/helpers/draft_stream.py` - DELETE - abhi (round 7) - core gateway telegram channel pehle se hai
- `tool_plugins/_telegram_integration/helpers/handler.py` - DELETE - abhi (round 7) - core gateway telegram channel pehle se hai
- `tool_plugins/_telegram_integration/helpers/heartbeat.py` - DELETE - abhi (round 7) - core gateway telegram channel pehle se hai
- `tool_plugins/_telegram_integration/helpers/slash_commands.py` - DELETE - abhi (round 7) - core gateway telegram channel pehle se hai
- `tool_plugins/_text_editor/extensions/python/system_prompt/_09_text_editor_config.py` - DELETE - abhi (round 7) - webui text editor glue
- `tool_plugins/_whatsapp_integration/extensions/python/process_chain_end/_55_wa_reply.py` - DELETE - abhi (round 7) - core gateway channels cover karte hain
- `tool_plugins/_whatsapp_integration/extensions/python/system_prompt/_20_wa_context.py` - DELETE - abhi (round 7) - core gateway channels cover karte hain
- `tool_plugins/_whatsapp_integration/helpers/handler.py` - DELETE - abhi (round 7) - core gateway channels cover karte hain
- `tool_plugins/_whatsapp_integration/helpers/slash_commands.py` - DELETE - abhi (round 7) - core gateway channels cover karte hain
- `tool_plugins/tools/call_subordinate.py` - WIRE - round 9 (Dec 29) - tool adapter layer: response/parallel/call_subordinate wrappers core loop pe adapt honge

**Total: 154 files importing engine -> WIRE: 13 me se 3 DONE r8, 10 bache (r9: tools adapter, goal, search, notify, tool.py, parallel_tools; r10: orchestrator), DELETE: 141 (sab ho gaye r7)**

Note: WIRE files abhi bhi deleted engine import karti hain aur import-broken hain jab tak unka round aata hai. Ye jaan-boojh ke rakhi hain (asli code, scratch nahi).

## 2) Delete pass (154 se bada)
Poore hook_extensions/ tree (161 files), tool_plugins ke ~44 glue plugins, aur helpers ki 19 engine-glue files isi rule se delete hongi. File count neeche har hisse ke baad likhi jayegi.

## 3) webui + REST API: FEATURE MISSING (saaf)
Max me agent-zero jaisa webui (browser UI, chat branching, agent editor, plugin manager) aur REST/ACP external API ABHI NAHI hai. Ye engine-glue thi, round 7 me reference code delete ho gayi (_a0_connector, _a0_acp, ui_bundler, helpers/api glue).
REST API round 11 (Dec 27) me land ho gayi: gateway/rest_api.py — external HTTP layer agent-zero helpers/api.py ke token pattern pe (X-API-KEY / Bearer, MAX_REST_TOKEN env; token unset to 503 disabled, loopback bind default), /health (no auth), /status, /message (AIAgent lazy init + run_conversation). Tests: tests/test_rest_api.py 9/9 (auth 401/503, body validation, mocked agent). Suite 350 passed. Bacha: REST ko gateway listener me mount karna + webui (r14+).

## 4) node_stack/src port-verification map (hissa 1, 2026-12-27)

Poora src (~31.5k files) subsystem-wise map. Har hissa me subsystem deep-check hota hai: feature Python core me hai to TS copy delete, nahi to PENDING-PORT. Deletion ke baad file count likhi jayegi.

- `gateway/` (6135 files) - PORTED-CANDIDATE - Python gateway/ live chal raha hai (kunomax port) - TS mirror; hissa 2 me feature-by-feature check karke delete
- `agents/` (5886 files) - VERIFY - TS agent runner implementations
- `infra/` (3577 files) - VERIFY - TS infra - packaging/deploy pieces
- `config/` (2093 files) - VERIFY - TS config schema vs Python config
- `plugins/` (1798 files) - VERIFY - TS plugin runtime vs Python tool_plugins
- `commands/` (1631 files) - VERIFY - chat commands - Python gateway commands?
- `cli/` (1467 files) - VERIFY - Python max_cli hai; TS cli overlap check
- `auto-reply/` (1182 files) - VERIFY - auto-reply rules - Python core me nahi dikha
- `state/` (951 files) - VERIFY - TS state store
- `plugin-sdk/` (818 files) - VERIFY - Python plugin system tool_plugins hai; SDK boundary reference
- `cron/` (725 files) - VERIFY - Python cron/ (scheduler.py+runtime.py, gateway jobs) hai; TS cron ka overlap feature-by-feature check karke decide
- `channels/` (540 files) - VERIFY - Python gateway channels (telegram/whatsapp) hai; boundary doc + transport overlap
- `shared/` (413 files) - VERIFY - TS shared utils
- `daemon/` (326 files) - PENDING-PORT - TS daemon plumbing
- `process/` (292 files) - PENDING-PORT - appcontainer/background work TS plumbing
- `sessions/` (255 files) - VERIFY - Python sessions (cron sessions + chat memory) hai; overlap check
- `skills/` (406 files) - PENDING-PORT - skills landing plan (45/52) BACKLOG me; batch 1 (9 skills) r8 me landed, ye TS reference tab tak rahega
- `node-host/` (246 files) - PENDING-PORT - OpenClaw node (remote device host, auto-update) - Python core me nahi, port ke baad delete
- `tui/` (190 files) - PENDING-PORT - TS terminal UI - Python core me TUI nahi
- `acp/` (183 files) - VERIFY - Python acp_client.py + acp_openai_bridge hai (client side); TS acp editor-side adapter hai - check karke decide
- `logging/` (170 files) - VERIFY - Python logging apna hai
- `templates/` (165 files) - PENDING-PORT - OpenClaw onboarding/agent templates
- `system-agent/` (158 files) - VERIFY - agent-turn/approval-intent - Python core approval + agent loop hai; overlap check
- `flows/` (151 files) - VERIFY - health-checks/channel-setup flows - Python gateway flows?
- `worker/` (134 files) - PENDING-PORT - browser-runtime/computer-runtime (node worker) - Python browser_engine alag hai; feature check karke decide
- `media/` (122 files) - VERIFY
- `meeting-bot/` (105 files) - VERIFY
- `security/` (98 files) - VERIFY
- `talk/` (94 files) - VERIFY
- `media-understanding/` (93 files) - VERIFY
- `hooks/` (91 files) - VERIFY
- `test-utils/` (86 files) - VERIFY
- `wizard/` (76 files) - VERIFY
- `transcripts/` (73 files) - VERIFY
- `tts/` (66 files) - VERIFY
- `plugin-state/` (64 files) - VERIFY
- `update/` (63 files) - VERIFY
- `audit/` (57 files) - VERIFY
- `llm/` (56 files) - VERIFY
- `utils/` (51 files) - VERIFY
- `decisions/` (43 files) - VERIFY
- `proxy-capture/` (41 files) - VERIFY
- `snapshot/` (41 files) - VERIFY
- `trajectory/` (41 files) - VERIFY
- `status/` (35 files) - VERIFY
- `context-engine/` (30 files) - VERIFY
- `boards/` (28 files) - VERIFY
- `mcp/` (28 files) - VERIFY
- `pairing/` (26 files) - VERIFY
- `model-catalog/` (23 files) - VERIFY
- `routing/` (23 files) - VERIFY
- `canvas/` (18 files) - VERIFY
- `projects/` (17 files) - VERIFY
- `video-generation/` (17 files) - VERIFY
- `image-generation/` (15 files) - VERIFY
- `chat/` (14 files) - VERIFY
- `scripts/` (14 files) - VERIFY
- `memory-host-sdk/` (13 files) - VERIFY
- `session-cards/` (12 files) - VERIFY
- `media-generation/` (11 files) - VERIFY
- `music-generation/` (11 files) - VERIFY
- `test-helpers/` (11 files) - VERIFY
- `storage/` (10 files) - VERIFY
- `memory/` (8 files) - VERIFY
- `docs/` (7 files) - VERIFY
- `web-search/` (7 files) - VERIFY
- `bootstrap/` (6 files) - VERIFY
- `model-picker/` (6 files) - VERIFY
- `realtime-transcription/` (6 files) - VERIFY
- `interactive/` (5 files) - VERIFY
- `link-understanding/` (5 files) - VERIFY
- `web-fetch/` (4 files) - VERIFY
- `types/` (3 files) - VERIFY
- `provider-runtime/` (2 files) - VERIFY
- `web/` (2 files) - VERIFY
- `compat/` (1 files) - VERIFY
- `test-fixtures/` (1 files) - VERIFY

## 5) Skills 45/52 landing plan
52 skills node_stack me TS reference ke roop me hain; core skills/ me 50 pehle se thi. Loader round 8 me wire ho gaya (ek-pethi rule: naya max/core/skills.py duplicate nahi banaya, existing agent/skill_commands.py + tools/skills_sync.py pipeline end-to-end test ki: sync seeds bundled -> MAX_HOME, scan, payload load — tests/test_skills_loader.py 4/4).

**Batch 1 landed r8 (9 skills):** 1password, aurohub, bear-notes, blogwatcher, blucli, camsnap, coding-agent, control-ui, create-blobster (node_stack se copy, brand scrub clean, loader se per-skill smoke: test_batch1_skills_load). Ab 36 bache.
Batches poore ho gaye r10 me (batch 1 r8, batch 2 r9, batches 3-6 r10). Har round ke report me 52 me se kitne landed hain likha jayeta hai.

## 6) Audit fixes (m370/m371, 2026-12-27)

**Gin-ti correction (ek):** node_stack/src = **31,562 files** (map me 31,515 likha tha; **47 loose top-level files** chhoot gaye the). Top-level entries **124 = 77 subsystem dirs + 47 loose files**. 47 loose files: entry.ts, runtime.ts, index.ts, library.ts, logger.ts, logging.ts, polls.ts, poll-params.ts, utils.ts, version.ts, globals.ts, global-state.ts, param-key.ts, runtime-artifacts.ts, browser-lifecycle-cleanup.ts, docker-healthcheck.ts, dockerfile, docker-build-cache, docker-image-digests, entry.* variants + unke .test.ts + tsconfig.json. Status: sab **VERIFY** (entry/runtime/logger cluster ported-reference hai, hissa 2 me feature-check).

**helpers delete ka sach:** round 7 commit ec1deed37 me helpers se **60 files gayi** (30 .py + 30 .dox.md). Pehle 220 files (109 .py + 109 .dox.md + 2 misc: AGENTS.md, cloudflare_tunnel._py) → ab 160 (79 .py + 79 .dox.md + 2 misc). Commit message me "30 helpers" sirf .py ginta tha; poora sach ye hai.

**apps / contributors / plugin-catalog ka faisla (date ke saath):**
- `contributors/` (3,666 files: 3,664 emails + README + reattributed.tsv) - upstream contributors ka data, Max me koi kaam nahi, privacy/brand dono lihaz se galat. **FAISLA: DELETE round 8 (Dec 28).**
- `plugin-catalog/` (upstream plugin catalog yamls) - Max ka plugin story tool_plugins + core loader hai; ye upstream listing hai. **FAISLA: DELETE round 8 (Dec 28).**
- `apps/desktop` (7,160) + `apps/bootstrap-installer` (53) + `apps/shared` (102) + `node_stack/apps` (4,240) - Max ka desktop/mobile app ka reference. **FAISLA: KEEP till port; desktop app port round 15+ (Jan 4+), tab tak reference, port ke baad delete.**
- `apps/docs` (954) - upstream docs site. Max ki apni docs r8-r12 ke dauran likhi jayengi (sab user-visible product apne naam se). **FAISLA: KEEP reference; round 13 (Jan 2) pe delete jab apni docs ready hon.**

**Round 8 DONE (Dec 27):** vector_db ✅, document_query ✅, scheduler wire ✅ (eb823dcde), skills loader ✅ + batch 1 ✅ (9 skills), contributors/plugin-catalog delete ✅ (8f6b28ee3). Proof script fail-closed + sys.path fix. Har round ka file count + test output IMPORT-PROOF.md me.

**m371 fixes (2026-12-27):**
- helpers gin-ti final: ab **160 = 79 .py + 79 .dox.md + 2 misc (AGENTS.md, cloudflare_tunnel._py)**; pehle 220 = 109 .py + 109 .dox.md + 2 misc. IMPORT-PROOF me bhi yahi likha.
- IMPORT-PROOF.md me Python version (3.11.14) wapas + poora test output committed.
- PORT-MAP me round 7 ka note append ho gaya.
- BACKLOG section order theek: 1 backlog list, 2 delete pass, 3 webui/api, 4 node_stack map, 5 skills plan, 6 audit fixes.
- Round 8 DONE (Dec 27): vector_db, document_query, scheduler wire, skills loader + batch 1, contributors/ + plugin-catalog/ delete.
## Round 8.1 DONE (Dec 27, m376 fixes)
- knowledge + document_query tools **core loop me live wire** (m376 #5): tools/knowledge_tools.py registry me registered (is_async=True, string-result contract ke hisab se JSON string return), _TOOL_MODULES me add. 5/5 tests live registry.dispatch pe (real faiss + asli file): tests/test_knowledge_tools.py.
- requirements.txt declared (m376 #3): 24 direct pinned deps, crontab==1.0.1 (scheduler ki dependency) included. Fresh venv install + 36 tests green: scripts/fresh_install_proof.txt. Note: mcp-types/pydantic-settings transitive hain (mcp-types pydantic>=2.12 mangta tha), requirements me nahi.
- generate_proof.py v2 fail-closed (m376 #1/#2/#4/#7): clean-tree guard (sirf IMPORT-PROOF.md chal sakta hai), file count **HEAD tree** se (aakhri commit ke baad hi generate), pytest -v se **har test ka naam** purani "31 tests" wali list ki jagah, skills loader ka asal code path (file:line, agent/skill_commands.py + tools/skills_sync.py inspect se), imports asli sys.executable se (helpers.vector_db + tools.knowledge_tools bhi shamil).

## Round 8.2 (Dec 27, m377 fixes) — ROUND 9 PAKKA
- Brain end-to-end proof (m377 #2): tests/test_e2e_brain.py — asli AIAgent loop (agent/conversation_loop.py:1816), sirf LLM stub, baaki sab asli: tool surface, turn loop, _execute_tool_calls (run_agent.py:1383 -> agent/tool_executor.py), registry dispatch, real faiss. 2/2 pass: knowledge add->search->final response, document_query asli file par. Brain ne LLM ko dono tools ke schemas diye (request kwargs me capture kiya).
- Badi galti pakdi gayi: r5 commit 785c68630 ("root scratch files removed") ne 3 ASLI modules uda diye the — max_constants_scratch.py + max_constants_scratch_detach.py + max_constants_scratch_stuck.py (scratch-dir retention ka asli code, 860 lines). Isse `import run_agent` poora toota tha (terminal_backends, max_cli/doctor_state, max_constants import karte hain). Git history se restore kiye; ab proof run_agent ka import bhi fail-closed check karta hai.
- Dependency EK jagah (m377 #3): pyproject.toml [project.dependencies] = source of truth (28 pins: 24 purane + psutil==7.2.2 + openai==3.76.1 — dono missing pakde gaye fresh install me), test extras [project.optional-dependencies] (pytest, pytest-asyncio). requirements.txt sirf pointer: `-e .[test]`.
- Fresh install script (m377 #4): scripts/fresh_install.sh committed — naya venv, requirements se install, import proof (run_agent included), poora suite. Fresh venv: 38/38 green (scripts/fresh_install_proof.txt).
- Suite breakup (m377 #1, "4 test kahan gaye" ka jawab): kuch gaya nahi, suite sirf badha. r7-era 13 (brain 6 + gateway_parse 3 + memory 4) -> r8 +18 (vector_db 6, task_scheduler 4, skills_loader 4, document_query 4) = 31 -> r8.1 +5 (knowledge_tools) = 36 -> r8.2 +2 (e2e brain) = 38.
- ROUND 9 PAKKA (m377 #5, Dec 28): helpers/tool.py + parallel_tools.py (tools adapter layer), tool_plugins/_goal (goal tracking: _50_include_goal.py, test_goal_plugin.py, goal.py), search engine wire, notify_user + scheduler_task_delete + scheduler.py, skills batch 2 (9 skills). Har round: file count + suite breakup + import OK proof file me (m377 #6, script ab ye khud likhta hai).

## Round 8.3 (Dec 27, m378 fixes)
- Scratch-named modules ko proper naam (m378 #5): max_constants_scratch.py -> scratch_retention.py, _detach -> scratch_retention_detach.py, _stuck -> scratch_retention_stuck.py (kunomax se aaye asli modules, function ke naam par). Saare importers (max_constants, doctor_state, terminal_backends/local) + detach ka subprocess string update; imports + 217 tests green.
- Chhupe deps pakde gaye (m378 #1): fastapi==0.116.1 + uvicorn==0.35.0 (109 asli files helpers/gateway/max_cli/plugins me import karte hain, declare nahi the) + snowballstemmer==3.2.1 (tools/tool_search* ka asli dep). pyproject [project.dependencies] me pins, requirements pointer wahi.
- Saare tool modules ka import test: tests/test_tool_modules_import.py — tools/ ke 179 modules parametrized import, sab pass. Chhupe dependency ya toota module ab suite me pakda jayega.
- ISKA ASLI FAL MILA: snowballstemmer install hone tak tools.deferral ka import chupke fail ho raha tha (top-level import tools.tool_search_catalog se), isliye Tool Search deferral hamesha skip hota tha aur knowledge e2e "green" sirf isliye thi. Dep lagte hi deferral activate hua aur knowledge/document_query defer ho gaye (toolset knowledge _DIRECT_SURFACE_TOOLSETS me nahi tha). Fix: knowledge toolset direct surface me add (tools/deferral.py) — wired core toolset kabhi defer nahi hoga. Suite: 217 passed.
- Proof script (m378 #2/#3/#4): pin count ab script pyproject.toml se khud ginta hai (32); stale DEPENDENCIES line (purana requirements hash + crontab note) hata kar pyproject-as-source section; poori test list hati, ab sirf summary + per-file breakup + EXCLUDED DIRS (tests/mindflow, tests/browser_engine, tests/sandbox, tests/a2a — pytest --ignore, unke subsystems wire hone par alag se).


## Round 9 DONE (Dec 27 raat, m379 ke 6)

**1) Import guard recursive:** tests/test_tool_modules_import.py ab rglob se poora repo chedta hai - **289/289 testable modules** (301 .py files, 12 __init__ chhod kar), 8.98s green.

**2) Behavior tests alag:** import file ab pure import-guard hai; asli behavior tests tests/test_plugin_class_tools.py me (10 tests: goal create/get/update-asli-semantics/complete, notify invalid+valid, scheduler create/list/find/delete + delete-missing, parallel pure paths, call_subordinate run/continue/reset/empty-message).

**3) Excluded dirs sahi:** sirf **tests/mindflow** asli exclude hai (5 files: sandbox/test_sandbox.py, test_docker_terminal.py, test_sandbox_manager.py, test_client.py, tools/test_browser_use_mcp.py - docker chahiye). generate_proof.py + fresh_install.sh ke extra --ignore flags hata diye.

**4) Skills proof:** imported-naam noise list se hata diya, sirf skill list.

**5) Round 9 wiring (kahan se liya, kya bana):**
- `tools/class_tool_bridge.py` (naya, Max): hermes ToolResponse subclass + agent shim -> max tools.registry dispatch. 7 class tools registered: goal, notify_user, search_engine, scheduler, scheduler_task_delete, parallel, call_subordinate.
- `tool_plugins/_goal/tools/goal.py` compat: _notify_goal_changed ka webui/state push r13 ke liye no-op seam.
- `tool_plugins/_notify_user/tools/notify_user.py` compat + `helpers/notification.py` (minimal NotificationManager: log + webui push hook).
- `tool_plugins/_scheduler/tools/scheduler.py` compat (TaskScheduler init, notification, webui guards), `scheduler_task_delete.py` Tool-subclass adapter.
- `tool_plugins/tools/call_subordinate.py` **rewrite** (hermes Delegation ka Max adapter): per-parent in-memory subordinate registry (reset/context-continue barkarar), run = parent ke model settings se AIAgent + run_conversation, depth limit 2, delegation toolset recursion se bahar. Stub-client test se REAL run: subordinate create -> continue same context -> reset naya banata hai.
- `agent/system_prompt.py` me `_goal_part()`: hermes _50_include_goal extension ka core-loop version - active goal volatile tier me, template `prompts/agent.extras.goal.md` (khud likha, hermes prompts tree source me nahi mila).
- `prompts/fw.notify_user.notification_sent.md` (khud likha, hermes prompts tree nahi mila).
- `helpers/state_monitor_integration.py`: webui/state push r13 ke liye graceful seam.
- **Skills batch 2 (9):** create-template, creative-project, diagram-maker, eightctl, gemini, gh-issues, gifgrep, github, gog (node_stack/skills se copy; brand scrub 0 hits; loader se asli load: test_batch2_skills_load). **Ab 52/52 landed** (round 10, batches 1-6 poore: node_stack/skills ke saare skill dirs copy + brand scrub clean, loader ka asli code path se per-skill smoke green). Plan 45/52 upar hata: 'kuch bhi chhoote nahi' ka matlab saare 52; test tests/test_skills_loader.py::test_all_node_stack_skills_load_through_loader 52-skill list ko node_stack/skills ke asli dirs se verify karta hai. Darwin-only 2 (apple-notes, apple-reminders, metadata 'os': ["darwin"]) Linux loader pe readiness gate se unsupported dete hain - platform gate ka asli proof, files land hui hain aur macOS pe load hongi. Loader suite ab 6/6 tests.

**6) Proof:** file count + suite breakup + import OK IMPORT-PROOF.md me (generate_proof.py v2 fail-closed).

**Suite:** 340 passed (0 failed) `--ignore=tests/mindflow` ke saath (mindflow docker tests exclude list me hain; bare run pe docker sandbox me nahi hai).

## Round 13 (2026-12-28): helpers ka faisla + duplicate jodi inventory

### Helpers faisla (rule 3: wire ya delete) — DONE, 21 delete
Python-level import scan + zero-live-refs scan ke baad 21 helpers delete hue
(+21 .dox.md, ~3,627 lines): job_loop, kvp, media_artifacts, perplexity_search,
print_catch, rfc_exchange, rfc_files, self_update, skills_cli, skills_import,
state_migration, system_packages, timed_input, virtual_desktop_routes,
document_query, duckduckgo_search, ephemeral_images, functions, migration,
performance, update_check.
- document_query: helpers copy 13-line stub tha; asli (528L, 27 extra symbols)
  tool_plugins/_document_query me live hai — copy delete, asli raha.
- duckduckgo_search: asli search mindflow/tool/search me (base.py provider
  pattern) — helpers copy dead duplicate.
- self_update: rule 8 ke khilaf tha (self-improve alag copy me, test+rollback).
  Backlog: self-improvement subsystem apna future round (alag copy me).
- baaki: kisi wired module ka import nahi, poora suite unke bina bhi pass.

### Duplicate jodi ka status
- tools/tool_plugins: already ek-ghar (tools/ ke andar wala folder pehle hi
  hata; root tool_plugins/ ab pack hai, rule 6 ka self-load uska kaam hai).
- agent/max_agent: already ek-ghar (delete ho chuka).
- gateway/tui_gateway: already ek-ghar (delete ho chuka).
- browser vs browser_engine: browser 18 py/6,171L vs browser_engine 47
  py/17,650L. browser_engine wired hai (proof MUST_IMPORT). Plan (round 14):
  browser/ ke unique pieces browser_engine me, live test, fir browser/ delete.
- skills vs optional-skills: skills 58 py/13,959L (core, 18/52 landed),
  optional-skills 107 py/30,470L (pack). Plan: overlap merge, ek loader path,
  pack rule 6 ke hisaab se self-load ho — koi dusrа implementation copy nahi.

## Round 13g (2026-12-28)
- python-multipart==0.0.20 pyproject me pin (fresh clone me FastAPI Form deps ke
  bina web_server 4 errors + dashboard mount 4 fails de raha tha; main env me
  globally installed tha isliye wahan green tha).
- Skills duplicate pair ka pehla hissa: flat darwin dupes delete (skills/apple-notes,
  skills/apple-reminders). Categorized copies (skills/apple/apple-*) rakhe —
  wahi platforms: [macos] gate rakhte hain jispe darwin-only loader test chalta hai.
- Bacche hue 5 duplicate pairs (skills round me ek karo, content dono taraf se
  bada hai, blind delete nahi): github (flat 159/cat 56), himalaya (79/304),
  obsidian (119/68), spike (51/197), xurl (118/436).

## Round 14 (2026-12-28): skills pairs merge + node_stack/apps faisla

### Skills duplicate pairs — DONE (5/5)
Har pair content-merge, blind delete nahi; loader test har commit ke baad chala (6 passed):
- github (5cf1f39a1): flat delete, unique bits cat me (async-merges.md + landing
  ownership, CI waiter, GH_CONFIG_DIR, sessionUrl footer, routing row).
- himalaya (f2b16e41e): cat (304L) flat se better tha, flat delete, kuch port nahi.
- obsidian (04c42e781): dono alag technique (cat filesystem-first, flat official
  obsidian CLI) — flat ka CLI content references/obsidian-cli.md me + SKILL.md me
  kab-kaunsi-technique ka section. Dono techniques ek copy me.
- spike (028f21d35): cat (GSD-adapted, 197L) keeper; flat se unique bits port
  (riskiest-first, A/B equal inputs, output workspace scoping, 3 Rules).
- xurl (57b5fea16): cat (v1.1.3, 436L) flat ka superset; sirf unready-video rule port.
File counts (git ls-tree): 83,061 -> 83,060 -> 83,057 -> 83,057 (obsidian net 0: flat
1 file out, 1 reference in) -> 83,056 -> 83,055.

### node_stack + apps ka faisla (inventory + delete-list)

Inventory (files/size, git ls-tree + du, 2026-12-28):
- node_stack (TS runtime, OpenClaw-derived, package name "max" v2026.12.15):
  total 68,053 files / 741M.
  - src/ 31,810 / 275M: 124 top entries (77 subsystem dirs + 47 loose files).
  - extensions/ 13,918 / 107M: TS provider/channel adapters (a2a, anthropic,
    amazon-bedrock, ...).
  - ui/ 8,540 / 131M: vite control UI.
  - apps/ 4,238 / 83M: TS-side apps.
  - scripts/ 3,372 / 40M; test/ 3,168 / 53M; packages/ 1,716 / 11M; qa/ 632;
    vendor/ 39 / 31M; crates/ 76; config/ 51; security/ 17; patches/ 15;
    skills/ 87 (52 skills rounds 8-10 me skills/ me land ho chuke);
    custodian-skills/ 4; docs/ 5; tools/ 2; git-hooks/ 1; top files 78
    (max.mjs, gateway-prewarm.mjs, node-runtime-*.mjs).
- apps/ (repo-root): total 8,276 files / 110M.
  - desktop/ 7,160 / 77M; docs/ 961 / 30M; shared/ 102 / 2.4M;
    bootstrap-installer/ 53 / 929K.

Wiring (live code ka sach):
- Python core node_stack ko import/use NAHI karta. Poore repo me node_stack ka
  reference sirf: tests/test_skills_loader.py (test docstrings, 52-skills copy
  provenance) + BACKLOG.md + PORT-MAP.md.
- apps/ wired hai: max_cli/main_desktop.py, linux_desktop_entry.py, venv_sync.py,
  source_build.py, model_catalog.py, models_catalog_static.py, bundle_migration/
  git_safety.py, gateway/scale_to_zero.py, display_config.py,
  evals/desktop_gateway_ticket_native/run.py — sab apps/desktop packaging glue
  (package.json, scripts/before-pack.mjs, release/, dist/, .staging-).

Faisla (classification):
- node_stack skills/: DELETE abhi possible — 52 skills already skills/ me land
  (rounds 8-10), loader test unhi pe chalta hai. Round 15 me delete.
- node_stack src/: PORT-VERIFY pending (PORT-MAP r6: gateway PORTED-CANDIDATE,
  skills/node-host/worker/daemon/templates PENDING-PORT, baaki VERIFY). Delete
  tabhi jab per-subsystem verification pass ho jaye — pehle nahi.
- node_stack extensions/, ui/, apps/, vendor/, test/, qa/, scripts/: TS-runtime
  internals. extensions/ provider adapters Python core ke liye nahi (models
  kunomax side se aate hain); ui/ alag vite UI hai, Max ka webui/dashboard
  gateway me already hai. Delete-list: ye sab src/ verify pass ke BAAD ek
  round me — node_stack poora to 68,053 files (repo 83,055 ka 82%).
- node_stack/README.md: stale branding (github.com/max/Max links, personal
  README) — node_stack delete plan ke saath irrelevant, alag cleanup nahi.
- apps/ desktop/ + shared/ + bootstrap-installer/: CORE-KEEP (wired packaging
  glue). apps/ docs/: DELETE (PORT-MAP r13 plan, browser-supervisor docs
  reference browser_dialog_tool.py docstring me hai — reference update karke).
- apps/ contributors/ + plugin-catalog: pehle hi delete (r8).

Round 15 order: (1) node_stack/skills delete + loader test; (2) apps/docs delete
+ reference update; (3) node_stack src/ port-verify pass subsystem-wise; (4)
uske baad poora node_stack delete (68,053 files out, repo ~15,000 pe aayega).
