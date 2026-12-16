import os
import sys
import json
import re
from pathlib import Path

# Ensure Windows stdout prints UTF-8 cleanly
if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8')

import pypdfium2 as pdfium
from pypdf import PdfReader

ROOT_DIR = Path(os.environ.get("QNOVA_PROJECT_ROOT", Path(__file__).resolve().parents[1])).resolve()
KB_DIR = Path(os.environ.get("QNOVA_KB_DIR", ROOT_DIR / "qnova lectures" / "knowledge base"))
EXTRACTED_DIR = Path(os.environ.get("QNOVA_EXTRACTED_DIR", ROOT_DIR / "assets" / "extracted"))
CONTEXT_CACHE_DIR = Path(os.environ.get("QNOVA_CONTEXT_CACHE_DIR", ROOT_DIR / "lectures_workspace" / "context"))
NOTES_PDF = Path(os.environ.get("QNOVA_NOTES_PDF", KB_DIR / "quantum computing lectures notes.pdf"))
CURRICULUM_REF_PDF = Path(os.environ.get("QNOVA_CURRICULUM_REFERENCE_PDF", KB_DIR / "curcullum reference.pdf"))
QUANTUM_CURR_PDF = Path(os.environ.get("QNOVA_QUANTUM_CURRICULUM_PDF", KB_DIR / "quantum curruculum.pdf"))

CONTEXT_CACHE_DIR.mkdir(parents=True, exist_ok=True)

def pull_context(module_id="B1", class_id="B1_03", class_title="Single-Qubit Quantum Gates: Pauli and Hadamard", keywords=None):
    if not re.fullmatch(r"[A-Za-z0-9_-]+", module_id) or not re.fullmatch(r"[A-Za-z0-9_-]+", class_id):
        raise ValueError("module_id and class_id must contain only letters, numbers, underscores or hyphens")
    if keywords is None:
        keywords = []
    
    # 1. Normalize Search Keywords
    search_terms = [k.lower().strip() for k in keywords if len(k.strip()) > 2]
    title_terms = re.findall(r'\b[a-zA-Z]{3,}\b', class_title.lower())
    for t in title_terms:
        if t not in ['the', 'and', 'for', 'with', 'from', 'into', 'class']:
            search_terms.append(t)
    search_terms = list(dict.fromkeys(search_terms))
    
    # Module output directories for PDF assets
    module_pdf_assets_dir = EXTRACTED_DIR / module_id / "pdf_assets"
    module_pdf_assets_dir.mkdir(parents=True, exist_ok=True)
    
    collected_pdf_assets = []
    collected_pptx_images = []
    collected_curriculum_assets = []
    
    # 2. Search in Extracted PPTX Module Knowledge
    module_json = EXTRACTED_DIR / module_id / "module_knowledge.json"
    matching_slides = []
    
    if module_json.exists():
        try:
            with open(module_json, "r", encoding="utf-8") as f:
                data = json.load(f)
                slides = data.get("slides", [])
                for s in slides:
                    text_blob = " ".join(s.get("text", [])).lower()
                    score = sum(1 for term in search_terms if term in text_blob)
                    if score > 0:
                        matching_slides.append({
                            "slideNumber": s.get("slideNumber"),
                            "score": score,
                            "text": s.get("text", []),
                            "images": s.get("images", [])
                        })
                        for img_path in s.get("images", []):
                            resolved_img = Path(img_path)
                            if not resolved_img.is_absolute():
                                resolved_img = ROOT_DIR / resolved_img
                            if resolved_img.exists() and str(resolved_img) not in collected_pptx_images:
                                collected_pptx_images.append(str(resolved_img))
                
                # Sort slides by relevance score descending
                matching_slides.sort(key=lambda x: x["score"], reverse=True)
        except Exception as e:
            sys.stderr.write(f"Error reading module JSON: {e}\n")
    
    # 3. Pull & Render Assets from Lecture Notes PDF (Ronald de Wolf)
    book_excerpts = []
    if NOTES_PDF.exists():
        try:
            reader = PdfReader(str(NOTES_PDF))
            pdf_doc = pdfium.PdfDocument(str(NOTES_PDF))
            
            scored_pages = []
            for p_idx in range(len(reader.pages)):
                try:
                    page = reader.pages[p_idx]
                    page_text = page.extract_text() or ""
                    p_lower = page_text.lower()
                    
                    # Skip bibliography/index pages: they match keywords but teach nothing.
                    if len(re.findall(r"\[\d+\]", page_text)) > 6 or page_text.count(". . .") > 5:
                        continue
                    matches = sum(1 for term in search_terms if term in p_lower)
                    if matches >= 2:
                        scored_pages.append((p_idx + 1, matches, page_text))
                except Exception:
                    continue
            
            # Sort pages by relevance
            scored_pages.sort(key=lambda x: x[1], reverse=True)
            
            # Take top 2 most relevant pages and render high-res visual assets
            for p_num, score, p_text in scored_pages[:4]:
                # Extract text excerpt
                clean_lines = [l.strip() for l in p_text.split('\n') if len(l.strip()) > 25]
                snippet = " ".join(clean_lines[:14])[:1400]
                book_excerpts.append({
                    "source": "Quantum Computing Lecture Notes (Ronald de Wolf)",
                    "page": p_num,
                    "relevanceScore": score,
                    "snippet": snippet
                })
                
                # Render high-res visual slide asset from PDF using pypdfium2
                rendered_img_name = f"{class_id}_notes_page_{p_num}.png"
                rendered_img_path = module_pdf_assets_dir / rendered_img_name
                
                if not rendered_img_path.exists():
                    try:
                        p_obj = pdf_doc[p_num - 1]
                        pil_img = p_obj.render(scale=1.6).to_pil()
                        pil_img.save(str(rendered_img_path), "PNG")
                    except Exception as re_err:
                        sys.stderr.write(f"Error rendering PDF page {p_num}: {re_err}\n")
                
                # Full-page renders are unreadable on video; keep them out of the diagram list.
                
                # Also check if page has embedded raster figures
                try:
                    target_page = reader.pages[p_num - 1]
                    for img_idx, img_obj in enumerate(target_page.images):
                        fig_name = f"{class_id}_fig_p{p_num}_{img_idx}_{img_obj.name}"
                        fig_path = module_pdf_assets_dir / fig_name
                        if not fig_path.exists():
                            with open(fig_path, "wb") as f_img:
                                f_img.write(img_obj.data)
                        if fig_path.exists() and str(fig_path) not in collected_pdf_assets:
                            collected_pdf_assets.append(str(fig_path))
                except Exception:
                    pass
        except Exception as e:
            sys.stderr.write(f"Error extracting from notes PDF: {e}\n")
            
    # 4. Pull Relevant Curriculum Infographic Diagrams from Reference PDFs
    pdf_extracted_dir = ROOT_DIR / "assets" / "pdf_extracted"
    if pdf_extracted_dir.exists():
        for f in os.listdir(pdf_extracted_dir):
            if f.endswith((".jpg", ".png")):
                full_asset_path = str(pdf_extracted_dir / f)
                # Course-brochure pages (fees, ads, branding) are never teaching figures.
                if False:
                    if len(collected_curriculum_assets) < 4 and full_asset_path not in collected_curriculum_assets:
                        collected_curriculum_assets.append(full_asset_path)

    # 5. Prioritize Class-Specific PDF Rendered Assets First, followed by PPTX images
    # PPTX figures from the most relevant slides first: they are designed for screens.
    final_diagram_assets = []
    for s in matching_slides[:14]:
        for asset in s.get("images", []):
            if os.path.exists(asset) and asset not in final_diagram_assets:
                final_diagram_assets.append(asset)
    # Then figures embedded in the lecture-notes PDF
    for asset in collected_pdf_assets:
        if asset not in final_diagram_assets:
            final_diagram_assets.append(asset)
            
    # Add curriculum infographics
    for asset in collected_curriculum_assets:
        if len(final_diagram_assets) < 16 and asset not in final_diagram_assets:
            final_diagram_assets.append(asset)

    result = {
        "classId": class_id,
        "classTitle": class_title,
        "moduleId": module_id,
        "searchTermsUsed": search_terms,
        "relevantSlidesCount": len(matching_slides),
        "topRelevantSlides": matching_slides[:14],
        "diagramAssets": final_diagram_assets[:16],
        "textbookExcerpts": book_excerpts
    }
    
    # Save persistent class context record
    cache_file = CONTEXT_CACHE_DIR / f"{class_id}_context.json"
    with open(cache_file, "w", encoding="utf-8") as f:
        json.dump(result, f, indent=2, ensure_ascii=False)
        
    print(json.dumps(result, indent=2, ensure_ascii=False))
    return result

if __name__ == "__main__":
    mod = sys.argv[1] if len(sys.argv) > 1 else "B1"
    cid = sys.argv[2] if len(sys.argv) > 2 else "B1_03"
    title = sys.argv[3] if len(sys.argv) > 3 else "Single-Qubit Quantum Gates: Pauli and Hadamard"
    keywords = json.loads(sys.argv[4]) if len(sys.argv) > 4 else []
    if not isinstance(keywords, list) or not all(isinstance(k, str) for k in keywords):
        raise ValueError("keywords argument must be a JSON array of strings")
    pull_context(mod, cid, title, keywords)
