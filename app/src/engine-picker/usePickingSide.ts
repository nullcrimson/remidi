import { useState } from 'react';

/** Which side of the conversion an engine is chosen for. */
export type EngineSideName = 'from' | 'to';

/** Which engine picker is open; closing one hands focus back to its card. */
export function usePickingSide(request: (target: EngineSideName) => void) {
  const [picking, setPicking] = useState<EngineSideName | null>(null);
  const onPicking = (side: EngineSideName | null) => {
    if (side === null && picking !== null) request(picking);
    setPicking(side);
  };
  return { picking, onPicking, open: setPicking };
}
