import subprocess
import os
import sys
from typing import Union, List
from docx import Document
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import letter
from reportlab.lib.units import inch

def convert_simple(input_path, output_path):
    """Fallback converter using python-docx and reportlab. Does NOT preserve formatting well."""
    doc = Document(input_path)
    c = canvas.Canvas(output_path, pagesize=letter)
    width, height = letter
    text = c.beginText(40, height - 40)
    text.setFont("Helvetica", 12)
    
    for para in doc.paragraphs:
        # Basic parsing: split by newlines if any, handle simplistic wrapping
        # This is extremely basic. 
        content = para.text
        if not content:
            continue
            
        # Wrap text (simplistic)
        words = content.split()
        line = []
        for word in words:
            if c.stringWidth(' '.join(line + [word]), "Helvetica", 12) < (width - 80):
                line.append(word)
            else:
                text.textLine(' '.join(line))
                line = [word]
                if text.getY() < 40: # New page
                    c.drawText(text)
                    c.showPage()
                    text = c.beginText(40, height - 40)
                    text.setFont("Helvetica", 12)
        if line:
            text.textLine(' '.join(line))
            
    c.drawText(text)
    c.save()

def convert(input_path: Union[str, List[str]], output_dir: str) -> str:
    if isinstance(input_path, list):
        input_path = input_path[0]

    filename = os.path.splitext(os.path.basename(input_path))[0] + ".pdf"
    output_path = os.path.join(output_dir, filename)

    # Try finding soffice
    soffice_path = "soffice"
    if os.path.exists("/Applications/LibreOffice.app/Contents/MacOS/soffice"):
        soffice_path = "/Applications/LibreOffice.app/Contents/MacOS/soffice"
    elif os.path.exists("/opt/homebrew/bin/soffice"):
        soffice_path = "/opt/homebrew/bin/soffice"
        
    cmd = [
        soffice_path,
        "--headless",
        "--convert-to", "pdf",
        "--outdir", output_dir,
        input_path
    ]
    
    print(f"Running command: {' '.join(cmd)}")
    try:
        result = subprocess.run(cmd, capture_output=True, text=True)
        if result.returncode != 0:
            print(f"LibreOffice failed (code {result.returncode}), trying fallback...")
            raise Exception("LibreOffice failed")
    except Exception as e:
        print(f"Using fallback converter due to: {e}")
        try:
             convert_simple(input_path, output_path)
             return output_path
        except Exception as fallback_error:
             # If fallback also fails, raise original or both?
             raise Exception(f"Conversion failed. LibreOffice error: {e}. Fallback error: {fallback_error}")

    if not os.path.exists(output_path):
         # Check if it created it with a different name?
         # LibreOffice usually keeps the same basename.
         raise Exception(f"LibreOffice did not create output file at {output_path}. Output dir content: {os.listdir(output_dir)}")

    return output_path
