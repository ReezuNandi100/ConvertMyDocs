import fitz  # PyMuPDF
import os
import zipfile
from typing import Union, List

def convert(input_path: Union[str, List[str]], output_dir: str) -> str:
    # Handle list input (though unlikely for pdf conversion unless batch)
    if isinstance(input_path, list):
        input_path = input_path[0]

    doc = fitz.open(input_path)
    output_files = []

    for i in range(len(doc)):
        page = doc.load_page(i)  # number of page
        pix = page.get_pixmap()
        output_filename = f"page_{i+1}.jpg"
        output_path = os.path.join(output_dir, output_filename)
        pix.save(output_path)
        output_files.append(output_path)
    
    doc.close()
        
    if len(output_files) == 0:
        raise Exception("PDF has no pages")

    if len(output_files) == 1:
        return output_files[0]
    else:
        # ZIP them
        zip_filename = os.path.splitext(os.path.basename(input_path))[0] + "_images.zip"
        zip_path = os.path.join(output_dir, zip_filename)
        with zipfile.ZipFile(zip_path, 'w') as zipf:
            for file_path in output_files:
                zipf.write(file_path, arcname=os.path.basename(file_path))
                os.remove(file_path)
        return zip_path
