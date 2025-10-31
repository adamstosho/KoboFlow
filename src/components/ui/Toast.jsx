import React, { useEffect, useState } from 'react';
import { cn } from '../../lib/utils';
import { CheckCircle, XCircle, AlertCircle, Info, X, Copy, ExternalLink } from 'lucide-react';

const Toast = ({ 
  id,
  type = 'info',
  title,
  message,
  duration = 5000,
  onClose,
  showCloseButton = true,
  showCopyButton = false,
  showExplorerButton = false,
  txHash,
  className,
  ...props 
}) => {
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    if (duration > 0) {
      const timer = setTimeout(() => {
        handleClose();
      }, duration);

      return () => clearTimeout(timer);
    }
  }, [duration]);

  const handleClose = () => {
    setIsVisible(false);
    setTimeout(() => {
      onClose?.(id);
    }, 160); // Match animation duration
  };

  const handleCopy = () => {
    if (txHash) {
      navigator.clipboard.writeText(txHash);
    }
  };

  const getIcon = () => {
    switch (type) {
      case 'success':
        return <CheckCircle className="w-5 h-5 text-success-500" />;
      case 'error':
        return <XCircle className="w-5 h-5 text-danger-500" />;
      case 'warning':
        return <AlertCircle className="w-5 h-5 text-yellow-500" />;
      default:
        return <Info className="w-5 h-5 text-primary-500" />;
    }
  };

  const getExplorerUrl = () => {
    if (!txHash) return null;
    // Celo Sepolia explorer
    return `https://sepolia.celoscan.io/tx/${txHash}`;
  };

  if (!isVisible) return null;

  return (
    <div
      className={cn(
        'toast animate-slide-up',
        className
      )}
      {...props}
    >
      <div className="flex items-start">
        <div className="flex-shrink-0">
          {getIcon()}
        </div>
        <div className="ml-3 w-0 flex-1">
          {title && (
            <p className="text-sm font-medium text-text-100">
              {title}
            </p>
          )}
          <p className="text-sm text-text-80">
            {message}
          </p>
          {txHash && (
            <div className="mt-2 flex items-center space-x-2">
              <span className="text-xs text-text-60 font-mono">
                {txHash.slice(0, 8)}...{txHash.slice(-8)}
              </span>
              {showCopyButton && (
                <button
                  onClick={handleCopy}
                  className="p-1 rounded hover:bg-surface-600 transition-colors duration-160"
                  title="Copy transaction hash"
                >
                  <Copy className="w-3 h-3 text-text-60" />
                </button>
              )}
              {showExplorerButton && getExplorerUrl() && (
                <a
                  href={getExplorerUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-1 rounded hover:bg-surface-600 transition-colors duration-160"
                  title="View on explorer"
                >
                  <ExternalLink className="w-3 h-3 text-text-60" />
                </a>
              )}
            </div>
          )}
        </div>
        {showCloseButton && (
          <div className="ml-4 flex-shrink-0 flex">
            <button
              onClick={handleClose}
              className="p-1 rounded hover:bg-surface-600 transition-colors duration-160"
            >
              <X className="w-4 h-4 text-text-60" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

const ToastContainer = ({ toasts, onRemove }) => {
  return (
    <div className="fixed bottom-4 right-4 z-50 space-y-2">
      {toasts.map((toast) => (
        <Toast
          key={toast.id}
          {...toast}
          onClose={onRemove}
        />
      ))}
    </div>
  );
};

export { Toast, ToastContainer };

