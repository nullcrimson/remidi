/** @file `react-dropzone` does not fit the size budget for the few drag events handled here. */

import { useT } from '../../locale/localeContext';
import { useEffect, useRef, useState } from 'react';
import { droppedFiles, openFolders } from './droppedFiles';
import { takeFiles, type OnFiles } from './takeFiles';
import { track } from '../../stats/stats';
import type { ElementChildren } from '../../ui/elementChildren';

export function CardDropzone({
  onFiles,
  children,
}: {
  onFiles: OnFiles;
  children: ElementChildren;
}) {
  const t = useT();
  const [over, setOver] = useState(false);
  const depth = useRef(0);

  useEffect(() => {
    const onEnter = (e: DragEvent) => {
      e.preventDefault();
      depth.current += 1;
      setOver(true);
    };
    const onOver = (e: DragEvent) => e.preventDefault();
    const onLeave = () => {
      depth.current -= 1;
      if (depth.current <= 0) {
        depth.current = 0;
        setOver(false);
      }
    };
    const onDrop = (e: DragEvent) => {
      e.preventDefault();
      depth.current = 0;
      setOver(false);
      const { files, folders } = droppedFiles(e.dataTransfer);
      if (files.length + folders.length > 0) {
        void openFolders(folders).then((found) => takeFiles([...files, ...found.files], onFiles, found));
        return;
      }
      track('files-refused', { kind: 'nothing-dropped', files: 'one' });
      onFiles([], []);
    };
    window.addEventListener('dragenter', onEnter);
    window.addEventListener('dragover', onOver);
    window.addEventListener('dragleave', onLeave);
    window.addEventListener('drop', onDrop);
    return () => {
      window.removeEventListener('dragenter', onEnter);
      window.removeEventListener('dragover', onOver);
      window.removeEventListener('dragleave', onLeave);
      window.removeEventListener('drop', onDrop);
    };
  }, [onFiles]);

  return (
    <>
      {children}
      {over && (
        <div className="
          pointer-events-none fixed inset-0 z-50 flex flex-col items-center
          justify-center gap-3.5 bg-page/80 backdrop-blur-[3px]
        "
        >
          <div className="
            drop-target flex flex-col items-center gap-3.5 px-16 py-12
          "
          >
            <svg aria-hidden="true" className="drop-frame">
              <rect x="1" y="1" rx="17" style={{ width: 'calc(100% - 2px)', height: 'calc(100% - 2px)' }} />
            </svg>
            <span className="
              flex size-12 items-center justify-center rounded-full border
              border-accent/40 font-display text-display leading-none
              text-accent
            "
            >
              +
            </span>
            <span className="font-mono text-label tracking-[0.18em] text-t3">
              {t({ id: 'dropzone-heading' })}
            </span>
            <span className="text-label text-t5">{t({ id: 'dropzone-presets' })}</span>
          </div>
        </div>
      )}
    </>
  );
}
