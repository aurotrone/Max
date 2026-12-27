class ToolError(Exception):
    """Raised when a tool encounters an error."""

    def __init__(self, message):
        self.message = message


class MaxError(Exception):
    """Base exception for all Max errors"""


class TokenLimitExceeded(MaxError):
    """Exception raised when the token limit is exceeded"""
