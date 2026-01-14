
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import React, {useCallback, useEffect, useState} from 'react';
import ApiKeyDialog from './components/ApiKeyDialog';
import LoadingIndicator from './components/LoadingIndicator';
import PromptForm from './components/PromptForm';
import VideoResult from './components/VideoResult';
import Storyboard from './components/Storyboard';
import {generateVideo} from './services/geminiService';
import {PlusIcon, SparklesIcon} from './components/icons';
import {
  AppState,
  AspectRatio,
  GenerateVideoParams,
  GenerationMode,
  Resolution,
  Scene,
  VeoModel, // Added VeoModel to fix line 25 reference error
} from './types';

// Initial parameters for the first scene
const INITIAL_PARAMS: GenerateVideoParams = {
  prompt: '',
  model: VeoModel.VEO_FAST,
  aspectRatio: AspectRatio.LANDSCAPE,
  resolution: Resolution.P720,
  mode: GenerationMode.TEXT_TO_VIDEO,
  startFrame: null,
  endFrame: null,
  referenceImages: [],
  styleImage: null,
  isLooping: false,
};

const App: React.FC = () => {
  const [scenes, setScenes] = useState<Scene[]>([
    {
      id: 'scene-1',
      name: 'Scene 1',
      params: INITIAL_PARAMS,
      videoUrl: null,
      videoBlob: null,
      videoObject: null,
      status: 'idle',
      errorMessage: null,
    },
  ]);
  const [activeSceneId, setActiveSceneId] = useState<string>('scene-1');
  const [showApiKeyDialog, setShowApiKeyDialog] = useState(false);

  const activeScene = scenes.find((s) => s.id === activeSceneId) || scenes[0];

  useEffect(() => {
    const checkApiKey = async () => {
      if (window.aistudio) {
        try {
          if (!(await window.aistudio.hasSelectedApiKey())) {
            setShowApiKeyDialog(true);
          }
        } catch (error) {
          setShowApiKeyDialog(true);
        }
      }
    };
    checkApiKey();
  }, []);

  const updateScene = (id: string, updates: Partial<Scene>) => {
    setScenes((prev) =>
      prev.map((s) => (s.id === id ? {...s, ...updates} : s)),
    );
  };

  const handleGenerate = useCallback(async (params: GenerateVideoParams) => {
    if (window.aistudio) {
      try {
        if (!(await window.aistudio.hasSelectedApiKey())) {
          setShowApiKeyDialog(true);
          return;
        }
      } catch (error) {
        setShowApiKeyDialog(true);
        return;
      }
    }

    updateScene(activeSceneId, {
      status: 'generating',
      errorMessage: null,
      params,
    });

    try {
      const {objectUrl, blob, video} = await generateVideo(params);
      updateScene(activeSceneId, {
        videoUrl: objectUrl,
        videoBlob: blob,
        videoObject: video,
        status: 'success',
      });
    } catch (error) {
      console.error('Video generation failed:', error);
      const errorMessage =
        error instanceof Error ? error.message : 'An unknown error occurred.';
      
      let userFriendlyMessage = errorMessage;
      if (errorMessage.includes('Requested entity was not found.')) {
        userFriendlyMessage = 'Invalid API key or model access issue.';
        setShowApiKeyDialog(true);
      }

      updateScene(activeSceneId, {
        status: 'error',
        errorMessage: userFriendlyMessage,
      });
    }
  }, [activeSceneId]);

  // Handle extending the current video by 7 seconds
  const handleExtend = useCallback(async () => {
    if (activeScene.status !== 'success' || !activeScene.videoObject) return;

    const extensionParams: GenerateVideoParams = {
      ...activeScene.params,
      prompt: 'Continue the scene with subtle cinematic progression.',
      mode: GenerationMode.EXTEND_VIDEO,
      inputVideoObject: activeScene.videoObject,
      resolution: Resolution.P720, // Extensions must use 720p
    };

    const newId = `scene-ext-${Date.now()}`;
    const newScene: Scene = {
      id: newId,
      name: `${activeScene.name} (Ext)`,
      params: extensionParams,
      videoUrl: null,
      videoBlob: null,
      videoObject: null,
      status: 'generating',
      errorMessage: null,
    };

    setScenes((prev) => [...prev, newScene]);
    setActiveSceneId(newId);

    try {
      const {objectUrl, blob, video} = await generateVideo(extensionParams);
      updateScene(newId, {
        videoUrl: objectUrl,
        videoBlob: blob,
        videoObject: video,
        status: 'success',
      });
    } catch (error) {
      console.error('Video extension failed:', error);
      updateScene(newId, {
        status: 'error',
        errorMessage: error instanceof Error ? error.message : 'Video extension failed.',
      });
    }
  }, [activeScene]);

  const handleAddScene = () => {
    const newId = `scene-${Date.now()}`;
    const newScene: Scene = {
      id: newId,
      name: `Scene ${scenes.length + 1}`,
      params: {...activeScene.params, prompt: ''},
      videoUrl: null,
      videoBlob: null,
      videoObject: null,
      status: 'idle',
      errorMessage: null,
    };
    setScenes([...scenes, newScene]);
    setActiveSceneId(newId);
  };

  const handleRemoveScene = (id: string) => {
    if (scenes.length === 1) return;
    const newScenes = scenes.filter((s) => s.id !== id);
    setScenes(newScenes);
    if (activeSceneId === id) {
      setActiveSceneId(newScenes[0].id);
    }
  };

  const handleApiKeyDialogContinue = async () => {
    setShowApiKeyDialog(false);
    if (window.aistudio) {
      await window.aistudio.openSelectKey();
    }
  };

  return (
    <div className="h-screen bg-[#030712] text-gray-200 flex flex-col font-sans overflow-hidden">
      {showApiKeyDialog && (
        <ApiKeyDialog onContinue={handleApiKeyDialogContinue} />
      )}
      
      <header className="py-4 border-b border-gray-800 flex items-center justify-between px-8 bg-[#030712]/50 backdrop-blur-md sticky top-0 z-40">
        <div className="flex items-center gap-3">
          <div className="bg-emerald-500/20 p-2 rounded-lg">
            <SparklesIcon className="w-6 h-6 text-emerald-400" />
          </div>
          <h1 className="text-xl font-bold tracking-tight bg-gradient-to-r from-emerald-400 to-teal-500 bg-clip-text text-transparent">
            VEO PRO STUDIO
          </h1>
        </div>
        
        <div className="flex items-center gap-4">
          <button 
            onClick={handleAddScene}
            className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg transition-all text-sm font-semibold shadow-lg shadow-emerald-900/20"
          >
            <PlusIcon className="w-4 h-4" />
            Add Scene
          </button>
        </div>
      </header>

      <main className="flex-grow flex overflow-hidden">
        {/* Storyboard Sidebar */}
        <Storyboard 
          scenes={scenes} 
          activeId={activeSceneId} 
          onSelect={setActiveSceneId}
          onRemove={handleRemoveScene}
          onRename={(id, name) => updateScene(id, { name })}
        />

        {/* Content Area */}
        <div className="flex-grow flex flex-col overflow-y-auto p-6 bg-gradient-to-br from-[#030712] to-[#0a0a0f]">
          <div className="max-w-5xl mx-auto w-full flex flex-col gap-6">
            
            {/* Stage / Preview */}
            <section className="bg-gray-900/40 border border-gray-800 rounded-2xl p-6 min-h-[400px] flex items-center justify-center backdrop-blur-sm shadow-xl">
              {activeScene.status === 'idle' && (
                <div className="text-center">
                  <div className="w-20 h-20 bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-4 border border-gray-700">
                    <SparklesIcon className="w-10 h-10 text-gray-600" />
                  </div>
                  <h2 className="text-2xl font-bold text-gray-400">Ready to Direct</h2>
                  <p className="text-gray-500 mt-2">Configure your scene and press generate below.</p>
                </div>
              )}
              
              {activeScene.status === 'generating' && <LoadingIndicator />}
              
              {activeScene.status === 'success' && activeScene.videoUrl && (
                <VideoResult
                  videoUrl={activeScene.videoUrl}
                  onRetry={() => handleGenerate(activeScene.params)}
                  onNewVideo={() => updateScene(activeSceneId, { status: 'idle', videoUrl: null })}
                  onExtend={handleExtend}
                  canExtend={activeScene.params.resolution === Resolution.P720}
                  aspectRatio={activeScene.params.aspectRatio}
                />
              )}

              {activeScene.status === 'error' && (
                <div className="text-center p-8 bg-red-900/10 border border-red-500/50 rounded-xl max-w-md">
                  <h2 className="text-xl font-bold text-red-400 mb-2">Generation Failed</h2>
                  <p className="text-red-300/80 text-sm">{activeScene.errorMessage}</p>
                  <button
                    onClick={() => updateScene(activeSceneId, { status: 'idle' })}
                    className="mt-4 px-6 py-2 bg-red-600/20 hover:bg-red-600/40 text-red-400 rounded-lg transition-all border border-red-500/30 text-sm font-medium"
                  >
                    Reset Scene
                  </button>
                </div>
              )}
            </section>

            {/* Controls */}
            <section className="sticky bottom-0 pb-6 z-10">
              <PromptForm
                onGenerate={handleGenerate}
                initialValues={activeScene.params}
                isGenerating={activeScene.status === 'generating'}
              />
            </section>
          </div>
        </div>
      </main>
    </div>
  );
};

export default App;
