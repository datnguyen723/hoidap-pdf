import React, { useState, useEffect, useCallback, useRef } from 'react';
import { UploadedFile, ChatMessage } from './types';
import { processPdf } from './services/pdfService';
import { generateAnswerFromDocuments } from './services/geminiService';
import { saveFile, getAllFiles, deleteFile } from './services/dbService';
import FileUpload from './components/FileUpload';
import FileList from './components/FileList';
import { SendIcon } from './components/icons/SendIcon';
import ChatHistory from './components/ChatHistory';
import Spinner from './components/Spinner';

// This is a global declaration for pdfjsLib from the CDN script
declare const pdfjsLib: any;

export default function App() {
  const [isInitializing, setIsInitializing] = useState<boolean>(true);
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
  const [query, setQuery] = useState<string>('');
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Configure the worker for pdf.js. This is essential for it to work.
    if (typeof pdfjsLib !== 'undefined') {
      pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.4.168/pdf.worker.min.mjs`;
    }

    // Load files from IndexedDB on initial app load
    async function loadFilesFromDB() {
      try {
        const files = await getAllFiles();
        setUploadedFiles(files);
      } catch (e) {
        console.error("Không thể tải tệp từ cơ sở dữ liệu:", e);
        setError("Không thể tải các tệp đã lưu trước đó.");
      } finally {
        setIsInitializing(false);
      }
    }

    loadFilesFromDB();
  }, []);

  useEffect(() => {
    // Auto-scroll to the bottom of the chat history when new messages are added
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [chatHistory, isLoading]);

  const handleFilesChange = async (files: FileList) => {
    setError(null);
    setIsLoading(true);
    const newUploadedFiles: UploadedFile[] = [];
    for (const file of Array.from(files)) {
      if (file.type !== 'application/pdf') {
        setError(`Tệp "${file.name}" không phải là PDF và đã bị bỏ qua.`);
        continue;
      }
      try {
        const { text, pages } = await processPdf(file);
        const uploadDate = new Date();
        const newFile: UploadedFile = {
          id: file.name + uploadDate.toISOString(),
          file,
          text,
          pages,
          uploadDate,
        };
        newUploadedFiles.push(newFile);
        await saveFile(newFile); // Save to IndexedDB
      } catch (e) {
        console.error('Error processing file:', e);
        setError(`Lỗi xử lý tệp "${file.name}". Tệp có thể bị hỏng hoặc được bảo vệ.`);
      }
    }
    setUploadedFiles(prevFiles => [...prevFiles, ...newUploadedFiles]);
    setIsLoading(false);
  };

  const handleRemoveFile = async (id: string) => {
    try {
      await deleteFile(id); // Remove from IndexedDB
      setUploadedFiles(prevFiles => prevFiles.filter(f => f.id !== id));
    } catch (e) {
        console.error("Không thể xóa tệp khỏi cơ sở dữ liệu:", e);
        setError("Không thể xóa tệp đã lưu.");
    }
  };

  const handleSubmitQuery = useCallback(async () => {
    if (!query.trim() || uploadedFiles.length === 0) {
      setError('Vui lòng tải lên ít nhất một tệp PDF và nhập câu hỏi.');
      return;
    }

    setError(null);
    
    const newUserMessage: ChatMessage = { type: 'user', content: query };
    setChatHistory(prev => [...prev, newUserMessage]);
    setQuery(''); // Clear input after sending
    setIsLoading(true);

    try {
      // Sort files by upload date, newest first, to prioritize new information.
      const sortedFiles = [...uploadedFiles].sort((a, b) => b.uploadDate.getTime() - a.uploadDate.getTime());
      
      const generatedResult = await generateAnswerFromDocuments(query, sortedFiles, chatHistory);
      
      const newBotMessage: ChatMessage = {
        type: 'bot',
        content: generatedResult.answer,
        result: generatedResult,
      };
      setChatHistory(prev => [...prev, newBotMessage]);

    } catch (e: any) {
      console.error('Error generating answer:', e);
      setError(e.message || 'Đã xảy ra lỗi không xác định khi giao tiếp với AI.');
       const errorBotMessage: ChatMessage = {
        type: 'bot',
        content: `Xin lỗi, đã xảy ra lỗi: ${e.message || 'Lỗi không xác định'}.`,
        result: {
          answer: `Xin lỗi, đã xảy ra lỗi: ${e.message || 'Lỗi không xác định'}.`,
          sources: [],
          sourceFile: null,
          sourcePageNumber: null,
          uploadDate: null,
        },
        isError: true,
      };
      setChatHistory(prev => [...prev, errorBotMessage]);
    } finally {
      setIsLoading(false);
    }
  }, [query, uploadedFiles, chatHistory]);
  
  if (isInitializing) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-900 text-gray-100">
        <div className="text-center">
            <Spinner />
            <p className="mt-4 text-lg text-gray-400">Đang tải dữ liệu...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 text-gray-100 flex flex-col md:flex-row font-sans">
      {/* Sidebar */}
      <aside className="w-full md:w-80 lg:w-96 bg-gray-900/80 backdrop-blur-sm border-r border-gray-700/50 p-4 flex flex-col space-y-4 md:h-screen md:sticky md:top-0">
        <header>
          <h1 className="text-2xl font-bold text-teal-400">Hỏi Đáp PDF Thông Minh</h1>
          <p className="text-sm text-gray-400 mt-1">Tải lên tệp PDF, đặt câu hỏi và nhận câu trả lời từ tài liệu của bạn.</p>
        </header>
        <FileUpload onFilesChange={handleFilesChange} isLoading={isLoading} />
        <div className="flex-grow overflow-y-auto">
          <FileList files={uploadedFiles} onRemoveFile={handleRemoveFile} />
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col p-0 md:p-0 h-screen">
        <div ref={chatContainerRef} className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4">
            <ChatHistory history={chatHistory} hasFiles={uploadedFiles.length > 0} isLoading={isLoading}/>
            {error && (
              <div className="flex items-center justify-center">
                <div className="bg-red-900/50 border border-red-700 text-red-300 px-4 py-3 rounded-md max-w-md text-center">
                  <strong className="font-bold">Đã xảy ra lỗi:</strong>
                  <span className="block sm:inline ml-2">{error}</span>
                </div>
              </div>
            )}
        </div>
        
        {/* Chat Input */}
        <div className="p-4 bg-gray-900/80 backdrop-blur-sm border-t border-gray-700/50">
           <div className="w-full max-w-4xl mx-auto">
            <div className="flex items-center bg-gray-800 rounded-full shadow-lg p-2">
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter' && !isLoading) handleSubmitQuery(); }}
                placeholder={uploadedFiles.length > 0 ? "Đặt câu hỏi về tài liệu của bạn..." : "Vui lòng tải lên tệp PDF để bắt đầu"}
                className="w-full bg-transparent text-gray-200 placeholder-gray-500 focus:outline-none px-4"
                disabled={isLoading || uploadedFiles.length === 0}
              />
              <button
                onClick={handleSubmitQuery}
                disabled={isLoading || !query.trim() || uploadedFiles.length === 0}
                className="bg-teal-500 text-white rounded-full p-3 hover:bg-teal-600 disabled:bg-gray-600 disabled:cursor-not-allowed transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-teal-400"
                aria-label="Gửi tin nhắn"
              >
                <SendIcon />
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}