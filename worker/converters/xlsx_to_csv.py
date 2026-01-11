import pandas as pd
import os

def convert(input_path: str, output_dir: str) -> str:
    output_filename = os.path.splitext(os.path.basename(input_path))[0] + ".csv"
    output_path = os.path.join(output_dir, output_filename)
    
    df = pd.read_excel(input_path)
    df.to_csv(output_path, index=False)
    
    return output_path
