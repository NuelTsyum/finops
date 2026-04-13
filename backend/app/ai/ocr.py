"""
OCR Engine — PaddleOCR primary, Tesseract fallback
Accepts raw bytes (PDF or image), returns extracted text.
"""
import io
import logging
from pathlib import Path

import fitz  # PyMuPDF — PDF → image
import numpy as np
from PIL import Image

from app.core.config import settings

logger = logging.getLogger(__name__)


def _pdf_to_images(file_bytes: bytes) -> list[np.ndarray]:
    """Convert each PDF page to a numpy image array."""
    doc = fitz.open(stream=file_bytes, filetype="pdf")
    images = []
    for page in doc:
        pix = page.get_pixmap(dpi=200)
        img = Image.frombytes("RGB", [pix.width, pix.height], pix.samples)
        images.append(np.array(img))
    return images


def _run_paddleocr(images: list[np.ndarray]) -> str:
    from paddleocr import PaddleOCR
    ocr = PaddleOCR(use_angle_cls=True, lang="en", show_log=False)
    lines = []
    for img in images:
        result = ocr.ocr(img, cls=True)
        if result and result[0]:
            for line in result[0]:
                lines.append(line[1][0])
    return "\n".join(lines)


def _run_tesseract(images: list[np.ndarray]) -> str:
    import pytesseract
    pages = []
    for img in images:
        pil_img = Image.fromarray(img)
        pages.append(pytesseract.image_to_string(pil_img))
    return "\n".join(pages)


async def extract_text(file_bytes: bytes, content_type: str) -> str:
    """
    Main entry point.
    content_type: 'application/pdf' | 'image/jpeg' | 'image/png' etc.
    Returns raw OCR text.
    """
    if "pdf" in content_type:
        images = _pdf_to_images(file_bytes)
    else:
        img = Image.open(io.BytesIO(file_bytes)).convert("RGB")
        images = [np.array(img)]

    try:
        if settings.OCR_ENGINE == "paddleocr":
            return _run_paddleocr(images)
        return _run_tesseract(images)
    except Exception as e:
        logger.warning(f"Primary OCR failed ({e}), falling back to tesseract")
        return _run_tesseract(images)
