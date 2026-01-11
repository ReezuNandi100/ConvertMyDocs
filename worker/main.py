import os
import shutil
import uuid
import logging
from typing import Optional, List
from fastapi import FastAPI, UploadFile, File, Form, HTTPException, BackgroundTasks
from fastapi.responses import FileResponse
from converters import image_to_pdf, pdf_to_image, docx_to_pdf, pdf_to_docx, xlsx_to_csv

app = FastAPI()

# Setup logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

TEMP_DIR = "/tmp/convertmydocs_worker"
os.makedirs(TEMP_DIR, exist_ok=True)

def cleanup_file(path: str):
    """Deletes the file after response is sent."""
    try:
        if os.path.exists(path):
            os.remove(path)
            logger.info(f"Deleted temp file: {path}")
    except Exception as e:
        logger.error(f"Error deleting file {path}: {e}")

@app.post("/convert")
async def convert(
    background_tasks: BackgroundTasks,
    files: List[UploadFile] = File(...),
    conversion_type: str = Form(...),
):
    job_id = str(uuid.uuid4())
    job_dir = os.path.join(TEMP_DIR, job_id)
    os.makedirs(job_dir, exist_ok=True)

    input_paths = []
    
    # Save uploaded files
    try:
        for file in files:
            input_filename = file.filename or f"input_{len(input_paths)}"
            input_path = os.path.join(job_dir, input_filename)
            with open(input_path, "wb") as buffer:
                shutil.copyfileobj(file.file, buffer)
            input_paths.append(input_path)
    except Exception as e:
        shutil.rmtree(job_dir, ignore_errors=True)
        raise HTTPException(status_code=500, detail=f"Failed to save upload: {e}")

    output_path = None
    
    try:
        # Pass list of paths if multiple, or single path if strictly expected?
        # Our converters were written for single path (except image_to_pdf which we updated).
        # We should unify to pass single path if length is 1, or update all converters?
        # Easier to pass single path if len==1.
        
        target_input = input_paths if len(input_paths) > 1 else input_paths[0]

        if conversion_type == "image_to_pdf":
            # Always pass list for image_to_pdf to be safe given our update? 
            # OR our update handles input_path: Union[str, List[str]].
            output_path = image_to_pdf.convert(target_input, job_dir)
        elif conversion_type == "pdf_to_image":
            output_path = pdf_to_image.convert(target_input, job_dir)
        elif conversion_type == "docx_to_pdf":
            output_path = docx_to_pdf.convert(target_input, job_dir)
        elif conversion_type == "pdf_to_docx":
            output_path = pdf_to_docx.convert(target_input, job_dir)
        elif conversion_type == "xlsx_to_csv":
            output_path = xlsx_to_csv.convert(target_input, job_dir)
        else:
            raise HTTPException(status_code=400, detail="Invalid conversion type")

        if not output_path or not os.path.exists(output_path):
             raise HTTPException(status_code=500, detail="Conversion failed to produce output")
        
        # We return the file directly to the Node API. 
        # Background task will clean up after the file is sent.
        # We need to cleanup the job_dir which contains the input and output.
        
        def cleanup_job():
            shutil.rmtree(job_dir, ignore_errors=True)
            logger.info(f"Cleaned up job dir: {job_dir}")

        filename = os.path.basename(output_path)
        return FileResponse(output_path, filename=filename, background=BackgroundTasks().add_task(cleanup_job))

    except HTTPException as he:
        shutil.rmtree(job_dir, ignore_errors=True)
        raise he
    except Exception as e:
        shutil.rmtree(job_dir, ignore_errors=True)
        logger.error(f"Conversion error: {e}")
        raise HTTPException(status_code=500, detail=str(e))
