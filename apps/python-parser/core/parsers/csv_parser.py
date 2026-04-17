import pandas as pd
import logging

logger = logging.getLogger(__name__)


class CSVParser:
    """Parse CSV files into a Markdown table using Pandas."""

    def parse(self, file_path: str) -> str:
        df = pd.read_csv(file_path)
        df = df.fillna("")
        rows, cols = df.shape
        header = f"## CSV Data ({rows} rows × {cols} columns)\n\n"
        return header + df.to_markdown(index=False)
