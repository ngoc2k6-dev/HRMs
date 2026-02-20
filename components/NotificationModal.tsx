import React from 'react';

interface NotificationModalProps {
  message: string;
  onClose: () => void;
}

const NotificationModal: React.FC<NotificationModalProps> = ({ message, onClose }) => {
  return (
    <div className="modal-backdrop">
      <div className="modal-content confirmation-modal max-w-sm text-center">
        <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-green-100 mb-4">
          <svg className="h-6 w-6 text-green-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h3 className="text-lg font-medium text-gray-900">Thành công!</h3>
        <p className="text-sm text-gray-500 mt-2">{message}</p>
        <div className="modal-actions mt-6 justify-center">
          <button onClick={onClose} className="btn btn-primary">Đóng</button>
        </div>
      </div>
    </div>
  );
};

export default NotificationModal;
