
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import {Video} from '@google/genai';
import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
  AspectRatio,
  GenerateVideoParams,
  GenerationMode,
  ImageFile,
  Resolution,
  VeoModel,
  VideoFile,
} from '../types';
import {
  ArrowRightIcon,
  ChevronDownIcon,
  FilmIcon,
  FramesModeIcon,
  PlusIcon,
  RectangleStackIcon,
  ReferencesModeIcon,
  SlidersHorizontalIcon,
  SparklesIcon,
  TextModeIcon,
  TvIcon,
  XMarkIcon,
} from './icons';

const aspectRatioDisplayNames: Record<AspectRatio, string> = {
  [AspectRatio.LANDSCAPE]: 'Landscape (16:9)',
  [AspectRatio.PORTRAIT]: 'Portrait (9:16)',
};

const modeIcons: Record<GenerationMode, React.ReactNode> = {
  [GenerationMode.TEXT_TO_VIDEO]: <TextModeIcon className="w-5 h-5" />,
  [GenerationMode.FRAMES_TO_VIDEO]: <FramesModeIcon className="w-5 h-5" />,
  [GenerationMode.REFERENCES_TO_VIDEO]: (
    <ReferencesModeIcon className="w-5 h-5" />
  ),
  [GenerationMode.EXTEND_VIDEO]: <FilmIcon className="w-5 h-5" />,
};

const fileToBase64 = <T extends {file: File; base64: string}>(
  file: File,
): Promise<T> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const base64 = (reader.result as string).split(',')[1];
      if (base64) {
        resolve({file, base64} as T);
      } else {
        reject(new Error('Failed to read file as base64.'));
      }
    };
    reader.onerror = (error) => reject(error);
    reader.readAsDataURL(file);
  });
};
const fileToImageFile = (file: File): Promise<ImageFile> =>
  fileToBase64<ImageFile>(file);

const CustomSelect: React.FC<{
  label: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  icon: React.ReactNode;
  children: React.ReactNode;
  disabled?: boolean;
}> = ({label, value, onChange, icon, children, disabled = false}) => (
  <div>
    <label
      className={`text-[10px] block mb-1.5 font-bold uppercase tracking-widest ${
        disabled ? 'text-gray-600' : 'text-gray-500'
      }`}>
      {label}
    </label>
    <div className="relative">
      <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
        {icon}
      </div>
      <select
        value={value}
        onChange={onChange}
        disabled={disabled}
        className="w-full bg-gray-950 border border-gray-800 rounded-xl pl-10 pr-8 py-2.5 appearance-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 text-sm disabled:bg-gray-900/50 disabled:border-gray-900 disabled:text-gray-700 disabled:cursor-not-allowed transition-all hover:bg-gray-900">
        {children}
      </select>
      <ChevronDownIcon
        className={`w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none ${
          disabled ? 'text-gray-800' : 'text-gray-500'
        }`}
      />
    </div>
  </div>
);

const ImageUpload: React.FC<{
  onSelect: (image: ImageFile) => void;
  onRemove?: () => void;
  image?: ImageFile | null;
  label: React.ReactNode;
  className?: string;
}> = ({onSelect, onRemove, image, label, className = "w-28 h-20"}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        const imageFile = await fileToImageFile(file);
        onSelect(imageFile);
      } catch (error) {
        console.error('Error converting file:', error);
      }
    }
    if (inputRef.current) {
      inputRef.current.value = '';
    }
  };

  if (image) {
    return (
      <div className={`relative group ${className}`}>
        <img
          src={URL.createObjectURL(image.file)}
          alt="preview"
          className="w-full h-full object-cover rounded-xl shadow-inner border border-gray-700"
        />
        <button
          type="button"
          onClick={onRemove}
          className="absolute top-1 right-1 w-6 h-6 bg-black/80 hover:bg-emerald-600 rounded-full flex items-center justify-center text-white opacity-0 group-hover:opacity-100 transition-all scale-75 group-hover:scale-100"
          aria-label="Remove image">
          <XMarkIcon className="w-3 h-3" />
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => inputRef.current?.click()}
      className={`${className} bg-gray-900 hover:bg-gray-800 border border-dashed border-gray-700 rounded-xl flex flex-col items-center justify-center text-gray-500 hover:text-emerald-400 transition-all hover:border-emerald-500/50`}>
      <PlusIcon className="w-5 h-5" />
      <span className="text-[10px] mt-1 font-bold uppercase tracking-tighter text-center px-1">{label}</span>
      <input
        type="file"
        ref={inputRef}
        onChange={handleFileChange}
        accept="image/*"
        className="hidden"
      />
    </button>
  );
};

interface PromptFormProps {
  onGenerate: (params: GenerateVideoParams) => void;
  initialValues?: GenerateVideoParams | null;
  isGenerating?: boolean;
}

const PromptForm: React.FC<PromptFormProps> = ({
  onGenerate,
  initialValues,
  isGenerating = false,
}) => {
  const [prompt, setPrompt] = useState(initialValues?.prompt ?? '');
  const [model, setModel] = useState<VeoModel>(
    initialValues?.model ?? VeoModel.VEO_FAST,
  );
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>(
    initialValues?.aspectRatio ?? AspectRatio.LANDSCAPE,
  );
  const [resolution, setResolution] = useState<Resolution>(
    initialValues?.resolution ?? Resolution.P720,
  );
  const [generationMode, setGenerationMode] = useState<GenerationMode>(
    initialValues?.mode ?? GenerationMode.TEXT_TO_VIDEO,
  );
  const [startFrame, setStartFrame] = useState<ImageFile | null>(
    initialValues?.startFrame ?? null,
  );
  const [endFrame, setEndFrame] = useState<ImageFile | null>(
    initialValues?.endFrame ?? null,
  );
  const [referenceImages, setReferenceImages] = useState<ImageFile[]>(
    initialValues?.referenceImages ?? [],
  );
  const [isLooping, setIsLooping] = useState(initialValues?.isLooping ?? false);

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isModeSelectorOpen, setIsModeSelectorOpen] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const modeSelectorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (initialValues) {
      setPrompt(initialValues.prompt ?? '');
      setModel(initialValues.model ?? VeoModel.VEO_FAST);
      setAspectRatio(initialValues.aspectRatio ?? AspectRatio.LANDSCAPE);
      setResolution(initialValues.resolution ?? Resolution.P720);
      setGenerationMode(initialValues.mode ?? GenerationMode.TEXT_TO_VIDEO);
      setStartFrame(initialValues.startFrame ?? null);
      setEndFrame(initialValues.endFrame ?? null);
      setReferenceImages(initialValues.referenceImages ?? []);
      setIsLooping(initialValues.isLooping ?? false);
    }
  }, [initialValues]);

  useEffect(() => {
    if (generationMode === GenerationMode.EXTEND_VIDEO) setResolution(Resolution.P720);
    if (generationMode === GenerationMode.REFERENCES_TO_VIDEO) {
      setModel(VeoModel.VEO);
      setAspectRatio(AspectRatio.LANDSCAPE);
      setResolution(Resolution.P720);
    }
  }, [generationMode]);

  useEffect(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = 'auto';
      textarea.style.height = `${Math.min(textarea.scrollHeight, 200)}px`;
    }
  }, [prompt]);

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      onGenerate({
        prompt,
        model,
        aspectRatio,
        resolution,
        mode: generationMode,
        startFrame,
        endFrame,
        referenceImages,
        isLooping,
      });
    },
    [prompt, model, aspectRatio, resolution, generationMode, startFrame, endFrame, referenceImages, isLooping, onGenerate],
  );

  const renderMediaUploads = () => {
    if (generationMode === GenerationMode.FRAMES_TO_VIDEO) {
      return (
        <div className="mb-4 p-4 bg-gray-950/50 rounded-2xl border border-gray-800 flex flex-col items-center gap-4">
          <div className="flex items-center gap-6">
            <ImageUpload label="Start Frame" image={startFrame} onSelect={setStartFrame} onRemove={() => { setStartFrame(null); setIsLooping(false); }} />
            {!isLooping && <ImageUpload label="End Frame" image={endFrame} onSelect={setEndFrame} onRemove={() => setEndFrame(null)} />}
          </div>
          {startFrame && !endFrame && (
            <div className="flex items-center gap-2 px-3 py-1.5 bg-gray-900 rounded-lg border border-gray-800">
              <input id="loop-video" type="checkbox" checked={isLooping} onChange={(e) => setIsLooping(e.target.checked)} className="w-4 h-4 text-emerald-500 bg-gray-950 border-gray-700 rounded focus:ring-emerald-500" />
              <label htmlFor="loop-video" className="text-[10px] font-bold uppercase tracking-widest text-gray-400 cursor-pointer">Loop Sequence</label>
            </div>
          )}
        </div>
      );
    }
    if (generationMode === GenerationMode.REFERENCES_TO_VIDEO) {
      return (
        <div className="mb-4 p-4 bg-gray-950/50 rounded-2xl border border-gray-800 flex flex-col items-center gap-4">
          <div className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">Reference Assets ({referenceImages.length}/3)</div>
          <div className="flex flex-wrap items-center justify-center gap-4">
            {referenceImages.map((img, index) => (
              <ImageUpload key={index} image={img} label="" onSelect={() => {}} onRemove={() => setReferenceImages((imgs) => imgs.filter((_, i) => i !== index))} />
            ))}
            {referenceImages.length < 3 && <ImageUpload label="Add Asset" onSelect={(img) => setReferenceImages((imgs) => [...imgs, img])} />}
          </div>
        </div>
      );
    }
    return null;
  };

  const isSubmitDisabled = isGenerating || (generationMode === GenerationMode.TEXT_TO_VIDEO && !prompt.trim()) || (generationMode === GenerationMode.FRAMES_TO_VIDEO && !startFrame) || (generationMode === GenerationMode.REFERENCES_TO_VIDEO && (!prompt.trim() || referenceImages.length === 0));

  return (
    <div className="relative w-full">
      {isSettingsOpen && (
        <div className="absolute bottom-full left-0 right-0 mb-4 p-6 bg-gray-900 border border-gray-800 rounded-2xl shadow-2xl z-20 backdrop-blur-xl bg-opacity-90">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <CustomSelect label="Generation Model" value={model} onChange={(e) => setModel(e.target.value as VeoModel)} icon={<SparklesIcon className="w-4 h-4 text-emerald-500" />} disabled={generationMode === GenerationMode.REFERENCES_TO_VIDEO}>
              {Object.values(VeoModel).map((mv) => <option key={mv} value={mv}>{mv === VeoModel.VEO ? 'High Quality (Veo 3.1)' : 'High Speed (Veo 3.1)'}</option>)}
            </CustomSelect>
            <CustomSelect label="Aspect Ratio" value={aspectRatio} onChange={(e) => setAspectRatio(e.target.value as AspectRatio)} icon={<RectangleStackIcon className="w-4 h-4 text-emerald-500" />} disabled={generationMode === GenerationMode.REFERENCES_TO_VIDEO}>
              {Object.entries(aspectRatioDisplayNames).map(([k, n]) => <option key={k} value={k}>{n}</option>)}
            </CustomSelect>
            <CustomSelect label="Resolution" value={resolution} onChange={(e) => setResolution(e.target.value as Resolution)} icon={<TvIcon className="w-4 h-4 text-emerald-500" />} disabled={generationMode === GenerationMode.EXTEND_VIDEO || generationMode === GenerationMode.REFERENCES_TO_VIDEO}>
              <option value={Resolution.P720}>720p (Extendable)</option>
              <option value={Resolution.P1080}>1080p Cinematic</option>
            </CustomSelect>
          </div>
        </div>
      )}
      <form onSubmit={handleSubmit} className="w-full">
        {renderMediaUploads()}
        <div className="flex items-end gap-3 bg-gray-950 border border-gray-800 rounded-2xl p-3 shadow-2xl focus-within:border-emerald-500/50 transition-all backdrop-blur-md">
          <div className="relative" ref={modeSelectorRef}>
            <button
              type="button"
              onClick={() => setIsModeSelectorOpen((prev) => !prev)}
              className="flex shrink-0 items-center gap-2 px-4 py-3 rounded-xl hover:bg-gray-900 text-gray-400 hover:text-white transition-all bg-gray-900/50 border border-gray-800"
            >
              {modeIcons[generationMode]}
              <span className="font-bold text-xs uppercase tracking-widest hidden sm:inline">{generationMode}</span>
              <ChevronDownIcon className="w-3 h-3 opacity-50" />
            </button>
            {isModeSelectorOpen && (
              <div className="absolute bottom-full mb-3 w-56 bg-gray-900 border border-gray-800 rounded-xl shadow-2xl overflow-hidden z-30">
                {[GenerationMode.TEXT_TO_VIDEO, GenerationMode.FRAMES_TO_VIDEO, GenerationMode.REFERENCES_TO_VIDEO].map((mode) => (
                  <button key={mode} type="button" onClick={() => { setGenerationMode(mode); setIsModeSelectorOpen(false); }} className={`w-full text-left flex items-center gap-3 p-4 hover:bg-emerald-600/10 transition-colors border-b border-gray-800 last:border-0 ${generationMode === mode ? 'bg-emerald-600/5 text-emerald-400' : 'text-gray-400'}`}>
                    {modeIcons[mode]}
                    <span className="text-xs font-bold uppercase tracking-widest">{mode}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <textarea
            ref={textareaRef}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Describe your scene in detail..."
            className="flex-grow bg-transparent focus:outline-none resize-none text-base text-gray-200 placeholder-gray-600 max-h-48 py-3 px-1 leading-relaxed"
            rows={1}
          />
          <div className="flex items-center gap-2 mb-1">
            <button
              type="button"
              onClick={() => setIsSettingsOpen((prev) => !prev)}
              className={`p-3 rounded-xl hover:bg-gray-800 transition-all ${isSettingsOpen ? 'bg-emerald-600/20 text-emerald-400 border border-emerald-500/30' : 'text-gray-500'}`}
              title="Advanced Settings"
            >
              <SlidersHorizontalIcon className="w-5 h-5" />
            </button>
            <button
              type="submit"
              disabled={isSubmitDisabled}
              className={`p-3 rounded-xl transition-all shadow-lg ${isSubmitDisabled ? 'bg-gray-900 text-gray-700 cursor-not-allowed border border-gray-800' : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-900/20'}`}
            >
              {isGenerating ? (
                <div className="w-5 h-5 border-2 border-white/20 border-t-white rounded-full animate-spin"></div>
              ) : (
                <ArrowRightIcon className="w-5 h-5" />
              )}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};

export default PromptForm;
