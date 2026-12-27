"""Shell-path patterns for the Max home and its protected stores (#109367).

The terminal approval gate (approval.detection.patterns) prompts before destructive verbs reach these
targets; the store list is MAX_PROTECTED_SUBPATHS, shared with agent.file_safety's write deny.
"""
import re

from max_cli.home_data_layout import MAX_PROTECTED_SUBPATHS

# The Max home itself and the application-owned stores the file tools refuse to write
# (MAX_PROTECTED_SUBPATHS: state.db, sessions/, vault/, ...). Destroying them is recoverable only
# from backup, so destructive shell verbs on these targets prompt; reads and copies OUT stay clean.
_MAX_HOME_ROOT = r'(?:~/\.max|(?:\$home|\$\{home\})/\.max|(?:\$max_home|\$\{max_home\}))'
_PATH_WORD_END = r'["\']?(?=[\s"\'`;|&<>()]|$)'
# A store, its SQLite sidecars (state.db-wal) or a path inside a directory store (sessions/x.jsonl).
# Neighbours such as state.db.bak or sessions-old.tar are not stores (agent.file_safety agrees).
_MAX_STORE_FILE = (
    _MAX_HOME_ROOT + r'/(?:' + '|'.join(
        re.escape(sub) + (r'(?:-wal|-shm|-journal)?' if sub.endswith('.db') else r'(?:/[^\s"\'`;|&<>()]*)?')
        for sub in MAX_PROTECTED_SUBPATHS) + r')' + _PATH_WORD_END
)
# Overwrites inside credential directories must prompt (vault.key, MCP OAuth tokens, browser cookies).
# New session transcript files stay clean, as before; only the sessions/ root is an overwrite target.
_MAX_STORE_ROOT = (
    _MAX_HOME_ROOT + r'/(?:' + '|'.join(
        re.escape(sub) + (
            r'(?:-wal|-shm|-journal)?' if sub.endswith('.db')
            else r'/?' if sub == 'sessions' else r'(?:/[^\s"\'`;|&<>()]*)?'
        )
        for sub in MAX_PROTECTED_SUBPATHS) + r')' + _PATH_WORD_END
)
_MAX_HOME_BARE = rf'{_MAX_HOME_ROOT}/?\*?{_PATH_WORD_END}'
_MAX_STORE_PATH = rf'(?:{_MAX_STORE_FILE}|{_MAX_HOME_BARE})'
