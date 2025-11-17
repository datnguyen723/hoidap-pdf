import React from 'react';
import { UploadedFile } from '../types';
import { TrashIcon } from './icons/TrashIcon';

interface FileListProps {
  files: UploadedFile[];
  onRemoveFile: (id: string) => void;
}

const FileList: React.FC<FileListProps> = ({ files, onRemoveFile }) => {
  if (files.length === 0) {
    return (
      <div className="text-center text-gray-500 mt-4 text-sm">
        Chưa có tệp nào được tải lên.
      </div>
    );
  }

  return (
    <div className="mt-4 space-y-2">
      <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider flex justify-between items-center">
        <span>Tài liệu đã tải lên</span>
        <span className="font-medium bg-gray-700 text-gray-300 text-xs px-2 py-0.5 rounded-full">
          {files.length}
        </span>
      </h2>
      <ul className="space-y-2">
        {files.map((uploadedFile) => (
          <li key={uploadedFile.id} className="flex items-center justify-between bg-gray-800 p-2 rounded-md animate-fade-in">
            <div className="flex flex-col overflow-hidden">
              <span className="text-sm font-medium text-gray-200 truncate" title={uploadedFile.file.name}>{uploadedFile.file.name}</span>
               <span className="text-xs text-gray-500">{uploadedFile.uploadDate.toLocaleTimeString('vi-VN')}</span>
            </div>
            <button
              onClick={() => onRemoveFile(uploadedFile.id)}
              className="text-gray-500 hover:text-red-500 p-1 rounded-full transition-colors duration-200"
              aria-label={`Xóa ${uploadedFile.file.name}`}
            >
              <TrashIcon />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default FileList;