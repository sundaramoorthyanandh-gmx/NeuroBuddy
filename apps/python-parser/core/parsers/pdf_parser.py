import logging
from docling.document_converter import DocumentConverter

logger = logging.getLogger(__name__)


class PDFParser:
    """
    Parse PDFs using Docling.
    Docling preserves tables, headings, lists, and multi-column layouts —
    producing high-quality Markdown for embedding.
    """

    def parse(self, file_path: str) -> str:
        converter = DocumentConverter()
        result = converter.convert(file_path)
        return result.document.export_to_markdown()
