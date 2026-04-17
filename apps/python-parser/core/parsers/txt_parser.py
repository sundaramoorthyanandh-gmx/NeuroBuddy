import logging

logger = logging.getLogger(__name__)


class TXTParser:
    """Parse plain text files — reads as-is."""

    def parse(self, file_path: str) -> str:
        with open(file_path, "r", encoding="utf-8", errors="replace") as f:
            return f.read()
