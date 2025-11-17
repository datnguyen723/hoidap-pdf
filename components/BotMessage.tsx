import React from 'react';
import { BotMessage as BotMessageType } from '../types';

interface BotMessageProps {
  message: BotMessageType;
}

const BotMessage: React.FC<BotMessageProps> = ({ message }) => {
  const { content, result, isError } = message;

  return (
    <div className="flex justify-start mb-4 animate-fade-in-left">
      <div className="flex items-start space-x-3">
        <div className="flex-shrink-0 h-8 w-8 rounded-full bg-gray-700 flex items-center justify-center">
          <div className="h-5 w-5 text-teal-400 font-bold text-sm">AI</div>
        </div>
        <div className={`p-3 rounded-lg max-w-lg ${isError ? 'bg-red-900/50' : 'bg-gray-800'}`}>
          <div className="prose prose-invert prose-sm max-w-none prose-p:text-gray-300 prose-strong:text-gray-100">
             <p className="whitespace-pre-wrap">{content}</p>
          </div>
          
          {!isError && result.sourceFile && (
            <div className="mt-4 border-t border-gray-700 pt-3">
              <h3 className="text-xs font-semibold text-gray-400 mb-2 uppercase tracking-wider">Nguồn chính</h3>
              <div className="bg-gray-900/50 p-2 rounded-md text-xs">
                <p className="font-medium text-gray-200 truncate" title={result.sourceFile}>{result.sourceFile}</p>
                <div className="flex items-center text-gray-500 mt-1">
                  {result.sourcePageNumber && (
                    <span className="mr-3">Trang: {result.sourcePageNumber}</span>
                  )}
                  {result.uploadDate && (
                    <span>Cập nhật: {new Date(result.uploadDate).toLocaleString('vi-VN')}</span>
                  )}
                </div>
              </div>
            </div>
          )}

          {!isError && result.sources && result.sources.length > 0 && (
             <div className="mt-3">
              <h3 className="text-xs font-semibold text-gray-400 mb-2 uppercase tracking-wider">Tất cả tài liệu tham khảo</h3>
              <div className="flex flex-wrap gap-1.5">
                {result.sources.map((source, index) => (
                  <span key={index} className="bg-gray-700 text-gray-300 text-xs font-medium px-2 py-0.5 rounded-full">
                    {source}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default BotMessage;