
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import React from 'react';
import { Scene } from '../types';
import { FilmIcon, XMarkIcon, ChevronDownIcon } from './icons';

interface StoryboardProps {
  scenes: Scene[];
  activeId: string;
  onSelect: (id: string) => void;
  onRemove: (id: string) => void;
  onRename: (id: string, name: string) => void;
}

const Storyboard: React.FC<StoryboardProps> = ({ scenes, activeId, onSelect, onRemove, onRename }) => {
  return (
    <div className="w-72 border-r border-gray-800 bg-[#030712] flex flex-col overflow-hidden">
      <div className="p-4 border-b border-gray-800 flex items-center justify-between">
        <h2 className="text-xs font-bold text-gray-500 uppercase tracking-widest">Storyboard</h2>
        <span className="text-[10px] bg-gray-800 px-2 py-0.5 rounded-full text-gray-400">{scenes.length} Scenes</span>
      </div>
      
      <div className="flex-grow overflow-y-auto p-3 flex flex-col gap-2">
        {scenes.map((scene, index) => {
          const isActive = scene.id === activeId;
          return (
            <div
              key={scene.id}
              onClick={() => onSelect(scene.id)}
              className={`group relative flex flex-col p-3 rounded-xl border transition-all cursor-pointer ${
                isActive 
                  ? 'bg-emerald-600/10 border-emerald-500/50 shadow-lg shadow-emerald-900/10' 
                  : 'bg-gray-900/50 border-gray-800 hover:border-gray-700 hover:bg-gray-800/50'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className={`text-[10px] font-bold ${isActive ? 'text-emerald-400' : 'text-gray-500'}`}>
                  0{index + 1}
                </span>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onRemove(scene.id);
                  }}
                  className="opacity-0 group-hover:opacity-100 p-1 hover:bg-red-500/20 rounded text-red-400 transition-all"
                >
                  <XMarkIcon className="w-3 h-3" />
                </button>
              </div>

              <div className="flex items-center gap-3">
                <div className={`w-12 h-8 rounded bg-gray-950 border border-gray-800 flex items-center justify-center overflow-hidden shrink-0`}>
                  {scene.videoUrl ? (
                    <video src={scene.videoUrl} className="w-full h-full object-cover grayscale opacity-60" />
                  ) : (
                    <FilmIcon className="w-4 h-4 text-gray-700" />
                  )}
                </div>
                
                <input
                  value={scene.name}
                  onChange={(e) => onRename(scene.id, e.target.value)}
                  onClick={(e) => e.stopPropagation()}
                  className={`bg-transparent text-sm font-medium focus:outline-none w-full ${isActive ? 'text-white' : 'text-gray-400'}`}
                />
              </div>

              {scene.status === 'generating' && (
                <div className="absolute bottom-0 left-0 h-1 bg-emerald-500 rounded-b-xl animate-pulse w-full"></div>
              )}
            </div>
          );
        })}
      </div>

      <div className="p-4 bg-gray-900/20 border-t border-gray-800 text-[10px] text-gray-600 italic">
        Select a scene to edit its parameters and prompt.
      </div>
    </div>
  );
};

export default Storyboard;
