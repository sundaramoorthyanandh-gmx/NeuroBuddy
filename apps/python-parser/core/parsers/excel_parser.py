import pandas as pd
import logging

logger = logging.getLogger(__name__)


class ExcelParser:
    """
    Parse Excel workbooks (XLS/XLSX) using Pandas.
    Each sheet becomes a Markdown section with a table.
    """

    def parse(self, file_path: str) -> str:
        xl = pd.ExcelFile(file_path)
        sections: list[str] = []

        for sheet_name in xl.sheet_names:
            df = pd.read_excel(file_path, sheet_name=sheet_name)
            df = df.dropna(how="all").fillna("")

            if df.empty:
                continue

            rows, cols = df.shape
            sections.append(f"## Sheet: {sheet_name} ({rows} rows × {cols} columns)\n")
            sections.append(df.to_markdown(index=False))
            sections.append("")

        return "\n\n".join(sections)
