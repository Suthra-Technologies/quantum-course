import os
import sys
import json
import io
import hashlib
import argparse
import re
from pathlib import Path
from PIL import Image
from pptx import Presentation
from pptx.enum.shapes import MSO_SHAPE_TYPE

PROJECT_ROOT = Path(os.environ.get("QNOVA_PROJECT_ROOT", Path(__file__).resolve().parents[1])).resolve()
KB_DIR = Path(os.environ.get("QNOVA_KB_DIR", PROJECT_ROOT / "qnova lectures" / "knowledge base"))
PPTX_PATH = Path(os.environ.get(
    "QNOVA_PPTX_PATH",
    KB_DIR / "Quantum_Nova_Labs_Quantum_Computing_Course_InDepth.pptx"
))
OUTPUT_DIR = Path(os.environ.get("QNOVA_EXTRACTED_DIR", PROJECT_ROOT / "assets" / "extracted"))
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

def extract_module_data(target_module="B1", max_slides=200):
    print(f"Extracting knowledge for Module: {target_module}...")
    if not re.fullmatch(r"[A-Za-z0-9_-]+", target_module):
        raise ValueError(f"Invalid module identifier: {target_module!r}")
    if max_slides < 1:
        raise ValueError("max_slides must be at least 1")
    if not PPTX_PATH.exists():
        raise FileNotFoundError(f"Course PPTX not found: {PPTX_PATH}")
    prs = Presentation(str(PPTX_PATH))
    
    module_dir = OUTPUT_DIR / target_module
    os.makedirs(module_dir, exist_ok=True)
    images_dir = module_dir / "images"
    os.makedirs(images_dir, exist_ok=True)
    
    extracted_slides = []
    image_count = 0
    seen_hashes = set()
    in_target_module = False
    
    for idx, slide in enumerate(prs.slides):
        slide_text = []
        is_module_header = False
        
        for shape in slide.shapes:
            if shape.has_text_frame:
                txt = shape.text.strip()
                if txt:
                    # The course is unbranded: drop the organisation footer text.
                    txt = re.sub(r"(?i)\b(?:quantum\s*nova(?:\s*labs)?|q\s*nova(?:\s*labs)?)\b", "", txt)
                    txt = re.sub(r"(?:\s*[\u00b7\u2022|]\s*){2,}", " \u00b7 ", txt).strip(" \u00b7")
                    if not txt:
                        continue
                    slide_text.append(txt)
                    if re.search(rf"\bMODULE\s+{target_module}\b", txt, re.IGNORECASE):
                        is_module_header = True
                        in_target_module = True
        
        # Stop if we hit the next module
        if in_target_module and not is_module_header:
            full_text = " ".join(slide_text)
            if re.search(r"\bMODULE\s+[A-Z0-9]+\b", full_text, re.IGNORECASE) and not re.search(rf"\bMODULE\s+{target_module}\b", full_text, re.IGNORECASE):
                if "OVERVIEW" in full_text.upper():
                    break
        
        if in_target_module:
            # Extract images from slide
            slide_images = []
            for s_idx, shape in enumerate(slide.shapes):
                if shape.shape_type == MSO_SHAPE_TYPE.PICTURE:
                    try:
                        image = shape.image
                        # Skip branding: the deck repeats one logo on every slide, and
                        # small or banner-shaped pictures are never teaching figures.
                        digest = hashlib.md5(image.blob).hexdigest()
                        if digest in seen_hashes:
                            continue
                        seen_hashes.add(digest)
                        w, h = Image.open(io.BytesIO(image.blob)).size
                        if w < 300 or h < 200 or w / max(1, h) > 3.5:
                            continue
                        ext = image.ext or "png"
                        img_filename = f"diagram_slide_{idx+1}_{s_idx}.{ext}"
                        img_path = images_dir / img_filename
                        with open(img_path, "wb") as f:
                            f.write(image.blob)
                        rel_path = (Path("assets") / "extracted" / target_module / "images" / img_filename).as_posix()
                        slide_images.append(rel_path)
                        image_count += 1
                    except Exception as e:
                        pass
            
            extracted_slides.append({
                "slideNumber": idx + 1,
                "text": slide_text,
                "images": slide_images
            })
            
            if len(extracted_slides) >= max_slides:
                break
    
    manifest_path = module_dir / "module_knowledge.json"
    with open(manifest_path, "w", encoding="utf-8") as f:
        json.dump({
            "moduleId": target_module,
            "totalSlides": len(extracted_slides),
            "totalImages": image_count,
            "slides": extracted_slides
        }, f, indent=2)
    
    print(f"Extraction complete! {len(extracted_slides)} slides and {image_count} images saved to {module_dir}")
    return str(manifest_path)

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Extract module slides and diagrams from the course PPTX.")
    parser.add_argument("module_id", nargs="?", default="B1")
    parser.add_argument("max_slides", nargs="?", type=int, default=200)
    args = parser.parse_args()
    extract_module_data(args.module_id, args.max_slides)
