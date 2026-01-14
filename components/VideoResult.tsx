
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import React, {useState, useRef} from 'react';
import {AspectRatio} from '../types';
import {ArrowPathIcon, DownloadIcon, SparklesIcon, FileImageIcon, PlusIcon, XMarkIcon} from './icons';
// @ts-ignore
import gifshot from 'gifshot';

interface VideoResultProps {
  videoUrl: string;
  onRetry: () => void;
  onNewVideo: () => void;
  onExtend: () => void;
  canExtend: boolean;
  aspectRatio: AspectRatio;
}

const VideoResult: React.FC<VideoResultProps> = ({
  videoUrl,
  onRetry,
  onNewVideo,
  onExtend,
  canExtend,
  aspectRatio,
}) => {
  const isPortrait = aspectRatio === AspectRatio.PORTRAIT;
  const [isConvertingGif, setIsConvertingGif] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  const handleDownloadGif = (frames: number) => {
    if (!videoUrl) return;
    setIsConvertingGif(true);
    gifshot.createGIF({
      video: [videoUrl],
      numFrames: frames,
      interval: 0.1,
      gifWidth: isPortrait ? 360 : 640,
      gifHeight: isPortrait ? 640 : 360,
      sampleInterval: 10,
    }, (obj: any) => {
      if (!obj.error) {
        const link = document.createElement('a');
        link.href = obj.image;
        link.download = `veo-pro-scene-${frames/10}s.gif`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      } else {
        alert('GIF conversion failed.');
      }
      setIsConvertingGif(false);
    });
  };

  return (
    <div className="w-full relative flex flex-col items-center gap-6 p-6 md:p-10 bg-gray-900/40 rounded-3xl border border-gray-800 shadow-2xl overflow-visible backdrop-blur-md">
      <button
        onClick={onNewVideo}
        className="absolute top-4 right-4 p-2 bg-gray-800 hover:bg-gray-700 text-gray-400 rounded-full transition-all border border-gray-700"
        title="Reset Stage"
      >
        <XMarkIcon className="w-4 h-4" />
      </button>

      <div className="text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-500/10 border border-emerald-500/30 rounded-full mb-2">
          <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"></div>
          <span className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest">Master Shot Ready</span>
        </div>
        <h2 className="text-xl font-bold text-gray-100">Cinematic Delivery</h2>
      </div>

      <div 
        className={`w-full relative group ${
          isPortrait ? 'max-w-xs aspect-[9/16]' : 'max-w-3xl aspect-video'
        } rounded-2xl overflow-hidden bg-black shadow-2xl border border-gray-800 transition-all duration-700 hover:border-emerald-500/20`}
      >
        <video
          ref={videoRef}
          src={videoUrl}
          controls
          autoPlay
          loop
          className="w-full h-full object-contain"
        />
      </div>

      <div className="flex flex-wrap justify-center gap-3">
        <button
          onClick={onRetry}
          className="flex items-center gap-2 px-5 py-2.5 bg-gray-800 hover:bg-gray-700 text-gray-300 font-bold text-xs uppercase tracking-widest rounded-xl transition-all border border-gray-700">
          <ArrowPathIcon className="w-4 h-4" />
          Retake
        </button>
        
        <a
          href={videoUrl}
          download="veo-pro-scene.mp4"
          className="flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs uppercase tracking-widest rounded-xl transition-all shadow-lg shadow-emerald-900/20">
          <DownloadIcon className="w-4 h-4" />
          Export MP4
        </a>

        <div className="relative group">
          <button
            disabled={isConvertingGif}
            className="flex items-center gap-2 px-5 py-2.5 bg-gray-800 hover:bg-emerald-600/20 text-gray-300 hover:text-emerald-400 font-bold text-xs uppercase tracking-widest rounded-xl transition-all border border-gray-700 disabled:opacity-50"
          >
            {isConvertingGif ? (
              <div className="w-4 h-4 border-2 border-emerald-500/30 border-t-emerald-500 rounded-full animate-spin"></div>
            ) : (
              <FileImageIcon className="w-4 h-4" />
            )}
            {isConvertingGif ? 'Processing...' : 'Export GIF'}
          </button>
          
          {!isConvertingGif && (
            <div className="absolute bottom-full left-0 mb-3 w-48 bg-gray-900 border border-gray-800 rounded-2xl shadow-2xl opacity-0 translate-y-2 pointer-events-none group-hover:opacity-100 group-hover:translate-y-0 group-hover:pointer-events-auto transition-all duration-300 z-50">
              <div className="p-3 text-[9px] text-gray-500 uppercase tracking-widest border-b border-gray-800 font-bold">Select Length</div>
              {[
                { s: 2, label: 'Fast Preview', speed: '4x' },
                { s: 4, label: 'Balanced', speed: '2x' },
                { s: 8, label: 'Full Clip', speed: '1x' }
              ].map(opt => (
                <button 
                  key={opt.s}
                  onClick={() => handleDownloadGif(opt.s * 10)} 
                  className="w-full text-left px-4 py-3 text-xs hover:bg-emerald-600/10 transition-colors flex justify-between items-center group/item text-gray-400 hover:text-white"
                >
                  <span className="font-medium">{opt.s}s {opt.label}</span>
                  <span className="text-[9px] text-gray-600 group-hover/item:text-emerald-500">{opt.speed}</span>
                </button>
              ))}
              <div className="h-4 absolute top-full left-0 w-full"></div>
            </div>
          )}
        </div>

        {canExtend && (
          <button
            onClick={onExtend}
            className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs uppercase tracking-widest rounded-xl transition-all shadow-lg shadow-indigo-900/20"
            title="Extend this video by 7 seconds">
            <SparklesIcon className="w-4 h-4" />
            Add Extension
          </button>
        )}
      </div>
    </div>
  );
};

export default VideoResult;
