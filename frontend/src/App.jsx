import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import axios from 'axios';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { motion, AnimatePresence, Reorder } from 'framer-motion';

// Icons
const UploadIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-12 h-12 text-primary-500 mb-4">
    <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5m-13.5-9L12 3m0 0 4.5 4.5M12 3v13.5" />
  </svg>
);

const FileIcon = ({ type }) => {
  return (
    <div className="w-10 h-10 rounded-lg bg-gray-100 flex items-center justify-center text-gray-500 font-bold text-xs uppercase">
      {type || 'FILE'}
    </div>
  )
}

function App() {
  const [files, setFiles] = useState([]);
  const [conversionType, setConversionType] = useState('image_to_pdf');
  const [status, setStatus] = useState('idle');
  const [downloadUrl, setDownloadUrl] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  const onDrop = useCallback(acceptedFiles => {
    if (acceptedFiles?.length > 0) {
      if (conversionType === 'image_to_pdf') {
        setFiles(prev => [...prev, ...acceptedFiles]);
      } else {
        setFiles([acceptedFiles[0]]);
      }
      setStatus('idle');
      setDownloadUrl(null);
      setErrorMsg('');
    }
  }, [conversionType]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    multiple: conversionType === 'image_to_pdf',
    maxSize: 100 * 1024 * 1024
  });

  const handleConvert = async () => {
    if (files.length === 0) return;

    setStatus('converting');
    setErrorMsg('');

    const formData = new FormData();
    files.forEach(file => {
      formData.append('files', file);
    });
    formData.append('conversionType', conversionType);

    try {
      const response = await axios.post('http://localhost:3000/api/convert', formData, {
        responseType: 'blob',
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      setDownloadUrl(url);
      setStatus('done');
    } catch (error) {
      console.error("Conversion failed", error);
      setStatus('error');
      setErrorMsg('Conversion failed. Please try again.');
    }
  };

  const removeFile = (index) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
    setStatus('idle');
    setDownloadUrl(null);
  };

  const getConversionLabel = (value) => {
    const options = {
      'image_to_pdf': 'Image to PDF',
      'pdf_to_image': 'PDF to Image',
      'docx_to_pdf': 'DOCX to PDF',
      'pdf_to_docx': 'PDF to DOCX',
      'xlsx_to_csv': 'XLSX to CSV'
    };
    return options[value];
  }

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">

      {/* Header */}
      <header className="bg-white border-b border-gray-100 sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center text-white font-bold text-lg">C</div>
            <h1 className="text-xl font-bold tracking-tight">ConvertMyDocs</h1>
          </div>
          <span className="text-xs px-2 py-1 bg-primary-50 text-primary-600 rounded-md font-medium">V1.0</span>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-6 py-12">

        <div className="text-center mb-12">
          <h2 className="text-4xl font-extrabold tracking-tight text-gray-900 sm:text-5xl mb-4">
            Fast, Secure <span className="text-primary-600">Document Conversion</span>
          </h2>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Privacy-first. No logins. No watermarks.
          </p>
        </div>

        {/* Main Card */}
        <div className="bg-white rounded-3xl shadow-xl shadow-gray-200/50 overflow-hidden border border-gray-100">

          {/* Conversion Selector */}
          <div className="p-1 bg-gray-50/50 border-b border-gray-100 flex flex-wrap gap-1 justify-center">
            {['image_to_pdf', 'pdf_to_image', 'docx_to_pdf', 'pdf_to_docx', 'xlsx_to_csv'].map((type) => (
              <button
                key={type}
                onClick={() => { setConversionType(type); setFiles([]); setStatus('idle'); setDownloadUrl(null); }}
                className={clsx(
                  "px-4 py-2 rounded-full text-sm font-medium transition-all duration-200",
                  conversionType === type
                    ? "bg-white text-primary-600 shadow-sm ring-1 ring-gray-200"
                    : "text-gray-500 hover:text-gray-900 hover:bg-white/50"
                )}
              >
                {getConversionLabel(type)}
              </button>
            ))}
          </div>

          <div className="p-8 sm:p-12">

            {/* Dropzone */}
            {files.length === 0 || (conversionType === 'image_to_pdf' && status === 'idle') ? (
              <div
                {...getRootProps()}
                className={clsx(
                  "border-2 border-dashed rounded-2xl p-10 flex flex-col items-center justify-center text-center cursor-pointer transition-colors duration-200",
                  files.length > 0 ? "mb-8 border-gray-200 min-h-[150px]" : "min-h-[300px]",
                  isDragActive ? "border-primary-500 bg-primary-50" : "border-gray-200 hover:border-primary-300 hover:bg-gray-50"
                )}
              >
                <input {...getInputProps()} />
                <UploadIcon />
                <p className="text-lg font-medium text-gray-900 mb-1">
                  {files.length > 0 ? "Add more files..." : "Drag & drop your file(s) here"}
                </p>
                <p className="text-sm text-gray-500">or click to browse</p>
              </div>
            ) : null}

            {files.length > 0 && (
              <div className="space-y-4 mb-8">
                <p className="text-sm font-medium text-gray-500 uppercase tracking-wider">
                  {conversionType === 'image_to_pdf' ? 'Images to Merge (Drag to Reorder)' : 'File to Convert'}
                </p>

                {conversionType === 'image_to_pdf' ? (
                  <Reorder.Group axis="y" values={files} onReorder={setFiles} className="space-y-2">
                    {files.map((file) => (
                      <Reorder.Item key={file.path || file.name} value={file}>
                        <div className="w-full bg-gray-50 rounded-xl p-4 flex items-center justify-between border border-gray-100 cursor-grab active:cursor-grabbing hover:shadow-md transition-shadow">
                          <div className="flex items-center gap-4">
                            <div className="text-gray-400">☰</div>
                            <FileIcon type="IMG" />
                            <div className="text-left">
                              <p className="font-medium text-gray-900 truncate max-w-[200px]">{file.name}</p>
                              <p className="text-xs text-gray-500">{(file.size / 1024).toFixed(1)} KB</p>
                            </div>
                          </div>
                          <button onClick={() => removeFile(files.indexOf(file))} className="text-gray-400 hover:text-red-500 p-2">✕</button>
                        </div>
                      </Reorder.Item>
                    ))}
                  </Reorder.Group>
                ) : (
                  <div className="w-full bg-gray-50 rounded-xl p-4 flex items-center justify-between border border-gray-100">
                    <div className="flex items-center gap-4">
                      <FileIcon type={files[0].name.split('.').pop()} />
                      <div className="text-left">
                        <p className="font-medium text-gray-900 truncate max-w-[200px]">{files[0].name}</p>
                        <p className="text-xs text-gray-500">{(files[0].size / 1024 / 1024).toFixed(2)} MB</p>
                      </div>
                    </div>
                    <button onClick={() => setFiles([])} className="text-gray-400 hover:text-red-500 p-2">✕</button>
                  </div>
                )}
              </div>
            )}

            <div className="flex justify-center">
              {status === 'idle' && files.length > 0 && (
                <button
                  onClick={handleConvert}
                  className="w-full sm:w-auto px-8 py-4 bg-primary-600 hover:bg-primary-700 text-white font-bold rounded-xl text-lg shadow-lg shadow-primary-500/30 transition-all hover:scale-[1.02] active:scale-[0.98]"
                >
                  Convert {files.length} File{files.length > 1 ? 's' : ''} to {getConversionLabel(conversionType).split(' to ')[1]}
                </button>
              )}

              {status === 'converting' && (
                <div className="flex flex-col items-center">
                  <div className="w-12 h-12 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin mb-4"></div>
                  <p className="text-gray-600 font-medium animate-pulse">Converting your file...</p>
                </div>
              )}

              {status === 'done' && downloadUrl && (
                <div className="bg-green-50 border border-green-100 rounded-2xl p-8 text-center w-full">
                  <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-4 text-2xl">✓</div>
                  <h3 className="text-xl font-bold text-gray-900 mb-2">Conversion Complete!</h3>
                  <p className="text-gray-600 mb-6">Your file is ready to download.</p>
                  <a
                    href={downloadUrl}
                    download={`converted.${getConversionLabel(conversionType).split(' to ')[1].toLowerCase() === 'image' ? 'zip' : getConversionLabel(conversionType).split(' to ')[1].toLowerCase()}`}
                    className="inline-flex items-center justify-center px-8 py-3 bg-green-600 hover:bg-green-700 text-white font-bold rounded-xl shadow-lg shadow-green-500/30 transition-all hover:scale-[1.02] active:scale-[0.98]"
                  >
                    Download File
                  </a>
                  <button
                    onClick={() => { setFiles([]); setStatus('idle'); setDownloadUrl(null); }}
                    className="block mx-auto mt-6 text-sm text-gray-500 hover:text-gray-900"
                  >
                    Convert another file
                  </button>
                </div>
              )}

              {status === 'error' && (
                <div className="bg-red-50 border border-red-100 rounded-2xl p-6 text-center w-full">
                  <p className="text-red-600">{errorMsg}</p>
                  <button onClick={() => setStatus('idle')} className="mt-4 text-sm text-gray-600 underline">Try again</button>
                </div>
              )}
            </div>

          </div>
        </div>
      </main>
    </div>
  );
}

export default App;
