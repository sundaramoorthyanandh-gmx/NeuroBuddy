from docx import Document
import logging

logger = logging.getLogger(__name__)


class DOCXParser:
    """
    Parse Word documents (DOC/DOCX).
    Preserves heading hierarchy and converts tables to Markdown.
    """

    def parse(self, file_path: str) -> str:
        doc = Document(file_path)
        sections: list[str] = []

        for element in doc.element.body:
            tag = element.tag.split("}")[-1] if "}" in element.tag else element.tag

            if tag == "p":
                para = next(
                    (p for p in doc.paragraphs if p._element is element), None
                )
                if para and para.text.strip():
                    style = para.style.name if para.style else ""
                    if "Heading 1" in style:
                        sections.append(f"# {para.text}")
                    elif "Heading 2" in style:
                        sections.append(f"## {para.text}")
                    elif "Heading 3" in style:
                        sections.append(f"### {para.text}")
                    else:
                        sections.append(para.text)

            elif tag == "tbl":
                table = next(
                    (t for t in doc.tables if t._element is element), None
                )
                if table:
                    sections.append(self._table_to_markdown(table))

        return "\n\n".join(s for s in sections if s.strip())

    @staticmethod
    def _table_to_markdown(table) -> str:
        rows: list[str] = []
        for i, row in enumerate(table.rows):
            cells = [cell.text.strip().replace("\n", " ") for cell in row.cells]
            rows.append("| " + " | ".join(cells) + " |")
            if i == 0:
                rows.append("|" + " :--- |" * len(cells))
        return "\n".join(rows)
