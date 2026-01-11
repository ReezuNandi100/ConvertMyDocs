from PIL import Image
import pandas as pd
import os

def create_dummy_files():
    os.makedirs("test_files", exist_ok=True)
    
    # 1. Image
    img = Image.new('RGB', (100, 100), color = 'red')
    img.save('test_files/test_image.png')
    print("Created test_files/test_image.png")
    
    # 2. Excel
    df = pd.DataFrame({'A': [1, 2, 3], 'B': [4, 5, 6]})
    df.to_excel('test_files/test_excel.xlsx', index=False)
    print("Created test_files/test_excel.xlsx")
    
    # DOCX and PDF might be harder to generate without extra libs, 
    # but we can try basic text file renamed? 
    # No, converters will fail.
    # We can use reportlab for PDF if installed? Not in requirements.
    # We'll rely on the image and excel for first sanity check.

if __name__ == "__main__":
    create_dummy_files()
