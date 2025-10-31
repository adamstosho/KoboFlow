import React, { useState, useEffect } from 'react';
import { cn } from '../../lib/utils';
import { Play, Pause, Square } from 'lucide-react';

const LiveSessionCounter = ({ 
  isActive = false,
  onStart,
  onPause,
  onStop,
  ratePerSecond = 0.032,
  className,
  ...props 
}) => {
  const [elapsedTime, setElapsedTime] = useState(0);
  const [totalSpent, setTotalSpent] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    let interval;
    
    if (isActive && !isPaused) {
      interval = setInterval(() => {
        setElapsedTime(prev => prev + 1);
        setTotalSpent(prev => prev + ratePerSecond);
      }, 1000);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isActive, isPaused, ratePerSecond]);

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const formatAmount = (amount) => {
    return `¢${amount.toFixed(3)}`;
  };

  const handleStart = () => {
    setIsPaused(false);
    onStart?.();
  };

  const handlePause = () => {
    setIsPaused(true);
    onPause?.();
  };

  const handleStop = () => {
    setIsPaused(false);
    setElapsedTime(0);
    setTotalSpent(0);
    onStop?.();
  };

  return (
    <div className={cn('card p-6 text-center', className)} {...props}>
      {/* Timer Display */}
      <div className="mb-6">
        <div className="live-session-counter mb-2">
          {formatTime(elapsedTime)}
        </div>
        <div className="text-sm text-text-80">
          Session Time
        </div>
      </div>

      {/* Amount Display */}
      <div className="mb-6">
        <div className="text-2xl font-bold text-primary-500 mb-1">
          {formatAmount(totalSpent)}
        </div>
        <div className="text-sm text-text-80">
          Total Spent
        </div>
        <div className="text-xs text-text-60 mt-1">
          {formatAmount(ratePerSecond)} / sec
        </div>
      </div>

      {/* Control Buttons */}
      <div className="flex justify-center space-x-3">
        {!isActive ? (
          <button
            onClick={handleStart}
            className="button-primary px-6 py-3 flex items-center space-x-2"
          >
            <Play className="w-4 h-4" />
            <span>Start</span>
          </button>
        ) : (
          <>
            <button
              onClick={isPaused ? handleStart : handlePause}
              className="button-secondary px-4 py-2 flex items-center space-x-2"
            >
              {isPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
              <span>{isPaused ? 'Resume' : 'Pause'}</span>
            </button>
            <button
              onClick={handleStop}
              className="button-danger px-4 py-2 flex items-center space-x-2"
            >
              <Square className="w-4 h-4" />
              <span>Stop</span>
            </button>
          </>
        )}
      </div>

      {/* Live Indicator */}
      {isActive && !isPaused && (
        <div className="mt-4 flex items-center justify-center space-x-2">
          <div className="w-2 h-2 bg-success-500 rounded-full animate-pulse" />
          <span className="text-xs text-success-500 font-medium">
            Live Session Active
          </span>
        </div>
      )}

      {/* Paused Indicator */}
      {isPaused && (
        <div className="mt-4 flex items-center justify-center space-x-2">
          <div className="w-2 h-2 bg-yellow-500 rounded-full" />
          <span className="text-xs text-yellow-500 font-medium">
            Session Paused
          </span>
        </div>
      )}
    </div>
  );
};

export { LiveSessionCounter };

