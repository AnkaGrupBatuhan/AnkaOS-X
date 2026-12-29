import { useEffect, useState } from "react";
import { BootScreen } from "./components/BootScreen";
import { Desktop } from "./components/Desktop";
import { OsProvider, useOs } from "./os/OsContext";

function OsShell() {
  const { bootReplayKey } = useOs();
  const [showBoot, setShowBoot] = useState(true);

  useEffect(() => {
    if (bootReplayKey > 0) {
      setShowBoot(true);
    }
  }, [bootReplayKey]);

  return (
    <>
      <Desktop />
      {showBoot && (
        <BootScreen key={bootReplayKey} onFinish={() => setShowBoot(false)} />
      )}
    </>
  );
}

export default function App() {
  return (
    <OsProvider>
      <OsShell />
    </OsProvider>
  );
}
