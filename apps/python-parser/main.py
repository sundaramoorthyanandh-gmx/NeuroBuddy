from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import tempfile
import os
import logging

from core.parsers import get_parser
from core.metadata_extractor import extract_metadata
from core.models import DocumentResponse

logging.basicConfig(level=logging.INFO, format="%(levelname)s  %(name)s  %(message)s")
logger = logging.getLogger("neurobuddy-parser")

app = FastAPI(
    title="NeuroBuddy Python Parser",
    description="Multi-format document → Markdown + structured metadata",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# MIME type → file extension map
SUPPORTED_TYPES: dict[str, str] = {
    "application/pdf":   "pdf",
    "text/plain":        "txt",
    "text/csv":          "csv",
    "application/vnd.ms-powerpoint":                                                  "ppt",
    "application/vnd.openxmlformats-officedocument.presentationml.presentation":      "pptx",
    "application/vnd.ms-excel":                                                       "xls",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet":              "xlsx",
    "application/msword":                                                              "doc",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document":        "docx",
}
VALID_EXTENSIONS = {"pdf", "txt", "csv", "ppt", "pptx", "xls", "xlsx", "doc", "docx"}


@app.get("/health")
async def health():
    return {"status": "ok", "service": "neurobuddy-python-parser", "version": "0.1.0"}


@app.post("/parse", response_model=DocumentResponse)
async def parse_document(file: UploadFile = File(...)):
    """
    Parse PDF, TXT, DOCX, XLSX, PPT, or CSV into structured Markdown + metadata.
    Returns markdown_content and metadata including extracted dates and numbers.
    """
    content_type = file.content_type or ""
    file_type = SUPPORTED_TYPES.get(content_type)

    # Fallback: detect from filename extension
    if not file_type and file.filename:
        ext = os.path.splitext(file.filename)[1].lower().lstrip(".")
        if ext in VALID_EXTENSIONS:
            file_type = ext

    if not file_type:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file type. Got: '{content_type or file.filename}'. "
                   f"Supported: PDF, TXT, CSV, PPT, PPTX, XLS, XLSX, DOC, DOCX",
        )

    logger.info(f"Parsing '{file.filename}' as [{file_type.upper()}]")

    # Write to a temp file (docling and python-pptx need a file path)
    with tempfile.NamedTemporaryFile(suffix=f".{file_type}", delete=False) as tmp:
        content = await file.read()
        tmp.write(content)
        tmp_path = tmp.name

    try:
        parser = get_parser(file_type)
        markdown_content = parser.parse(tmp_path)

        metadata = extract_metadata(
            markdown_content=markdown_content,
            filename=file.filename or "unknown",
            file_type=file_type,
        )

        logger.info(
            f"Done — {metadata['wordCount']} words | "
            f"{len(metadata['extractedDates'])} dates | "
            f"{len(metadata['extractedNumbers'])} numbers"
        )

        return DocumentResponse(markdownContent=markdown_content, metadata=metadata)

    except Exception as exc:
        logger.error(f"Parse failed for '{file.filename}': {exc}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Parsing failed: {str(exc)}")

    finally:
        os.unlink(tmp_path)
