from __future__ import annotations

from datetime import date
from pathlib import Path
from tempfile import TemporaryDirectory

from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.shared import Pt, RGBColor

from build_documentation_docx import add_markdown_file, configure_document


ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "docs" / "09-manual-do-usuario.md"
OUTPUT = ROOT / "docs" / "Pra Ja - Manual do Usuario.docx"


def main() -> None:
    doc = Document()
    configure_document(doc)
    for style_name in ("Title", "Heading 1", "Heading 2", "Heading 3"):
        doc.styles[style_name].font.color.rgb = RGBColor(22, 31, 41)

    title = doc.add_paragraph(style="Title")
    title.add_run("Manual de uso do Pra Já")
    subtitle = doc.add_paragraph()
    subtitle.add_run("Guia para clientes, prestadores e administradores nas versões web e mobile").font.size = Pt(12)
    stamp = doc.add_paragraph()
    stamp.add_run(f"Revisado em {date.today().strftime('%d/%m/%Y')}").font.size = Pt(9)

    with TemporaryDirectory() as temp_dir:
        body_path = Path(temp_dir) / "manual-body.md"
        body_path.write_text(SOURCE.read_text(encoding="utf-8").split("\n", 1)[1], encoding="utf-8")
        add_markdown_file(doc, body_path, first_section=True)
    footer = doc.sections[0].footer.paragraphs[0]
    footer.alignment = WD_ALIGN_PARAGRAPH.CENTER
    footer.add_run("Pra Já  |  Manual do usuário").font.size = Pt(8)

    doc.core_properties.title = "Manual de uso do Pra Já"
    doc.core_properties.subject = "Instruções para usuários das versões web e mobile"
    doc.core_properties.author = "Pra Já"
    doc.save(OUTPUT)
    print(OUTPUT)


if __name__ == "__main__":
    main()
