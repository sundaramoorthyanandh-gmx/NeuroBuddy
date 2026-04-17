from .pdf_parser import PDFParser
from .txt_parser import TXTParser
from .csv_parser import CSVParser
from .excel_parser import ExcelParser
from .docx_parser import DOCXParser
from .ppt_parser import PPTParser

_PARSERS = {
    "pdf":  PDFParser,
    "txt":  TXTParser,
    "csv":  CSVParser,
    "xls":  ExcelParser,
    "xlsx": ExcelParser,
    "doc":  DOCXParser,
    "docx": DOCXParser,
    "ppt":  PPTParser,
    "pptx": PPTParser,
}


def get_parser(file_type: str):
    cls = _PARSERS.get(file_type)
    if not cls:
        raise ValueError(f"No parser registered for file type: '{file_type}'")
    return cls()
