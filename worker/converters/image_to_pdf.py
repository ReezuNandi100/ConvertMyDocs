from PIL import Image
import os
from typing import List, Union

def convert(input_path: Union[str, List[str]], output_dir: str) -> str:
    # If input_path is a list, it's multiple images.
    # If single string, it's one image.
    
    if isinstance(input_path, str):
        input_paths = [input_path]
    else:
        input_paths = input_path

    if not input_paths:
        raise Exception("No input files provided")

    output_filename = "merged_images.pdf" # Default name
    # If single file, use its name?
    if len(input_paths) == 1:
        output_filename = os.path.splitext(os.path.basename(input_paths[0]))[0] + ".pdf"
    
    output_path = os.path.join(output_dir, output_filename)
    
    opened_images = []
    try:
        # Open all images and convert to RGB
        for p in input_paths:
            img = Image.open(p)
            if img.mode != 'RGB':
                img = img.convert('RGB')
            opened_images.append(img)
        
        if not opened_images:
             raise Exception("No valid images found")

        # Save first image with others appended
        base_image = opened_images[0]
        if len(opened_images) > 1:
            base_image.save(output_path, save_all=True, append_images=opened_images[1:])
        else:
            base_image.save(output_path)
            
        return output_path
    finally:
        # Close images? Pillow usually handles it but good practice?
        # They will be closed when GC'd or we can leave it.
        pass
