import React from 'react';

interface UserMessageProps {
  content: string;
}

const UserMessage: React.FC<UserMessageProps> = ({ content }) => {
  return (
    <div className="flex justify-end mb-4 animate-fade-in-right">
      <div className="bg-teal-600/80 p-3 rounded-lg max-w-lg">
        <p className="text-white">{content}</p>
      </div>
    </div>
  );
};

export default UserMessage;