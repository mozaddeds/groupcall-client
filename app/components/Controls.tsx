import React from 'react';
import { Button } from './ui/Button';

interface ControlsProps {
  onProduce: () => void;
  onConsume: () => void;
  isProducing: boolean;
  isConsuming: boolean;
  className?: string;
}

export const Controls: React.FC<ControlsProps> = ({
  onProduce,
  onConsume,
  isProducing,
  isConsuming,
  className = '',
}) => {
  return (
    <div className={`flex gap-4 ${className}`}>
      <Button
        onClick={onProduce}
        disabled={isProducing}
        variant={isProducing ? 'secondary' : 'primary'}
      >
        {isProducing ? 'Producing...' : 'Start Producing'}
      </Button>
      
      <Button
        onClick={onConsume}
        disabled={isConsuming}
        variant={isConsuming ? 'secondary' : 'primary'}
      >
        {isConsuming ? 'Consuming...' : 'Start Consuming'}
      </Button>
    </div>
  );
};