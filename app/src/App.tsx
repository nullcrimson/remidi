import { useCallback, useState, type ReactElement } from 'react';
import { CardDropzone } from './convert/files/CardDropzone';
import { SourceAdviceNotice } from './convert/SourceAdviceNotice';
import { useNoticePlace } from './convert/source/noticePlace';
import { EditView } from './editor/EditView';
import { SavePreset } from './editor/SavePreset';
import { EngineColumns } from './engine-picker/EngineColumns';
import type { Catalog } from './engine-picker/useEngineCatalog';
import { usePickingSide } from './engine-picker/usePickingSide';
import { FileStep } from './convert/FileStep';
import { Card, Page } from './site/PageFrame';
import { PopularConversions } from './site/PopularConversions';
import { PlanSettings } from './convert/PlanSettings';
import { PlanSummary } from './convert/PlanSummary';
import { ConvertStepEnd } from './convert/ConvertStepEnd';
import { ReportModal } from './report/ReportModal';
import { SavedMappingChips } from './presets/SavedMappingChips';
import { PresetsNotice } from './presets/PresetsNotice';
import { ErrorText } from './ui/ErrorText';
import { StatusNotice } from './ui/StatusNotice';
import { Step } from './convert/Step';
import { stepStates } from './convert/stepState';
import { sourceSurface } from './convert/source/sourceSurface';
import { isConverted, resultsOf } from './convert/run/useConverter';
import { CONVERTER_STEPS } from './locale/docs';
import { useConversionReport } from './report/useConversionReport';
import { useEditedSummary } from './editor/useEditedSummary';
import { useEditorSession } from './convert/useEditorSession';
import { useLeftUnconverted } from './convert/useLeftUnconverted';
import { useAddedFocus } from './convert/useAddedFocus';
import { useFileIntake } from './convert/useFileIntake';
import { useFocusIntent } from './ui/useFocusIntent';
import { usePresetActions } from './presets/usePresetActions';
import { useRemapper } from './convert/useRemapper';
import { useSampleFile } from './convert/useSampleFile';
import { useSavedMappings } from './presets/useSavedMappings';
import { namesOf, samePair } from './engine/enginePair';
import { downloadPreset } from './presets/presetFile';
import { useT } from './locale/localeContext';
import type { NoticeLine } from './ui/notice';
import { rackDownloads, type Notice } from './convert/rack';
import { noteDownload } from './tip/tipNote';
import { ToastSlot } from './ToastSlot';
import type { FocusTarget } from './convert/focusTarget';
import type { Runtime } from './convert/run/runtime';

/** The line in place of the steps while the engine catalog loads, or why it failed; nothing once it is ready. */
function CatalogStatus({ catalog }: { catalog: Catalog }) {
  const t = useT();
  if (catalog.status === 'loading') return <p className="text-ui text-t3">{t({ id: 'app-loading' })}</p>;
  if (catalog.status === 'error') return <p className="text-ui text-danger"><ErrorText error={catalog.error} /></p>;
  return null;
}

export default function App({ runtime }: { runtime: Runtime }) {
  const t = useT();
  const remapper = useRemapper(runtime);
  const { core, editor, view, pair, conversion: { conv } } = remapper;
  const focus = useFocusIntent<FocusTarget>();
  const [notice, setNotice] = useState<Notice | null>(null);
  const notify = useCallback((lines: NoticeLine[] | null) => setNotice(lines && { lines, at: 'engines' }), []);
  const saved = useSavedMappings();
  const [reportOpen, setReportOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const presets = usePresetActions({ ...remapper, edits: editor.edits, srcEdits: editor.srcEdits, vocabulary: editor.vocabulary, openEditor: () => openEditor('preset') }, saved, notify);
  const openPreset = presets.open(remapper.presetId);
  const edited = useEditedSummary(editor, remapper.oct, openPreset);
  const { request } = focus;
  const picker = usePickingSide(request);
  const actions = remapper.conversion.kind === 'ready' ? remapper.conversion.actions : null;
  const { view: reportView, dropMissing } = useConversionReport({ ...editor, ...remapper, results: resultsOf(conv), actions });
  const surface = sourceSurface(conv, remapper.sourceQuestion.offer);
  const noticePlace = useNoticePlace();
  const intake = {
    load: runtime.load,
    storeFiles: remapper.addFiles,
    src: remapper.src,
    tgt: remapper.tgt,
    saved,
    notify,
    listShown: true,
    focus: useAddedFocus(request, surface, remapper.adviceSettled, noticePlace),
  };
  const pickFiles = useFileIntake({ ...intake, via: 'picker' });
  const notifyEditor = useCallback((lines: NoticeLine[]) => setNotice({ lines, at: 'editor' }), []);
  const editing = view.kind === 'edit';
  const dropFiles = useFileIntake({ ...intake, via: 'drop', listShown: !editing, notify: editing ? notifyEditor : notify });
  const trySample = useSampleFile({ ...intake, focus: request, core, convert: actions?.convert ?? null });
  const names = pair && namesOf(remapper.engines, pair);
  const steps = stepStates({ file: remapper.files.length > 0, engines: pair !== null, convert: isConverted(conv) });
  const { open: openEditor, close: closeEditor } = useEditorSession(remapper, request);
  useLeftUnconverted(remapper);
  const dismissNotice = () => {
    setNotice(null);
    request('main');
  };
  const racks = rackDownloads(remapper, openPreset, setNotice, () => noteDownload('rack', runtime.updates));
  const sourceNotice = <SourceAdviceNotice remapper={remapper} surface={surface} sentenceRef={focus.ref('sourceNotice')} onUsed={() => request('from')} />;
  const slot = <ToastSlot updates={runtime.updates} tips={view.kind !== 'edit'} files={remapper.files.length > 0} presetsUnsaved={saved.unsaved} onFocusMain={() => request('main')} />;
  const dropping = (page: ReactElement) => <CardDropzone onFiles={dropFiles}>{slot}{page}</CardDropzone>;

  if (view.kind === 'edit') {
    const shown = namesOf(remapper.engines, view.pair);
    return dropping(
      <Page asksTip={false} onSkip={() => request('main')}>
        <Card mainRef={focus.ref('main')}>
          <EditView
            editor={editor}
            srcName={shown.source}
            tgtName={shown.target}
            oct={remapper.oct}
            savePreset={<SavePreset pair={view.pair} existingPreset={openPreset} atCap={saved.atCap} onSave={(name) => presets.save(view.pair, name)} onUpdate={presets.update} />}
            presetsUnsaved={saved.unsaved}
            notice={notice?.at === 'editor' && <StatusNotice lines={notice.lines} onDismiss={dismissNotice} />}
            assigning={view.assigning}
            initialShow={view.show}
            onClose={closeEditor}
          />
        </Card>
      </Page>,
    );
  }

  const stepBodies = {
    file: <FileStep remapper={remapper} onFiles={pickFiles} onTrySample={trySample} pickerRef={focus.ref('filePicker')} notice={noticePlace === 'files' ? sourceNotice : undefined} />,
    engines: (
      <>
        <EngineColumns
          engines={remapper.engines}
          src={remapper.src}
          tgt={remapper.tgt}
          onChooseSrc={remapper.chooseSrc}
          onChooseTgt={remapper.chooseTgt}
          onSwap={remapper.swap}
          fromRef={focus.ref('from')}
          toRef={focus.ref('to')}
          picking={picker.picking}
          onPicking={picker.onPicking}
          onTaken={(why) => notify([{ message: why }])}
        />

        {noticePlace === 'engines' && sourceNotice}
        {(notice?.at === 'engines' || notice?.at === 'editor') && <StatusNotice lines={notice.lines} onDismiss={dismissNotice} />}
        {saved.unreadable && <PresetsNotice id="presets-unreadable" />}
        {saved.unsaved && <PresetsNotice id="presets-unsaved" />}
        <SavedMappingChips
          onFocusFallback={() => request('from')}
          mappings={saved.mappings}
          engines={remapper.engines}
          atCap={saved.atCap}
          onLoad={presets.load}
          onEdit={presets.edit}
          onRename={presets.rename}
          onDuplicate={presets.duplicate}
          onExport={downloadPreset}
          onRack={racks.preset}
          onDelete={saved.remove}
        />

        <PlanSummary
          remapper={remapper}
          edited={edited}
          editRef={focus.ref('editLink')}
          onOpenEditor={openEditor}
          onRack={racks.summary}
          muted={surface.kind === 'notice'}
        />

        {notice?.at === 'summary' && pair && samePair(notice.pair, pair) && (
          <StatusNotice lines={notice.lines} onDismiss={dismissNotice} />
        )}
      </>
    ),
    convert: (
      <>
        <PlanSettings
          remapper={remapper}
          open={settingsOpen}
          onToggle={setSettingsOpen}
          channelRef={focus.ref('channel')}
          onOpenEditor={openEditor}
        />

        <ConvertStepEnd
          remapper={remapper}
          onDownloaded={() => noteDownload('converted', runtime.updates)}
          surface={surface}
          reportView={reportView}
          editedDrums={edited.count}
          convertRef={focus.ref('convert')}
          onViewReport={() => setReportOpen(true)}
          onPickSource={() => picker.open('from')}
          onAssignNotes={(notes) => openEditor('done', 'all', { kind: 'notes', notes })}
          onQuestionClosed={() => request('convert')}
          onDropMissing={dropMissing}
          onConvertMore={() => {
            remapper.clearFiles();
            request('filePicker');
          }}
        />
      </>
    ),
  };

  return dropping(
    <Page
      wide
      loading={remapper.catalog.status === 'loading'}
      onSkip={() => request('main')}
      after={<PopularConversions engines={remapper.engines} />}
    >
      <Card mainRef={focus.ref('main')}>
        <div className="
          flex flex-col gap-7 p-5
          sm:p-[34px_34px_30px]
        "
        >
          <p className="text-ui/relaxed text-t4">
            {t({ id: 'app-intro' })}
          </p>

          <CatalogStatus catalog={remapper.catalog} />

          {remapper.catalog.status === 'ready' && CONVERTER_STEPS.map(({ key, title }, i) => (
            <Step key={key} number={i + 1} title={t({ id: title })} state={steps[key]}>
              {stepBodies[key]}
            </Step>
          ))}
        </div>
      </Card>

      {names && (
        <ReportModal
          open={reportOpen}
          onClose={() => setReportOpen(false)}
          view={reportView}
          names={names}
          unrecognized={remapper.unrecognized}
          onPickTarget={(canon) => {
            openEditor('report');
            editor.openPick(canon);
          }}
          onAssignSource={(note) => openEditor('report', 'all', { kind: 'note', note })}
          onChannel={() => {
            setSettingsOpen(true);
            request('channel');
          }}
          onDropMissing={dropMissing}
        />
      )}
    </Page>,
  );
}
