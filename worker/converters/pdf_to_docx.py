from pdf2docx import Converter
import os

def convert(input_path: str, output_dir: str) -> str:
    output_filename = os.path.splitext(os.path.basename(input_path))[0] + ".docx"
    output_path = os.path.join(output_dir, output_filename)
    
    cv = Converter(input_path)
    cv.convert(output_path)
    cv.close()
    
    return output_path
