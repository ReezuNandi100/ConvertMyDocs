from docx import Document

def create_docx():
    doc = Document()
    doc.add_heading('Test Document', 0)
    doc.add_paragraph('This is a test document for conversion.')
    doc.save('test_files/test.docx')
    print("Created test_files/test.docx")

if __name__ == "__main__":
    create_docx()
