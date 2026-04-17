from pptx import Presentation
import logging

logger = logging.getLogger(__name__)


class PPTParser:
    """
    Parse PowerPoint presentations (PPT/PPTX).
    Each slide becomes a Markdown section; speaker notes are appended.
    """

    def parse(self, file_path: str) -> str:
        prs = Presentation(file_path)
        sections: list[str] = []

        for i, slide in enumerate(prs.slides, start=1):
            slide_lines: list[str] = [f"## Slide {i}"]

            for shape in slide.shapes:
                if shape.has_text_frame:
                    for para in shape.text_frame.paragraphs:
                        text = para.text.strip()
                        if text:
                            slide_lines.append(text)

            # Append speaker notes if present
            if slide.has_notes_slide:
                notes_text = slide.notes_slide.notes_text_frame.text.strip()
                if notes_text:
                    slide_lines.append(f"\n> **Notes:** {notes_text}")

            if len(slide_lines) > 1:
                sections.append("\n".join(slide_lines))

        return "\n\n---\n\n".join(sections)
