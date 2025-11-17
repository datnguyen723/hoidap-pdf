import React from 'react';
import { ChatMessage } from '../types';
import UserMessage from './UserMessage';
import BotMessage from './BotMessage';
import Spinner from './Spinner';

interface ChatHistoryProps {
  history: ChatMessage[];
  isLoading: boolean;
  hasFiles: boolean;
}

const ChatHistory: React.FC<ChatHistoryProps> = ({ history, isLoading, hasFiles }) => {
  if (history.length === 0 && !isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center text-gray-500">
          <h2 className="text-2xl font-semibold">Chào mừng!</h2>
          <p className="mt-2 max-w-md">
            {hasFiles
              ? 'Tài liệu của bạn đã sẵn sàng. Hãy đặt câu hỏi ở bên dưới để bắt đầu.'
              : 'Vui lòng tải lên một hoặc nhiều tài liệu PDF ở bảng bên trái để bắt đầu phiên hỏi đáp của bạn.'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto w-full">
      {history.map((msg, index) => (
        msg.type === 'user'
          ? <UserMessage key={index} content={msg.content} />
          : <BotMessage key={index} message={msg} />
      ))}
      {isLoading && (
        <div className="flex items-start space-x-3 mt-4">
            <div className="flex-shrink-0 h-8 w-8 rounded-full bg-teal-500/20 flex items-center justify-center">
                 <div className="h-5 w-5 text-teal-400 font-bold">AI</div>
            </div>
          <div className="bg-gray-800 p-3 rounded-lg flex items-center space-x-2">
            <Spinner />
            <span className="text-gray-400 animate-pulse">Đang xử lý...</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default ChatHistory;