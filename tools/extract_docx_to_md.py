import argparse
import os
import re
import zipfile
import xml.etree.ElementTree as ET


def _iter_paragraph_texts(document_xml: str) -> list[str]:
    # DOCX WordprocessingML namespace
    ns = {"w": "http://schemas.openxmlformats.org/wordprocessingml/2006/main"}
    root = ET.fromstring(document_xml)

    paragraphs: list[str] = []
    for p in root.findall(".//w:body/w:p", ns):
        runs = []
        for t in p.findall(".//w:t", ns):
            if t.text:
                runs.append(t.text)
        text = "".join(runs)
        # Normalize non-breaking spaces and excessive whitespace
        text = text.replace("\u00a0", " ")
        text = re.sub(r"\s+", " ", text).strip()
        if text:
            paragraphs.append(text)
    return paragraphs


def extract_docx_to_markdown(docx_path: str) -> str:
    with zipfile.ZipFile(docx_path, "r") as zf:
        xml_bytes = zf.read("word/document.xml")
    document_xml = xml_bytes.decode("utf-8", errors="replace")
    paragraphs = _iter_paragraph_texts(document_xml)
    return "\n\n".join(paragraphs) + "\n"


def main() -> int:
    parser = argparse.ArgumentParser(description="Extract text from a .docx proposal into a simple .md file.")
    parser.add_argument("docx", help="Path to .docx")
    parser.add_argument("--out", help="Output .md path (default: same name with .md)")
    args = parser.parse_args()

    docx_path = os.path.abspath(args.docx)
    if not os.path.exists(docx_path):
        raise SystemExit(f"File not found: {docx_path}")
    if not docx_path.lower().endswith(".docx"):
        raise SystemExit("Input must be a .docx")

    out_path = os.path.abspath(args.out) if args.out else os.path.splitext(docx_path)[0] + ".md"

    md = extract_docx_to_markdown(docx_path)
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    with open(out_path, "w", encoding="utf-8") as f:
        f.write(md)

    print(f"Wrote: {out_path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
