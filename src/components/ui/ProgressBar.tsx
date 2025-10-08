import React from 'react';

interface ProgressBarProps {
  progress: number; // 0-100
  children?: React.ReactNode; // Optional children to be displayed inside the progress bar
}

const ProgressBar: React.FC<ProgressBarProps> = ({ progress, children }) => {
  // Clamp progress between 0 and 100
  const pct = Math.max(0, Math.min(100, progress));

  return (
    <div className="relative w-40 h-12 select-none">
      {/* Background */}
      <div
        className="absolute top-0 left-0 w-full h-full bg-gradient-to-r from-blue-800 to-blue-950 shadow-[5px_5px_18px_0px_rgba(7,7,7,0.25)] overflow-hidden  transform -skew-x-12"
      >
      </div>
      {/* Progress (foreground) */}
      <div
        className="absolute top-0 right-0 h-full overflow-hidden transform -skew-x-12"
        style={{ width: `${pct}%` }}
      >
        <div
          className="h-full bg-gradient-to-r from-sky-500 to-violet-400 shadow-[5px_5px_18px_0px_rgba(7,7,7,0.40)] w-[220px] outline-1 outline-indigo-900"
        ></div>
      </div>
      {/* Border */}
      <div className="absolute top-0 left-0 w-full h-full pointer-events-none border-4 border-indigo-900 transform -skew-x-12 shadow-[5px_5px_18px_0px_rgba(7,7,7,0.40)]" />
      
      {/* children */}
      <div className="absolute inset-0 flex items-center justify-center text-white z-10 text-xl font-normal font-timonela-normal leading-loose" style={{ WebkitTextStroke: `2px #243877`}}>
          {children}
      </div>
    </div>
  );
};

export default ProgressBar;
