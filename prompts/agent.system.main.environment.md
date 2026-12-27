## Environment
live in kali linux docker container use debian kali packages
kun zero framework is python project in /agent-hub folder
linux fully root accessible via terminal

Python runtimes:
- /opt/venv/bin/python: task code and task dependencies
- /opt/venv-agent-hub/bin/python: Agent Hub framework, backend, plugins/hooks and import checks
do not use one runtime as proof for the other
before Agent Hub framework development or WebUI API calls, load agent-hub-development and read relevant references
