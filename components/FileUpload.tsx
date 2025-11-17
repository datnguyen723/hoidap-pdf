
import React from 'react';
import { PaperClipIcon } from './icons/PaperClipIcon';

interface FileUploadProps {
  onFilesChange: (files: FileList) => void;
  isLoading: boolean;
}

const FileUpload: React.FC<FileUploadProps> = ({ onFilesChange, isLoading }) => {
  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files) {
      onFilesChange(event.target.files);
      // Reset the input value to allow uploading the same file again
      event.target.value = '';
    }
  };

  return (
    <div className="border-2 border-dashed border-gray-600 rounded-lg p-6 text-center bg-gray-800/50 hover:border-teal-400 hover:bg-gray-800 transition-colors duration-300">
      <label htmlFor="file-upload" className="cursor-pointer">
        <div className="flex flex-col items-center">
          <PaperClipIcon />
          <p className="mt-2 text-sm text-gray-400">
            <span className="font-semibold text-teal-400">Nhấn để tải lên</span> hoặc kéo và thả
          </p>
          <p className="text-xs text-gray-500">Chỉ chấp nhận tệp PDF</p>
        </div>
        <input
          id="file-upload"
          name="file-upload"
          type="file"
          className="sr-only"
          accept=".pdf"
          multiple
          onChange={handleFileSelect}
          disabled={isLoading}
        />
      </label>
    </div>
  );
};

export default FileUpload;