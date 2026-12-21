import { RecurzivStageCanvas } from './scene/RecurzivStageCanvas';
import { RecurzivShell } from './components/RecurzivShell';
import { PreloaderReveal } from './components/PreloaderReveal';

export function App() {
  return (
    <div className="relative h-full w-full overflow-hidden bg-[#03050c] text-white">
      <RecurzivStageCanvas />
      <RecurzivShell />
      <PreloaderReveal />
    </div>
  );
}

export default App;
