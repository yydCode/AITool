import { useState } from 'react';
import { Header } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { Workspace } from './components/Workspace';
import { ControlPanel } from './components/ControlPanel';
import { WelcomeTips } from './components/WelcomeTips';

export default function App() {
  const [selectedNav, setSelectedNav] = useState('home');

  return (
    <div className="size-full flex flex-col bg-[#0d0d0d]">
      <Header />
      <div className="flex-1 flex overflow-hidden">
        <Sidebar selectedNav={selectedNav} onSelectNav={setSelectedNav} />
        <Workspace toolId={selectedNav} />
        <ControlPanel toolId={selectedNav} />
      </div>
      <WelcomeTips />
    </div>
  );
}